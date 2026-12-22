"""
Fuentes configurables y adaptadores modulares para el pipeline de ingesta de ChambaPre.

Buenas prácticas aplicadas:
- Respeta robots.txt antes de solicitar cualquier página web.
- User-Agent identificable (ChambaPreBot).
- Pausas configurables entre requests y límite máximo por corrida.
- Nunca scrapea feeds privados de LinkedIn ni intenta saltar login/CAPTCHAs.
- En sitios "radar", prioriza extraer el enlace directo de postulación oficial
  (portal de empresa, Workday, HiringRoom, Airavirtual, Forms o correo oficial).
"""

from __future__ import annotations

import logging
import re
import time
import xml.etree.ElementTree as ET
from dataclasses import dataclass, field
from typing import Iterable, Optional
from urllib.parse import parse_qs, urljoin, urlparse
from urllib.robotparser import RobotFileParser

import requests
from bs4 import BeautifulSoup

logger = logging.getLogger("chambapre.sources")

USER_AGENT = "ChambaPreBot/1.0 (+https://chambapre.pe; contacto@chambapre.pe)"

# =============================================================================
# 1. FEEDS RSS DE GOOGLE ALERTS
# =============================================================================
# Cómo crearlos en https://www.google.com/alerts :
# 1) Pega cada query sugerida abajo en Google Alerts.
# 2) En "Mostrar opciones" -> "Enviar a": selecciona "Feed RSS".
# 3) Copia la URL del feed RSS generado y pégala en el campo "rss_url" abajo.
# =============================================================================
GOOGLE_ALERTS_RSS_FEEDS: list[dict[str, str]] = [
    {
        "name": "LinkedIn Posts — BCP + Forms",
        "query_sugerida": (
            'site:linkedin.com/posts "BCP" ("practicante" OR "prácticas") '
            '("forms" OR "office.com" OR "docs.google.com")'
        ),
        "rss_url": "https://www.google.com/alerts/feeds/16786128930435232013/2045976786807621412",
        "kind": "linkedin_post_alert",
    },
    {
        "name": "LinkedIn Posts — Practicantes Lima + Forms",
        "query_sugerida": (
            'site:linkedin.com/posts ("practicante preprofesional" OR "practicante profesional") '
            'Lima ("forms.office" OR "forms.gle" OR "docs.google.com/forms")'
        ),
        "rss_url": "https://www.google.com/alerts/feeds/16786128930435232013/14677825285800068371",
        "kind": "linkedin_post_alert",
    },
    {
        "name": "Portales — Bumeran Perú Prácticas",
        "query_sugerida": 'site:bumeran.com.pe "practicante" Lima',
        "rss_url": "https://www.google.com/alerts/feeds/16786128930435232013/17307126344454662086",
        "kind": "portal_alert",
    },
    {
        "name": "Portales — LinkedIn Jobs Perú Prácticas",
        "query_sugerida": 'site:linkedin.com/jobs ("practicante preprofesional" OR "practicante profesional") Peru',
        "rss_url": "https://www.google.com/alerts/feeds/16786128930435232013/2045976786807620570",
        "kind": "portal_alert",
    },
]

