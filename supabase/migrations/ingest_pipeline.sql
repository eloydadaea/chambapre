-- =====================================================================
-- ChambaPre (@chambapre.pe) — Migración: Pipeline Semi-Automático de Ingesta
-- Agrega referencia interna (ej. post de LinkedIn) y hash de deduplicación.
-- =====================================================================

alter table public.internships
  add column if not exists source_reference_url text,
  add column if not exists dedup_hash text;

create index if not exists idx_internships_dedup_hash
  on public.internships (dedup_hash);

create index if not exists idx_internships_apply_url
  on public.internships (apply_url);
