"""
Normalizador con Gemini API en modo JSON estricto (google-genai SDK oficial)
y mapeo exacto al esquema de la tabla public.internships en Supabase.
"""

from __future__ import annotations

import datetime as dt
import hashlib
import json
import logging
import os
import re
import unicodedata
from typing import Any, Optional

from sources import RawOfferCandidate, is_radar_url

logger = logging.getLogger("chambapre.gemini_parser")

VALID_AREAS = (
    "Ingeniería / TI",
    "Administración / Finanzas",
    "Marketing / Comercial",
    "Derecho",
    "Diseño / UX",
    "Impuestos / Pricing",
)

VALID_LIMA_ZONES = (
    "Lima Moderna",
    "Lima Centro",
    "Lima Norte",
    "Lima Este",
    "Lima Sur",
    "Callao",
)

ACCENT_PALETTE = ("#C2590A", "#047857", "#B45309", "#1D4ED8", "#0F766E", "#9A3412")


def normalize_text(value: str) -> str:
    text = unicodedata.normalize("NFD", (value or "").lower().strip())
    text = "".join(ch for ch in text if unicodedata.category(ch) != "Mn")
    return re.sub(r"[^a-z0-9]+", " ", text).strip()


def normalize_url(url: str) -> str:
    cleaned = (url or "").strip().lower()
    cleaned = re.sub(r"^https?://(www\.)?", "", cleaned)
    return cleaned.rstrip("/")


def compute_dedup_hash(company: str, title: str) -> str:
    key = f"{normalize_text(company)}|{normalize_text(title)}"
    return hashlib.sha256(key.encode("utf-8")).hexdigest()[:32]


def slugify(text: str) -> str:
    norm = normalize_text(text)
    slug = re.sub(r"\s+", "-", norm)[:68].strip("-")
    suffix = hashlib.sha1(text.encode("utf-8")).hexdigest()[:5]
    return f"{slug}-{suffix}" if slug else f"practica-{suffix}"


def _default_deadline() -> str:
    return (dt.date.today() + dt.timedelta(days=14)).isoformat()