# =============================================================================
# 2. PORTALES ATS Y SECTOR PÚBLICO (VERIFICADOS EN PERÚ)
# =============================================================================
# Solo tienen "enabled": True los portales verificados con PoliteHttpClient:
# - permitidos por robots.txt,
# - sin bloqueo de login/anti-bot,
# - devuelven enlaces reales de prácticas en HTML estático (requests + BS4).
# =============================================================================
ATS_AND_PUBLIC_SOURCES: list[dict] = [
    # --- ACTIVOS (VERIFICADOS) ---
    {
        "name": "KPMG Perú (HiringRoom)",
        "provider": "hiringroom",
        "url": "https://kpmgperu.hiringroom.com/jobs",
        "link_selector": "a[href*='/jobs/get_vacancy/']",
        "sector": "privado",
        "enabled": True,
    },
    {
        "name": "Compartamos Banco Perú (HiringRoom)",
        "provider": "hiringroom",
        "url": "https://compartamosbanco.hiringroom.com/jobs",
        "link_selector": "a[href*='/jobs/get_vacancy/']",
        "sector": "privado",
        "enabled": True,
    },
    {
        "name": "Diners Club Perú (HiringRoom)",
        "provider": "hiringroom",
        "url": "https://dinersclubperu.hiringroom.com/jobs",
        "link_selector": "a[href*='/jobs/get_vacancy/']",
        "sector": "privado",
        "enabled": True,
    },
    {
        "name": "Protecta Security Perú (HiringRoom)",
        "provider": "hiringroom",
        "url": "https://protectasecurity.hiringroom.com/jobs",
        "link_selector": "a[href*='/jobs/get_vacancy/']",
        "sector": "privado",
        "enabled": True,
    },
    {
        "name": "Bitel Perú (HiringRoom)",
        "provider": "hiringroom",
        "url": "https://bitel.hiringroom.com/jobs",
        "link_selector": "a[href*='/jobs/get_vacancy/']",
        "sector": "privado",
        "enabled": True,
    },
    {
        "name": "Gilat Networks Perú (HiringRoom)",
        "provider": "hiringroom",
        "url": "https://gilatperu.hiringroom.com/jobs",
        "link_selector": "a[href*='/jobs/get_vacancy/']",
        "sector": "privado",
        "enabled": True,
    },
    {
        "name": "Ajinomoto del Perú (HiringRoom)",
        "provider": "hiringroom",
        "url": "https://ajinomoto.hiringroom.com/jobs",
        "link_selector": "a[href*='/jobs/get_vacancy/']",
        "sector": "privado",
        "enabled": True,
    },
    {
        "name": "AENZA / UNNA / Cumbra Perú (HiringRoom)",
        "provider": "hiringroom",
        "url": "https://aenza.hiringroom.com/jobs",
        "link_selector": "a[href*='/jobs/get_vacancy/']",
        "sector": "privado",
        "enabled": True,
    },
    {
        "name": "Khana Consultores Perú (HiringRoom)",
        "provider": "hiringroom",
        "url": "https://khanaconsultores.hiringroom.com/jobs",
        "link_selector": "a[href*='/jobs/get_vacancy/']",
        "sector": "privado",
        "enabled": True,
    },
    # --- INACTIVOS (BLOQUEO WAF / SPA JS / SIN PRÁCTICAS ACTIVAS HOY) ---
    {
        "name": "Talento Perú (SERVIR — Sector Público)",
        "provider": "servir",
        # Bloqueado por WAF/403 desde IPs cloud (www.servir.gob.pe devuelve error WAF y app.servir.gob.pe HTTP 403).
        # Alternativa recomendada: Google Alerts RSS con site:gob.pe "convocatoria" "practicante".
        "url": "https://www.servir.gob.pe/talento-peru/",
        "link_selector": "a[href*='convocatoria'], a[href*='practica']",
        "sector": "publico",
        "enabled": False,
    },
    {
        "name": "BCRP — Banco Central de Reserva del Perú (HiringRoom)",
        "provider": "hiringroom",
        # Verificado robots=True y HTTP 200, pero sin vacantes de prácticas publicadas hoy.
        "url": "https://bcrp.hiringroom.com/jobs",
        "link_selector": "a[href*='/jobs/get_vacancy/']",
        "sector": "publico",
        "enabled": False,
    },
    {
        "name": "Grupo Auna Perú (Airavirtual)",
        "provider": "airavirtual",
        # Portal SPA renderizado por JS (0 enlaces en HTML estático con requests + BeautifulSoup).
        "url": "https://jobs.airavirtual.com/grupo_auna",
        "link_selector": "a[href*='postula']",
        "sector": "privado",
        "enabled": False,
    },
    {
        "name": "BBVA Perú (Workday)",
        "provider": "workday",
        # Devuelve HTTP 429 (rate-limit) / renderizado por JS; monitorear vía Google Alerts RSS.
        "url": "https://bbva.wd3.myworkdayjobs.com/es/BBVA",
        "link_selector": "a[href*='/job/']",
        "sector": "privado",
        "enabled": False,
    },
    {
        "name": "BCP / Grupo Credicorp vía ManpowerGroup (Avature)",
        "provider": "avature",
        # /practicantes es un formulario directo de postulación (0 enlaces de listado) y /careers está bloqueado en robots.txt.
        # Capturar sus enlaces ?jobId= vía Google Alerts RSS: site:linkedin.com/posts "manpowergrouppe.avature.net/practicantes"
        "url": "https://manpowergrouppe.avature.net/practicantes",
        "link_selector": "a[href*='jobId=']",
        "sector": "privado",
        "enabled": False,
    },
]

