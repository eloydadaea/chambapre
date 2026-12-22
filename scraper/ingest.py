#!/usr/bin/env python3
"""
Pipeline semi-automático (human-in-the-loop) de ingesta de prácticas para ChambaPre.

Flujo:
1. Recolecta candidatos desde Google Alerts RSS, portales ATS/públicos y web radar.
2. Deduplica contra Supabase ANTES de llamar a Gemini (URL normalizada o hash empresa+título).
3. Normaliza y evalúa validez con Gemini API en modo JSON estricto.
4. Inserta en Supabase SOLO las ofertas con es_valida=True y SIEMPRE con status='draft'
   para aprobación humana en /admin -> Pendientes.

Uso local de prueba (sin escribir en Supabase):
  python3 scraper/ingest.py --dry-run --sample
  python3 scraper/ingest.py --dry-run --max-items 10
"""

from __future__ import annotations

import argparse
import json
import logging
import os
import sys
from typing import Any

import requests
from dotenv import load_dotenv

from gemini_parser import (
    compute_dedup_hash,
    normalize_url,
    parse_with_gemini,
    to_supabase_internship_row,
)
from sources import (
    PoliteHttpClient,
    RawOfferCandidate,
    fetch_ats_items,
    fetch_google_alert_items,
    fetch_radar_items,
    get_sample_candidates,
    is_radar_url,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("chambapre.ingest")


class SupabaseIngestClient:
    """Cliente REST liviano hacia Supabase usando SUPABASE_SERVICE_ROLE_KEY (solo servidor/CI)."""

    def __init__(self, url: str, service_role_key: str) -> None:
        self.base_url = url.rstrip("/")
        self.headers = {
            "apikey": service_role_key,
            "Authorization": f"Bearer {service_role_key}",
            "Content-Type": "application/json",
            "Prefer": "return=representation",
        }

    def fetch_existing_fingerprints(self) -> tuple[set[str], set[str]]:
        """
        Obtiene URLs normalizadas y hashes (empresa+título) ya existentes en internships
        para deduplicar ANTES de consumir cuota de Gemini.
        """
        urls: set[str] = set()
        hashes: set[str] = set()
        endpoint = (
            f"{self.base_url}/rest/v1/internships"
            "?select=title,company,apply_url,source_reference_url,dedup_hash&limit=2000"
        )
        try:
            resp = requests.get(endpoint, headers=self.headers, timeout=15)
            resp.raise_for_status()
            for row in resp.json():
                if row.get("apply_url"):
                    urls.add(normalize_url(row["apply_url"]))
                if row.get("source_reference_url"):
                    urls.add(normalize_url(row["source_reference_url"]))
                if row.get("dedup_hash"):
                    hashes.add(row["dedup_hash"])
                if row.get("company") and row.get("title"):
                    hashes.add(compute_dedup_hash(row["company"], row["title"]))
            logger.info(
                "Deduplicación cargada desde Supabase: %d URLs y %d hashes existentes.",
                len(urls),
                len(hashes),
            )
        except requests.RequestException as exc:
            logger.warning("No se pudo leer fingerprints de Supabase: %s", exc)
        return urls, hashes

    def insert_draft(self, row: dict[str, Any]) -> bool:
        # Blindaje adicional: nunca insertar como published ni con apply_url de sitio radar
        row["status"] = "draft"
        apply_url = (row.get("apply_url") or "").strip()
        if is_radar_url(apply_url):
            apply_url = ""
            row["apply_url"] = ""
        apply_email = (row.get("apply_email") or "").strip()
        if not apply_url and not apply_email:
            logger.warning("insert_draft: omitiendo oferta sin apply_url oficial ni apply_email.")
            return False

        endpoint = f"{self.base_url}/rest/v1/internships"
        try:
            resp = requests.post(endpoint, headers=self.headers, json=row, timeout=15)
            if resp.status_code in (200, 201):
                return True
            logger.error("Error Supabase (%s): %s", resp.status_code, resp.text[:300])
            return False
        except requests.RequestException as exc:
            logger.error("Error de red insertando borrador en Supabase: %s", exc)
            return False


def is_duplicate_candidate(
    candidate: RawOfferCandidate,
    existing_urls: set[str],
    existing_hashes: set[str],
) -> bool:
    for raw_url in (candidate.apply_url, candidate.reference_url):
        norm = normalize_url(raw_url)
        if norm and norm in existing_urls:
            return True
    if candidate.company_hint and candidate.title_hint:
        h = compute_dedup_hash(candidate.company_hint, candidate.title_hint)
        if h in existing_hashes:
            return True
    return False


def main() -> int:
    load_dotenv()

    parser = argparse.ArgumentParser(
        description="Pipeline de ingesta semi-automática de prácticas para ChambaPre"
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Muestra el JSON generado por consola sin insertar nada en Supabase.",
    )
    parser.add_argument(
        "--sample",
        action="store_true",
        help="Usa ofertas de muestra (BCP LinkedIn+Forms + descarte) para probar localmente.",
    )
    parser.add_argument(
        "--max-items",
        type=int,
        default=15,
        help="Máximo de ofertas a procesar por ejecución (default: 15).",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=2.0,
        help="Pausa en segundos entre requests HTTP (default: 2.0).",
    )
    args = parser.parse_args()

    supabase_url = (os.getenv("SUPABASE_URL") or "").strip()
    supabase_key = (os.getenv("SUPABASE_SERVICE_ROLE_KEY") or "").strip()
    gemini_key = (os.getenv("GEMINI_API_KEY") or "").strip()

    sb_client: SupabaseIngestClient | None = None
    existing_urls: set[str] = set()
    existing_hashes: set[str] = set()

    if supabase_url and supabase_key:
        sb_client = SupabaseIngestClient(supabase_url, supabase_key)
        existing_urls, existing_hashes = sb_client.fetch_existing_fingerprints()
    elif not args.dry_run:
        logger.error(
            "Faltan SUPABASE_URL y/o SUPABASE_SERVICE_ROLE_KEY. Usa --dry-run para pruebas locales."
        )
        return 1

    # 1. Recolectar candidatos
    if args.sample:
        candidates = get_sample_candidates()
        logger.info("Modo --sample activo: %d candidatos de prueba cargados.", len(candidates))
    else:
        http = PoliteHttpClient(delay_seconds=args.delay)
        candidates = []
        remaining = args.max_items
        for fetcher in (fetch_google_alert_items, fetch_ats_items, fetch_radar_items):
            if remaining <= 0:
                break
            found = fetcher(http, max_items=remaining)
            candidates.extend(found)
            remaining = args.max_items - len(candidates)

    if not candidates:
        logger.info(
            "No se encontraron candidatos nuevos. Revisa tus feeds RSS o fuentes en scraper/sources.py "
            "(o prueba con: python3 scraper/ingest.py --dry-run --sample)."
        )
        return 0

    logger.info("Candidatos recolectados: %d. Iniciando deduplicación y análisis...", len(candidates))

    accepted_rows: list[dict[str, Any]] = []
    discarded: list[dict[str, Any]] = []
    skipped_dups = 0
    inserted = 0

    for idx, cand in enumerate(candidates, start=1):
        # 2. Deduplicación ANTES de llamar a Gemini
        if is_duplicate_candidate(cand, existing_urls, existing_hashes):
            skipped_dups += 1
            logger.info("[%d/%d] Duplicado omitido antes de Gemini: %s", idx, len(candidates), cand.title_hint or cand.apply_url)
            continue

        # 3. Parseo con Gemini en modo JSON estricto
        try:
            parsed, parser_mode = parse_with_gemini(cand, api_key=gemini_key)
        except Exception as exc:
            logger.error("[%d/%d] Error procesando con Gemini: %s", idx, len(candidates), exc)
            continue

        if not parsed.get("es_valida", False):
            reason = parsed.get("motivo_descarte") or "No cumple criterios de ChambaPre"
            logger.info("[%d/%d] Descartada (%s): %s", idx, len(candidates), parser_mode, reason)
            discarded.append(
                {
                    "source": cand.source_name,
                    "titulo": parsed.get("titulo"),
                    "empresa": parsed.get("empresa"),
                    "motivo_descarte": reason,
                    "parser_mode": parser_mode,
                }
            )
            continue

        row = to_supabase_internship_row(parsed)

        # Validación estricta antes de insertar: nunca permitir dominios radar en apply_url
        apply_url_val = (row.get("apply_url") or "").strip()
        if is_radar_url(apply_url_val):
            logger.info(
                "[%d/%d] Limpiando apply_url de dominio radar antes de insertar: %s",
                idx,
                len(candidates),
                apply_url_val,
            )
            apply_url_val = ""
            row["apply_url"] = ""

        apply_email_val = (row.get("apply_email") or "").strip()
        if not apply_url_val and not apply_email_val:
            reason = "Sin enlace oficial ni correo de postulación (solo enlace de sitio radar)."
            logger.info(
                "[%d/%d] Omitida: %s — %s (%s)",
                idx,
                len(candidates),
                row["company"],
                row["title"],
                reason,
            )
            discarded.append(
                {
                    "source": cand.source_name,
                    "titulo": row["title"],
                    "empresa": row["company"],
                    "motivo_descarte": reason,
                    "parser_mode": parser_mode,
                }
            )
            continue

        # Deduplicación post-normalización (por empresa + título ya limpios)
        if row["dedup_hash"] in existing_hashes or (
            row["apply_url"] and normalize_url(row["apply_url"]) in existing_urls
        ):
            skipped_dups += 1
            logger.info("[%d/%d] Duplicado detectado tras normalizar: %s — %s", idx, len(candidates), row["company"], row["title"])
            continue

        existing_hashes.add(row["dedup_hash"])
        if row["apply_url"]:
            existing_urls.add(normalize_url(row["apply_url"]))
        if row["source_reference_url"]:
            existing_urls.add(normalize_url(row["source_reference_url"]))

        accepted_rows.append({"parser_mode": parser_mode, "normalized": parsed, "supabase_row": row})

        # 4. Inserción en Supabase como borrador (status='draft')
        if not args.dry_run and sb_client is not None:
            if sb_client.insert_draft(row):
                inserted += 1
                logger.info(
                    "[%d/%d] Insertado como draft en Supabase: %s — %s",
                    idx,
                    len(candidates),
                    row["company"],
                    row["title"],
                )

    summary = {
        "dry_run": args.dry_run,
        "candidates_total": len(candidates),
        "skipped_duplicates": skipped_dups,
        "valid_ready_for_draft": len(accepted_rows),
        "discarded_count": len(discarded),
        "inserted_to_supabase": inserted,
        "valid_items": accepted_rows,
        "discarded_items": discarded,
    }

    if args.dry_run:
        print(json.dumps(summary, ensure_ascii=False, indent=2))
    else:
        logger.info(
            "Resumen final: %d candidatos, %d duplicados, %d descartados, %d insertados como draft.",
            len(candidates),
            skipped_dups,
            len(discarded),
            inserted,
        )

    return 0


if __name__ == "__main__":
    sys.exit(main())
