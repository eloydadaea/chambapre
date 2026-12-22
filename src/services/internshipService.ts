import { mockInternships } from '../data/mockInternships';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { AlertSubscriber, Internship, InternshipInput } from '../types/internship';
import { slugify } from '../utils/formatters';

const INTERNSHIPS_STORAGE_KEY = 'chambapre_internships_v1';
const MOCK_CLEARED_STORAGE_KEY = 'chambapre_mock_cleared_v1';
const SUBSCRIBERS_STORAGE_KEY = 'chambapre_subscribers_v1';

const MOCK_IDS = new Set(mockInternships.map((item) => item.id));
const MOCK_SLUGS = new Set(mockInternships.map((item) => item.slug));

export function isMockInternship(item: Pick<Internship, 'id' | 'slug'>): boolean {
  return MOCK_IDS.has(item.id) || MOCK_SLUGS.has(item.slug);
}

// DB row mapping for Supabase snake_case <-> TypeScript camelCase
interface InternshipRow {
  id: string;
  slug: string;
  title: string;
  company: string;
  short_name?: string | null;
  company_initials: string;
  company_accent: string;
  logo_url?: string | null;
  type: Internship['type'];
  sector: Internship['sector'];
  modality: Internship['modality'];
  area: Internship['area'];
  city_region: Internship['cityRegion'];
  zone?: Internship['zone'] | null;
  location_detail: string;
  deadline: string;
  stipend?: string | null;
  summary: string;
  responsibilities: string[];
  requirements: string[];
  benefits: string[];
  apply_url?: string | null;
  apply_email?: string | null;
  apply_subject?: string | null;
  featured?: boolean;
  is_featured?: boolean;
  featured_until?: string | null;
  status?: Internship['status'] | null;
  wants_featured?: boolean | null;
  source_reference_url?: string | null;
  dedup_hash?: string | null;
  published_at: string;
}

function mapRowToInternship(row: InternshipRow): Internship {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    company: row.company,
    shortName: row.short_name ?? undefined,
    companyInitials: row.company_initials,
    companyAccent: row.company_accent,
    logoUrl: row.logo_url ?? undefined,
    type: row.type,
    sector: row.sector,
    modality: row.modality,
    area: row.area,
    cityRegion: row.city_region,
    zone: row.zone ?? undefined,
    locationDetail: row.location_detail,
    deadline: row.deadline,
    stipend: row.stipend ?? undefined,
    summary: row.summary,
    responsibilities: row.responsibilities ?? [],
    requirements: row.requirements ?? [],
    benefits: row.benefits ?? [],
    applyUrl: row.apply_url ?? undefined,
    applyEmail: row.apply_email ?? undefined,
    applySubject: row.apply_subject ?? undefined,
    featured: Boolean(row.featured),
    isFeatured: Boolean(row.is_featured),
    featuredUntil: row.featured_until ?? undefined,
    status: row.status ?? 'published',
    wantsFeatured: Boolean(row.wants_featured),
    sourceReferenceUrl: row.source_reference_url ?? undefined,
    dedupHash: row.dedup_hash ?? undefined,
    publishedAt: row.published_at,
  };
}

function mapInternshipToRow(item: Internship): Omit<InternshipRow, 'id'> {
  return {
    slug: item.slug,
    title: item.title,
    company: item.company,
    short_name: item.shortName?.trim() || null,
    company_initials: item.companyInitials,
    company_accent: item.companyAccent,
    logo_url: item.logoUrl ?? null,
    type: item.type,
    sector: item.sector,
    modality: item.modality,
    area: item.area,
    city_region: item.cityRegion,
    zone: item.zone ?? null,
    location_detail: item.locationDetail,
    deadline: item.deadline,
    stipend: item.stipend ?? null,
    summary: item.summary,
    responsibilities: item.responsibilities,
    requirements: item.requirements,
    benefits: item.benefits,
    apply_url: item.applyUrl ?? null,
    apply_email: item.applyEmail ?? null,
    apply_subject: item.applySubject ?? null,
    featured: Boolean(item.featured),
    is_featured: Boolean(item.isFeatured),
    featured_until: item.featuredUntil ?? null,
    status: item.status ?? 'published',
    wants_featured: Boolean(item.wantsFeatured),
    source_reference_url: item.sourceReferenceUrl?.trim() || null,
    dedup_hash: item.dedupHash ?? null,
    published_at: item.publishedAt,
  };
}