# =============================================================================
# 3. WEB EXTERNA USADA SOLO COMO "RADAR"
# =============================================================================
# Desactivado: practicas.pe oculta los enlaces oficiales detrás de modales JS/anuncios.
# =============================================================================
RADAR_SOURCES: list[dict] = [
    {
        "name": "Radar — practicas.pe (Portada)",
        "list_url": "https://www.practicas.pe/",
        "item_link_selector": "article a[href], h2 a[href], h3 a[href], a[href*='/practicas-']",
        "keywords": ["practicante", "prácticas", "practicas", "preprofesional", "profesional"],
        "max_pages_to_inspect": 8,
        "enabled": False,
    },
]

# Dominios considerados destinos oficiales de postulación (prioridad alta)
OFFICIAL_APPLY_DOMAINS: tuple[str, ...] = (
    "forms.office.com",
    "forms.gle",
    "docs.google.com/forms",
    "typeform.com",
    "avature.net",
    "myworkdayjobs.com",
    "hiringroom.com",
    "airavirtual.com",
    "successfactors.com",
    "successfactors.eu",
    "taleo.net",
    "bumeran.com.pe",
    "computrabajo.com.pe",
    "gob.pe",
    "convocatorias.servir.gob.pe",
    "viabcp.com",
    "interbank.pe",
    "bbva.pe",
    "scotiabank.com.pe",
    "alicorp.com.pe",
    "gloria.com.pe",
    "rimac.com",
    "pacifico.com.pe",
)

# Dominios que no deben ser scrapeados directamente (muros de login / anti-bot)
BLOCKED_FETCH_DOMAINS: tuple[str, ...] = (
    "linkedin.com",
    "lnkd.in",
    "facebook.com",
    "instagram.com",
    "forms.office.com",
    "forms.gle",
    "docs.google.com",
    "typeform.com",
)


@dataclass
class RawOfferCandidate:
    """Oferta cruda descubierta antes de pasar por deduplicación y Gemini."""

    source_name: str
    raw_text: str
    title_hint: str = ""
    company_hint: str = ""
    apply_url: str = ""
    apply_email: str = ""
    reference_url: str = ""
    sector_hint: str = "privado"
    extra_links: list[str] = field(default_factory=list)