def build_gemini_prompt(candidate: RawOfferCandidate) -> str:
    today_iso = dt.date.today().isoformat()
    return f"""Eres el editor senior de ChambaPre (@chambapre.pe), plataforma peruana de prácticas preprofesionales y profesionales.
Fecha actual de referencia: {today_iso}.

Analiza el siguiente texto crudo de una convocatoria y devuelve ÚNICAMENTE un objeto JSON válido (sin markdown, sin comentarios).

REGLAS DE EDITORIALIZACIÓN Y FILTRO:
1. REESCRIBE con tus propias palabras en español claro, directo y conciso (NO copies párrafos textuales del anuncio original).
2. NO inventes datos que no estén en el texto (si no menciona subvención, usa null).
3. Evalúa `es_valida`:
   - Pon `false` si: pide más de 1 año de experiencia previa, es trabajo de ventas 100% por comisión, NO es en Perú (ni remoto para Perú), NO es una práctica/pasantía/trainee, o su fecha límite ya pasó respecto a {today_iso}.
   - Explica brevemente en `motivo_descarte` si `es_valida` es `false` (o `null` si es `true`).
4. `tipo` debe ser exactamente `"preprofesional"` o `"profesional"`.
5. `sector` debe ser `"privado"` o `"publico"`.
6. `modalidad` debe ser `"presencial"`, `"hibrido"` o `"remoto"`.
7. `area` debe ser exactamente una de: {", ".join(VALID_AREAS)}.
8. `zona_lima` (solo si es en Lima): una de {", ".join(VALID_LIMA_ZONES)} o `null`.
9. `fecha_limite` en formato `YYYY-MM-DD` (si no aparece en el texto, estima 14 días desde {today_iso}).
10. `url_postulacion`: SOLO enlaces oficiales directos de postulación (portal de empresa, Workday, HiringRoom, Airavirtual, Microsoft/Google Forms, Typeform, .gob.pe, Bumeran/Computrabajo). NUNCA pongas enlaces de sitios radar/agregadores (como practicas.pe) ni copies `url_referencia` en `url_postulacion`; si no existe enlace oficial directo, devuelve `null`.

ESQUEMA JSON EXACTO:
{{
  "titulo": "string (título limpio del puesto)",
  "empresa": "string (nombre oficial completo)",
  "empresa_corta": "string (sigla o nombre corto para tarjeta, ej. BCP)",
  "tipo": "preprofesional | profesional",
  "sector": "privado | publico",
  "modalidad": "presencial | hibrido | remoto",
  "ubicacion": "string (ej. La Molina, Lima | Remoto (Perú) | Arequipa)",
  "ciudad_region": "Lima | Remoto | Provincias",
  "zona_lima": "string | null",
  "area": "string",
  "carreras": ["lista de carreras afines"],
  "ciclo": "string | null (ej. 7mo a 9no ciclo, Egresado)",
  "subvencion": "string | null (ej. S/ 1,350 + FOLA)",
  "resumen": "string (1-2 oraciones reescritas con tus propias palabras)",
  "funciones_clave": ["máximo 4 bullets cortos reescritos"],
  "requisitos_clave": ["máximo 5 bullets cortos reescritos incluyendo carreras y ciclo"],
  "beneficios": ["máximo 3 bullets cortos"],
  "fecha_limite": "YYYY-MM-DD",
  "url_postulacion": "string | null",
  "correo_postulacion": "string | null",
  "url_referencia": "string | null",
  "es_valida": true,
  "motivo_descarte": "string | null"
}}

DATOS DE ENTRADA:
- Fuente: {candidate.source_name}
- Título sugerido: {candidate.title_hint or "(no provisto)"}
- Empresa sugerida: {candidate.company_hint or "(no provista)"}
- URL postulación detectada: {candidate.apply_url or "(no provista)"}
- Correo detectado: {candidate.apply_email or "(no provisto)"}
- URL referencia (post original): {candidate.reference_url or "(no provista)"}

TEXTO CRUDO:
{candidate.raw_text[:8000]}
"""


def parse_with_gemini(
    candidate: RawOfferCandidate,
    api_key: Optional[str] = None,
    model: str = "gemini-3.5-flash-lite",
) -> tuple[dict[str, Any], str]:
    """
    Llama a Gemini API usando el SDK oficial google-genai en modo JSON estricto.
    Si no hay GEMINI_API_KEY (por ejemplo en una prueba local --dry-run), usa
    un fallback heurístico determinista y lo indica claramente en el modo retornado.
    """
    key = (api_key or os.getenv("GEMINI_API_KEY") or "").strip()
    if not key:
        logger.warning(
            "GEMINI_API_KEY no configurada; usando fallback heurístico local (solo para prueba)."
        )
        return _heuristic_fallback_parse(candidate), "local_dry_run_fallback"

    from google import genai
    from google.genai import types

    client = genai.Client(api_key=key)
    prompt = build_gemini_prompt(candidate)

    response = client.models.generate_content(
        model=model,
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            temperature=0.1,
        ),
    )

    raw_json = (response.text or "").strip()
    parsed = json.loads(raw_json)

    # Limpiar url_postulacion si Gemini devolvió un dominio radar (ej. practicas.pe)
    raw_apply = str(parsed.get("url_postulacion") or "").strip()
    if is_radar_url(raw_apply):
        logger.info("Limpiando url_postulacion de sitio radar devuelta por Gemini: %s", raw_apply)
        parsed["url_postulacion"] = ""

    # Fallback seguro: SOLO usar candidate.apply_url si NO es radar (NUNCA candidate.reference_url)
    if not str(parsed.get("url_postulacion") or "").strip():
        cand_apply = (candidate.apply_url or "").strip()
        if cand_apply and not is_radar_url(cand_apply):
            parsed["url_postulacion"] = cand_apply
        else:
            parsed["url_postulacion"] = ""

    if not parsed.get("correo_postulacion") and candidate.apply_email:
        parsed["correo_postulacion"] = candidate.apply_email
    if not parsed.get("url_referencia") and candidate.reference_url:
        parsed["url_referencia"] = candidate.reference_url

    return parsed, "gemini"