function readLocalInternships(): Internship[] {
  try {
    const raw = localStorage.getItem(INTERNSHIPS_STORAGE_KEY);
    const mockCleared = localStorage.getItem(MOCK_CLEARED_STORAGE_KEY) === 'true';
    if (!raw) {
      if (mockCleared) return [];
      localStorage.setItem(INTERNSHIPS_STORAGE_KEY, JSON.stringify(mockInternships));
      return mockInternships;
    }
    const parsed = JSON.parse(raw) as Internship[];
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return mockCleared ? [] : mockInternships;
  } catch {
    return mockInternships;
  }
}

function writeLocalInternships(items: Internship[]): void {
  try {
    localStorage.setItem(INTERNSHIPS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota issues in restricted environments
  }
}

export async function getInternships(): Promise<Internship[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('internships')
      .select('*')
      .eq('status', 'published')
      .order('deadline', { ascending: true });
    if (!error && data) {
      return (data as InternshipRow[]).map(mapRowToInternship);
    }
  }
  return readLocalInternships().filter((item) => (item.status ?? 'published') === 'published');
}

export async function getAllInternshipsForAdmin(): Promise<Internship[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('internships')
      .select('*')
      .order('published_at', { ascending: false });
    if (!error && data) {
      return (data as InternshipRow[]).map(mapRowToInternship);
    }
  }
  return readLocalInternships();
}

export async function submitCompanyDraft(input: InternshipInput): Promise<Internship> {
  const draftItem = buildInternshipEntity({ ...input, status: 'draft' });

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('internships')
      .insert(mapInternshipToRow(draftItem))
      .select('*')
      .single();
    if (error) {
      throw new Error(`No se pudo enviar el borrador: ${error.message}`);
    }
    return mapRowToInternship(data as InternshipRow);
  }

  const current = readLocalInternships();
  writeLocalInternships([draftItem, ...current]);
  return draftItem;
}

export async function approveDraftInternship(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('internships')
      .update({ status: 'published' })
      .eq('id', id);
    if (error) {
      throw new Error(`No se pudo aprobar el borrador: ${error.message}`);
    }
    return;
  }

  const current = readLocalInternships();
  writeLocalInternships(
    current.map((item) => (item.id === id ? { ...item, status: 'published' } : item))
  );
}

export async function getInternshipBySlug(slug: string): Promise<Internship | null> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('internships')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();
    if (!error && data) {
      return mapRowToInternship(data as InternshipRow);
    }
  }
  const all = readLocalInternships();
  return all.find((item) => item.slug === slug) ?? null;
}

function buildInternshipEntity(input: InternshipInput, indexOffset = 0): Internship {
  const nowIso = new Date().toISOString().split('T')[0];
  const uniqueSuffix = `${Date.now().toString().slice(-4)}${indexOffset ? `-${indexOffset}` : ''}`;
  const generatedSlug =
    input.slug?.trim() || slugify(`${input.shortName || input.company}-${input.title}-${uniqueSuffix}`);

  return {
    ...input,
    shortName: input.shortName?.trim() || undefined,
    id: `int-${Date.now()}-${indexOffset}`,
    slug: generatedSlug,
    publishedAt: nowIso,
  };
}

export async function createInternship(input: InternshipInput): Promise<Internship> {
  const newItem = buildInternshipEntity(input);

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('internships')
      .insert(mapInternshipToRow(newItem))
      .select('*')
      .single();
    if (error) {
      throw new Error(`Error al guardar en Supabase: ${error.message}`);
    }
    return mapRowToInternship(data as InternshipRow);
  }

  const current = readLocalInternships();
  const updated = [newItem, ...current];
  writeLocalInternships(updated);
  return newItem;
}

export async function createInternshipsBulk(inputs: InternshipInput[]): Promise<Internship[]> {
  if (inputs.length === 0) return [];
  const newItems = inputs.map((input, idx) => buildInternshipEntity(input, idx + 1));

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('internships')
      .insert(newItems.map(mapInternshipToRow))
      .select('*');
    if (error) {
      throw new Error(`Error al importar en Supabase: ${error.message}`);
    }
    return (data as InternshipRow[]).map(mapRowToInternship);
  }

  const current = readLocalInternships();
  const updated = [...newItems, ...current];
  writeLocalInternships(updated);
  return newItems;
}