class PoliteHttpClient:
    """Cliente HTTP que respeta robots.txt, usa User-Agent identificable y aplica pausas."""

    def __init__(self, delay_seconds: float = 2.0, timeout: int = 12) -> None:
        self.delay_seconds = max(0.5, delay_seconds)
        self.timeout = timeout
        self.session = requests.Session()
        self.session.headers.update(
            {
                "User-Agent": USER_AGENT,
                "Accept-Language": "es-PE,es;q=0.9,en;q=0.5",
            }
        )
        self._robots_cache: dict[str, Optional[RobotFileParser]] = {}
        self._last_request_ts: float = 0.0

    def is_blocked_domain(self, url: str) -> bool:
        host = urlparse(url).netloc.lower()
        return any(blocked in host for blocked in BLOCKED_FETCH_DOMAINS)

    def can_fetch(self, url: str) -> bool:
        parsed = urlparse(url)
        if parsed.scheme not in ("http", "https"):
            return False
        if self.is_blocked_domain(url):
            logger.info("Omitiendo fetch directo a dominio restringido/login: %s", url)
            return False

        origin = f"{parsed.scheme}://{parsed.netloc}"
        if origin not in self._robots_cache:
            rp = RobotFileParser()
            robots_url = f"{origin}/robots.txt"
            try:
                resp = self.session.get(robots_url, timeout=6)
                if resp.status_code == 200:
                    rp.parse(resp.text.splitlines())
                    self._robots_cache[origin] = rp
                else:
                    # Sin robots.txt explícito: permitido con precaución
                    self._robots_cache[origin] = None
            except requests.RequestException:
                self._robots_cache[origin] = None

        rp = self._robots_cache[origin]
        if rp is None:
            return True
        allowed = rp.can_fetch(USER_AGENT, url)
        if not allowed:
            logger.warning("robots.txt desautoriza el acceso a: %s", url)
        return allowed

    def get(self, url: str, check_robots: bool = True) -> Optional[requests.Response]:
        if check_robots and not self.can_fetch(url):
            return None

        elapsed = time.time() - self._last_request_ts
        if elapsed < self.delay_seconds:
            time.sleep(self.delay_seconds - elapsed)

        try:
            resp = self.session.get(url, timeout=self.timeout)
            self._last_request_ts = time.time()
            if resp.status_code >= 400:
                logger.warning("HTTP %s al leer %s", resp.status_code, url)
                return None
            return resp
        except requests.RequestException as exc:
            logger.warning("Error de red al leer %s: %s", url, exc)
            return None


def is_too_old(text: str) -> bool:
    """Descarta publicaciones antiguas ('hace X año/años' o 'hace 2+ meses')."""
    lower = (text or "").lower()
    if re.search(r"hace\s+\d+\s+a[ñn]o", lower):
        return True
    match_meses = re.search(r"hace\s+(\d+)\s+mes", lower)
    if match_meses and int(match_meses.group(1)) >= 2:
        return True
    return False


def unwrap_google_alert_url(url: str) -> str:
    """Extrae la URL real desde enlaces de redirección de Google Alerts."""
    parsed = urlparse(url)
    if "google.com" in parsed.netloc and parsed.path == "/url":
        qs = parse_qs(parsed.query)
        target = qs.get("url") or qs.get("q")
        if target:
            return target[0]
    return url


def extract_urls_from_text(text: str) -> list[str]:
    return re.findall(r"https?://[^\s<>\"')]+", text or "")