def _heuristic_fallback_parse(candidate: RawOfferCandidate) -> dict[str, Any]:
    """Fallback local simple para validar --dry-run sin GEMINI_API_KEY."""
    text = candidate.raw_text or ""
    lower = text.lower()

    # Reglas básicas de descarte
    es_valida = True
    motivo: Optional[str] = None
    if re.search(r"([2-9]|[1-9]\d)\s+a[nñ]os?\s+de\s+experiencia", lower):
        es_valida = False
        motivo = "Solicita más de 1 año de experiencia previa."
    elif "100% por comisi" in lower or "solo comisiones" in lower:
        es_valida = False
        motivo = "Oferta de ventas por comisión, no práctica."

    tipo = "profesional" if ("egresad" in lower or "practicante profesional" in lower) else "preprofesional"
    modalidad = "remoto" if "remot" in lower else ("hibrido" if ("híbrid" in lower or "hibrid" in lower) else "presencial")
    sector = "publico" if (candidate.sector_hint == "publico" or ".gob.pe" in lower or "servir" in lower) else "privado"

    deadline_match = re.search(r"\b(20\d{2}-\d{2}-\d{2})\b", text)
    deadline = deadline_match.group(1) if deadline_match else _default_deadline()

    stipend_match = re.search(r"S/\s?[\d,]+(?:\.\d{2})?", text)
    stipend = stipend_match.group(0) if stipend_match else None

    area = "Ingeniería / TI"
    if any(k in lower for k in ("finanza", "contabil", "administrac")):
        area = "Administración / Finanzas"
    elif any(k in lower for k in ("marketing", "comercial", "redes sociales")):
        area = "Marketing / Comercial"
    elif "derecho" in lower or "legal" in lower:
        area = "Derecho"
    elif "diseño" in lower or "ux" in lower:
        area = "Diseño / UX"

    zona_lima = "Lima Este" if "la molina" in lower else ("Lima Moderna" if any(d in lower for d in ("miraflores", "san isidro", "surco", "san borja")) else None)
    ubicacion = "La Molina, Lima" if "la molina" in lower else ("Remoto (Perú)" if modalidad == "remoto" else "Lima, Perú")

    company = candidate.company_hint or "Empresa por confirmar"
    title = candidate.title_hint or "Practicante Preprofesional"

    return {
        "titulo": title,
        "empresa": company,
        "empresa_corta": company[:18],
        "tipo": tipo,
        "sector": sector,
        "modalidad": modalidad,
        "ubicacion": ubicacion,
        "ciudad_region": "Remoto" if modalidad == "remoto" else "Lima",
        "zona_lima": zona_lima,
        "area": area,
        "carreras": ["Ingeniería de Sistemas", "Ingeniería Industrial"] if area == "Ingeniería / TI" else [area],
        "ciclo": "7mo a 9no ciclo" if "7mo" in lower else None,
        "subvencion": stipend,
        "resumen": f"Oportunidad de prácticas ({tipo}) en {company} en modalidad {modalidad}.",
        "funciones_clave": [
            "Apoyar en los proyectos y procesos operativos del área.",
            "Elaborar reportes y análisis para el equipo.",
        ],
        "requisitos_clave": [
            line.lstrip("-•* ").strip()
            for line in text.splitlines()
            if line.strip().startswith(("-", "•", "*"))
        ][:5]
        or ["Estudiante universitario o egresado según el perfil requerido."],
        "beneficios": ["Seguro FOLA y aprendizaje en equipo multidisciplinario."],
        "fecha_limite": deadline,
        "url_postulacion": (
            candidate.apply_url
            if (candidate.apply_url and not is_radar_url(candidate.apply_url))
            else ""
        ),
        "correo_postulacion": candidate.apply_email or None,
        "url_referencia": candidate.reference_url or None,
        "es_valida": es_valida,
        "motivo_descarte": motivo,
    }