export async function updateInternship(id: string, input: InternshipInput): Promise<Internship> {
  const current = readLocalInternships();
  const existing = current.find((item) => item.id === id);
  const updatedItem: Internship = {
    ...input,
    shortName: input.shortName?.trim() || undefined,
    id,
    slug: input.slug?.trim() || existing?.slug || slugify(`${input.shortName || input.company}-${input.title}`),
    publishedAt: existing?.publishedAt || new Date().toISOString().split('T')[0],
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('internships')
      .update(mapInternshipToRow(updatedItem))
      .eq('id', id)
      .select('*')
      .single();
    if (error) {
      throw new Error(`Error al actualizar en Supabase: ${error.message}`);
    }
    return mapRowToInternship(data as InternshipRow);
  }

  const next = current.map((item) => (item.id === id ? updatedItem : item));
  writeLocalInternships(next);
  return updatedItem;
}

export async function deleteInternship(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('internships').delete().eq('id', id);
    if (error) {
      throw new Error(`Error al eliminar en Supabase: ${error.message}`);
    }
    return;
  }

  const current = readLocalInternships();
  writeLocalInternships(current.filter((item) => item.id !== id));
}

export async function toggleInternshipFeatured(
  id: string,
  isFeatured: boolean
): Promise<void> {
  const featuredUntil = isFeatured
    ? new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]
    : null;

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('internships')
      .update({ is_featured: isFeatured, featured_until: featuredUntil })
      .eq('id', id);
    if (error) {
      throw new Error(`Error al actualizar destacada en Supabase: ${error.message}`);
    }
    return;
  }

  const current = readLocalInternships();
  writeLocalInternships(
    current.map((item) =>
      item.id === id
        ? { ...item, isFeatured, featuredUntil: featuredUntil ?? undefined }
        : item
    )
  );
}

export async function clearMockInternships(): Promise<Internship[]> {
  if (isSupabaseConfigured && supabase) {
    const slugsToDelete = Array.from(MOCK_SLUGS);
    const { error } = await supabase.from('internships').delete().in('slug', slugsToDelete);
    if (error) {
      throw new Error(`Error al limpiar datos de prueba en Supabase: ${error.message}`);
    }
    return getInternships();
  }

  try {
    localStorage.setItem(MOCK_CLEARED_STORAGE_KEY, 'true');
  } catch {
    // ignore
  }
  const current = readLocalInternships();
  const remaining = current.filter((item) => !isMockInternship(item));
  writeLocalInternships(remaining);
  return remaining;
}

export function resetLocalMockInternships(): Internship[] {
  try {
    localStorage.removeItem(MOCK_CLEARED_STORAGE_KEY);
  } catch {
    // ignore
  }
  const current = readLocalInternships();
  const realOnly = current.filter((item) => !isMockInternship(item));
  const merged = [...realOnly, ...mockInternships];
  writeLocalInternships(merged);
  return merged;
}

export async function createSubscriber(subscriber: AlertSubscriber): Promise<AlertSubscriber> {
  const payload: AlertSubscriber = {
    ...subscriber,
    id: `sub-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('subscribers')
      .insert({
        full_name: payload.fullName,
        contact_channel: payload.contactChannel,
        contact_value: payload.contactValue,
        career: payload.career,
        cycle: payload.cycle,
        internship_type: payload.internshipType,
      })
      .select('*')
      .single();

    if (error) {
      throw new Error(`Error al registrar alerta en Supabase: ${error.message}`);
    }

    return {
      ...payload,
      id: data.id,
      createdAt: data.created_at,
    };
  }

  try {
    const raw = localStorage.getItem(SUBSCRIBERS_STORAGE_KEY);
    const list: AlertSubscriber[] = raw ? JSON.parse(raw) : [];
    list.unshift(payload);
    localStorage.setItem(SUBSCRIBERS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }

  return payload;
}

export function getLocalSubscribersCount(): number {
  try {
    const raw = localStorage.getItem(SUBSCRIBERS_STORAGE_KEY);
    const list: AlertSubscriber[] = raw ? JSON.parse(raw) : [];
    return list.length;
  } catch {
    return 0;
  }
}