def extract_emails_from_text(text: str) -> list[str]:
    return re.findall(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", text or "")


RADAR_BLOCKED_DOMAINS: tuple[str, ...] = ("practicas.pe",)


def _strip_www(host: str) -> str:
    h = (host or "").strip().lower()
    return h[4:] if h.startswith("www.") else h


def get_radar_domains() -> set[str]:
    """Devuelve todos los dominios raíz configurados como radar (sin 'www.')."""
    domains: set[str] = {_strip_www(d) for d in RADAR_BLOCKED_DOMAINS if d}
    for src in RADAR_SOURCES:
        list_url = (src.get("list_url") or "").strip()
        if list_url:
            root = _strip_www(urlparse(list_url).netloc)
            if root:
                domains.add(root)
    return domains


def is_radar_url(url: str) -> bool:
    """Retorna True si la URL pertenece a practicas.pe o a cualquier dominio configurado como radar."""
    cleaned = (url or "").strip().lower()
    if not cleaned:
        return False
    host = _strip_www(urlparse(cleaned).netloc)
    for radar_domain in get_radar_domains():
        if host == radar_domain or host.endswith(f".{radar_domain}") or radar_domain in cleaned:
            return True
    return False


def pick_official_apply_url(urls: Iterable[str], radar_host: str = "") -> str:
    """Elige el enlace de postulación más oficial, evitando el dominio radar."""
    radar_root = _strip_www(radar_host)
    cleaned: list[str] = []
    for raw in urls:
        u = raw.strip().rstrip(".,;)")
        if not u.startswith(("http://", "https://")):
            continue
        host = _strip_www(urlparse(u).netloc)
        lower_u = u.lower()
        if is_radar_url(u):
            continue
        if radar_root and (host == radar_root or host.endswith(f".{radar_root}")):
            continue
        if any(skip in host for skip in ("facebook.com", "instagram.com", "tiktok.com", "whatsapp.com", "t.me", "youtube.com", "twitter.com", "x.com")):
            continue
        if any(skip_path in lower_u for skip_path in ("linkedin.com/company/", "linkedin.com/in/")):
            continue
        cleaned.append(u)

    # Prioridad 1: dominios ATS / Forms / empresas conocidas / .gob.pe
    for u in cleaned:
        lower = u.lower()
        if any(dom in lower for dom in OFFICIAL_APPLY_DOMAINS):
            return u

    # Prioridad 2: cualquier enlace externo que parezca formulario o portal de empleo
    for u in cleaned:
        lower = u.lower()
        if any(tok in lower for tok in ("postul", "empleo", "career", "trabajo", "talento", "job", "vacan", "form")):
            return u

    return cleaned[0] if cleaned else ""


def html_to_clean_text(html: str, max_chars: int = 8000) -> str:
    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["script", "style", "noscript", "svg", "nav", "footer", "aside"]):
        tag.decompose()
    text = soup.get_text(separator="\n", strip=True)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text[:max_chars]


def fetch_google_alert_items(client: PoliteHttpClient, max_items: int) -> list[RawOfferCandidate]:
    """Lee los feeds RSS configurados en GOOGLE_ALERTS_RSS_FEEDS."""
    candidates: list[RawOfferCandidate] = []
    ns = {"atom": "http://www.w3.org/2005/Atom"}

    for feed in GOOGLE_ALERTS_RSS_FEEDS:
        rss_url = feed.get("rss_url", "").strip()
        if not rss_url:
            continue
        if len(candidates) >= max_items:
            break

        logger.info("Leyendo Google Alert RSS: %s", feed["name"])
        # Google Alerts RSS es un feed público de Atom; no requiere robots.txt de web HTML
        resp = client.get(rss_url, check_robots=False)
        if not resp:
            continue

        try:
            root = ET.fromstring(resp.text)
        except ET.ParseError as exc:
            logger.warning("XML inválido en %s: %s", feed["name"], exc)
            continue

        for entry in root.findall("atom:entry", ns):
            if len(candidates) >= max_items:
                break

            title_el = entry.find("atom:title", ns)
            content_el = entry.find("atom:content", ns)
            link_el = entry.find("atom:link", ns)

            title = BeautifulSoup(title_el.text or "", "html.parser").get_text(" ", strip=True) if title_el is not None else ""
            snippet = BeautifulSoup(content_el.text or "", "html.parser").get_text(" ", strip=True) if content_el is not None else ""
            raw_link = link_el.attrib.get("href", "") if link_el is not None else ""
            real_url = unwrap_google_alert_url(raw_link)

            urls_in_snippet = extract_urls_from_text(snippet)
            emails_in_snippet = extract_emails_from_text(snippet)

            if feed.get("kind") == "linkedin_post_alert":
                # Para posts públicos de LinkedIn: guardamos el post como referencia
                # y buscamos un Forms/portal oficial dentro del snippet (sin scrapear LinkedIn privado)
                apply_url = pick_official_apply_url(urls_in_snippet)
                ref_url = real_url
                raw_text = f"Título alerta: {title}\nResumen del post: {snippet}\nURL del post: {ref_url}"
            else:
                apply_url = real_url
                ref_url = ""
                raw_text = f"Título: {title}\nResumen: {snippet}\nURL: {real_url}"
                # Si es un portal público permitido por robots.txt, intentamos enriquecer el texto
                if real_url and client.can_fetch(real_url):
                    page_resp = client.get(real_url, check_robots=False)
                    if page_resp and "text/html" in page_resp.headers.get("Content-Type", ""):
                        raw_text = f"Título: {title}\n\n{html_to_clean_text(page_resp.text)}"

            candidates.append(
                RawOfferCandidate(
                    source_name=feed["name"],
                    raw_text=raw_text,
                    title_hint=title,
                    apply_url=apply_url,
                    apply_email=emails_in_snippet[0] if emails_in_snippet else "",
                    reference_url=ref_url,
                )
            )

    return candidates