def to_supabase_internship_row(parsed: dict[str, Any]) -> dict[str, Any]:
    """Convierte el JSON normalizado de Gemini al esquema exacto de public.internships."""
    titulo = str(parsed.get("titulo") or "Practicante").strip()
    empresa = str(parsed.get("empresa") or "Empresa por confirmar").strip()
    empresa_corta = str(parsed.get("empresa_corta") or "").strip() or None

    tipo_raw = str(parsed.get("tipo") or "preprofesional").lower()
    tipo_db = "pro" if tipo_raw in ("pro", "profesional") else "pre"

    sector_raw = str(parsed.get("sector") or "privado").lower()
    sector_db = "publico" if sector_raw in ("publico", "público") else "privado"

    mod_raw = str(parsed.get("modalidad") or "hibrido").lower()
    if "remot" in mod_raw:
        mod_db = "remoto"
    elif "presenc" in mod_raw:
        mod_db = "presencial"
    else:
        mod_db = "hibrido"

    area = str(parsed.get("area") or "Ingeniería / TI")
    if area not in VALID_AREAS:
        area = "Ingeniería / TI"

    city_region = str(parsed.get("ciudad_region") or ("Remoto" if mod_db == "remoto" else "Lima"))
    if city_region not in ("Lima", "Remoto", "Provincias"):
        city_region = "Lima"

    zone = parsed.get("zona_lima")
    if zone not in VALID_LIMA_ZONES:
        zone = None

    deadline = str(parsed.get("fecha_limite") or _default_deadline())
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", deadline):
        deadline = _default_deadline()

    initials_src = empresa_corta or empresa
    initials = "".join(w[0] for w in initials_src.split() if w)[:3].upper() or "CP"
    accent_idx = int(hashlib.md5(empresa.encode("utf-8")).hexdigest(), 16) % len(ACCENT_PALETTE)

    requisitos = [str(x).strip() for x in (parsed.get("requisitos_clave") or []) if str(x).strip()]
    carreras = [str(x).strip() for x in (parsed.get("carreras") or []) if str(x).strip()]
    ciclo = str(parsed.get("ciclo") or "").strip()
    if carreras and not any("carrera" in r.lower() for r in requisitos):
        requisitos.insert(0, f"Carreras: {', '.join(carreras[:5])}" + (f" ({ciclo})" if ciclo else ""))

    raw_apply_url = str(parsed.get("url_postulacion") or "").strip()
    if is_radar_url(raw_apply_url):
        raw_apply_url = ""

    return {
        "slug": slugify(f"{empresa_corta or empresa}-{titulo}"),
        "title": titulo,
        "company": empresa,
        "short_name": empresa_corta,
        "company_initials": initials,
        "company_accent": ACCENT_PALETTE[accent_idx],
        "type": tipo_db,
        "sector": sector_db,
        "modality": mod_db,
        "area": area,
        "city_region": city_region,
        "zone": zone,
        "location_detail": str(parsed.get("ubicacion") or f"{city_region}, Perú").strip(),
        "deadline": deadline,
        "stipend": str(parsed.get("subvencion")).strip() if parsed.get("subvencion") else None,
        "summary": str(parsed.get("resumen") or "").strip() or f"Convocatoria de prácticas en {empresa}.",
        "responsibilities": [str(x).strip() for x in (parsed.get("funciones_clave") or []) if str(x).strip()],
        "requirements": requisitos,
        "benefits": [str(x).strip() for x in (parsed.get("beneficios") or []) if str(x).strip()],
        "apply_url": raw_apply_url,
        "apply_email": str(parsed.get("correo_postulacion")).strip() if parsed.get("correo_postulacion") else None,
        "source_reference_url": str(parsed.get("url_referencia")).strip() if parsed.get("url_referencia") else None,
        "dedup_hash": compute_dedup_hash(empresa, titulo),
        # SIEMPRE en estado pendiente/borrador para revisión humana en /admin
        "status": "draft",
        "featured": False,
        "is_featured": False,
        "published_at": dt.date.today().isoformat(),
    }
