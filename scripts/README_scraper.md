# Automatización de Borradores en ChambaPre (Python / GitHub Actions)

Este flujo permite enviar convocatorias detectadas automáticamente (ej. desde portales públicos `.gob.pe` o feeds corporativos) como **borradores (`status = 'draft'`)** en Supabase para aprobarlas con 1 clic en `/admin → Borradores`.

## 1. Requisitos previos
- Haber ejecutado `supabase/schema.sql`, `supabase/migrations/freemium.sql` y `supabase/migrations/growth_and_analytics.sql`.
- Tener tus secretos en entorno local o GitHub Actions (`Settings → Secrets and variables → Actions`):
  - `SUPABASE_URL`: `https://tu-proyecto.supabase.co`
  - `SUPABASE_ANON_KEY` (o `SUPABASE_SERVICE_ROLE_KEY` si haces upsert por slug).

## 2. Ejemplo en Python (`insert_draft.py`)
```python
import os
import requests

SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
SUPABASE_KEY = os.environ["SUPABASE_ANON_KEY"]

draft_internship = {
    "slug": "bcrp-practicante-pro-economia-2026",
    "title": "Practicante Profesional de Estudios Económicos",
    "company": "Banco Central de Reserva del Perú (BCRP)",
    "short_name": "BCRP",
    "company_initials": "BC",
    "company_accent": "#047857",
    "type": "pro",
    "sector": "publico",
    "modality": "presencial",
    "area": "Administración / Finanzas",
    "city_region": "Lima",
    "zone": "Lima Centro",
    "location_detail": "Cercado de Lima, Lima",
    "deadline": "2026-12-30",
    "stipend": "S/ 1,400 mensuales",
    "summary": "Convocatoria oficial del BCRP para egresados de Economía.",
    "responsibilities": ["Apoyo en análisis macroeconómico y series estadísticas."],
    "requirements": ["Egresado reciente de Economía.", "Manejo de Python/Stata y Excel."],
    "benefits": ["Seguro médico privado", "Certificado oficial"],
    "apply_url": "https://www.bcrp.gob.pe/",
    "status": "draft",
}

res = requests.post(
    f"{SUPABASE_URL}/rest/v1/internships",
    headers={
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "Content-Type": "application/json",
        "Prefer": "return=representation",
    },
    json=draft_internship,
    timeout=15,
)
res.raise_for_status()
print("Borrador creado:", res.json()[0]["id"])
```

## 3. Ejemplo de GitHub Action programada (`.github/workflows/curate-drafts.yml`)
```yaml
name: Curar borradores diarios ChambaPre
on:
  schedule:
    - cron: "0 13 * * 1-5" # 8:00 AM hora Perú (UTC-5) de lunes a viernes
  workflow_dispatch:

jobs:
  fetch-drafts:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: pip install requests
      - env:
          SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          SUPABASE_ANON_KEY: ${{ secrets.SUPABASE_ANON_KEY }}
        run: python scripts/insert_draft.py
```