def fetch_ats_items(client: PoliteHttpClient, max_items: int) -> list[RawOfferCandidate]:
    """Lee portales ATS y de sector público habilitados en ATS_AND_PUBLIC_SOURCES."""
    candidates: list[RawOfferCandidate] = []

    for src in ATS_AND_PUBLIC_SOURCES:
        if not src.get("enabled") or not src.get("url"):
            continue
        if len(candidates) >= max_items:
            break

        logger.info("Consultando portal ATS/Público: %s", src["name"])
        resp = client.get(src["url"], check_robots=True)
        if not resp:
            continue

        soup = BeautifulSoup(resp.text, "html.parser")
        seen_links: set[str] = set()
        for a in soup.select(src.get("link_selector", "a[href]")):
            if len(candidates) >= max_items:
                break
            href = a.get("href", "").strip()
            if not href:
                continue
            full_url = urljoin(src["url"], href)
            if full_url in seen_links:
                continue
            seen_links.add(full_url)

            link_text = a.get_text(" ", strip=True)
            if not any(kw in (link_text + " " + full_url).lower() for kw in ("practic", "intern", "preprofesional", "profesional")):
                continue

            if is_too_old(link_text):
                logger.info("Omitiendo vacante antigua (%s): %s", src["name"], link_text[:80])
                continue

            detail_resp = client.get(full_url, check_robots=True)
            if not detail_resp:
                continue
            clean_text = html_to_clean_text(detail_resp.text)
            emails = extract_emails_from_text(clean_text)

            candidates.append(
                RawOfferCandidate(
                    source_name=src["name"],
                    raw_text=f"Fuente: {src['name']}\nTítulo enlace: {link_text}\nURL: {full_url}\n\n{clean_text}",
                    title_hint=link_text,
                    apply_url=full_url,
                    apply_email=emails[0] if emails else "",
                    sector_hint=src.get("sector", "privado"),
                )
            )

    return candidates


def fetch_radar_items(client: PoliteHttpClient, max_items: int) -> list[RawOfferCandidate]:
    """
    Usa la web externa SOLO como radar de descubrimiento y prioriza extraer
    el enlace directo de postulación oficial (empresa, Workday, HiringRoom,
    Airavirtual, Forms o correo oficial) en lugar de enlazar al agregador.
    """
    candidates: list[RawOfferCandidate] = []

    for src in RADAR_SOURCES:
        list_url = (src.get("list_url") or "").strip()
        if not src.get("enabled") or not list_url:
            continue
        if len(candidates) >= max_items:
            break

        radar_host = urlparse(list_url).netloc.lower()
        logger.info("Escaneando web radar: %s (%s)", src["name"], list_url)
        resp = client.get(list_url, check_robots=True)
        if not resp:
            continue

        soup = BeautifulSoup(resp.text, "html.parser")
        keywords = [k.lower() for k in src.get("keywords", ["practicante", "prácticas"])]
        limit_pages = min(int(src.get("max_pages_to_inspect", 8)), max_items - len(candidates))

        inspected = 0
        seen_urls: set[str] = set()
        for a in soup.select(src.get("item_link_selector", "a[href]")):
            if inspected >= limit_pages or len(candidates) >= max_items:
                break
            href = a.get("href", "").strip()
            if not href:
                continue
            detail_url = urljoin(list_url, href)
            if detail_url in seen_urls or detail_url == list_url:
                continue

            anchor_text = a.get_text(" ", strip=True)
            haystack = f"{anchor_text} {detail_url}".lower()
            if keywords and not any(k in haystack for k in keywords):
                continue

            seen_urls.add(detail_url)
            inspected += 1

            detail_resp = client.get(detail_url, check_robots=True)
            if not detail_resp:
                continue

            detail_soup = BeautifulSoup(detail_resp.text, "html.parser")
            content_root = detail_soup.find("main") or detail_soup.find("article") or detail_soup
            for tag in content_root(["header", "footer", "nav", "aside"]):
                tag.decompose()
            outgoing_urls: list[str] = []
            mailto_emails: list[str] = []
            for link in content_root.find_all("a", href=True):
                h = link["href"].strip()
                if h.lower().startswith("mailto:"):
                    mailto_emails.append(h[7:].split("?")[0].strip())
                elif h.startswith(("http://", "https://")):
                    outgoing_urls.append(h)

            clean_text = html_to_clean_text(detail_resp.text)
            text_urls = extract_urls_from_text(clean_text)
            text_emails = extract_emails_from_text(clean_text)

            official_apply_url = pick_official_apply_url(
                [*outgoing_urls, *text_urls],
                radar_host=radar_host,
            )
            apply_email = (mailto_emails or text_emails or [""])[0]

            if not official_apply_url and not apply_email:
                logger.info(
                    "Radar: se omite '%s' porque no se halló enlace ni correo oficial (evitamos enlazar al agregador).",
                    anchor_text[:60],
                )
                continue

            candidates.append(
                RawOfferCandidate(
                    source_name=f"Radar: {src['name']}",
                    raw_text=clean_text,
                    title_hint=anchor_text,
                    apply_url=official_apply_url,
                    apply_email=apply_email,
                    # Guardamos la URL del radar solo como referencia interna si no hay otra
                    reference_url=detail_url,
                    extra_links=outgoing_urls[:10],
                )
            )

    return candidates


def get_sample_candidates() -> list[RawOfferCandidate]:
    """Oferta realista de prueba (post de LinkedIn de BCP con Microsoft Forms) para --dry-run --sample."""
    return [
        RawOfferCandidate(
            source_name="Sample — LinkedIn Post BCP + Microsoft Forms",
            title_hint="Practicante Preprofesional de Ingeniería de Datos — BCP",
            company_hint="BCP",
            apply_url="https://forms.office.com/r/ejemploBCPData2026",
            reference_url="https://www.linkedin.com/posts/bcp-ejemplo-practicante-datos-2026",
            raw_text=(
                "¡En el BCP seguimos buscando talento joven! 🚀\n"
                "Estamos en búsqueda de un/a Practicante Preprofesional de Ingeniería de Datos "
                "para nuestra sede en La Molina (modalidad híbrida, 2 veces por semana en oficina).\n"
                "¿Qué buscamos?\n"
                "- Estudiantes de 7mo a 9no ciclo de Ingeniería de Sistemas, Ciencias de la Computación, "
                "Ingeniería Industrial o Estadística.\n"
                "- Manejo intermedio de SQL y Python (pandas).\n"
                "- Deseable conocimientos básicos de Power BI o nube (GCP/Azure).\n"
                "- Disponibilidad para realizar prácticas preprofesionales por 30 horas semanales.\n"
                "Ofrecemos subvención competitiva (S/ 1,350), seguro FOLA cubierto al 100% y línea de carrera.\n"
                "Postula hasta el 2026-12-30 en nuestro formulario oficial: "
                "https://forms.office.com/r/ejemploBCPData2026"
            ),
        ),
        RawOfferCandidate(
            source_name="Sample — Descarte por experiencia (>1 año)",
            title_hint="Analista Senior de Ventas por Comisión",
            company_hint="Comercial XYZ",
            apply_url="https://ejemplo.com/ventas-senior",
            raw_text=(
                "Buscamos vendedor con mínimo 3 años de experiencia comprobada en ventas de campo. "
                "Pago 100% por comisiones sin sueldo base. Lima."
            ),
        ),
    ]
