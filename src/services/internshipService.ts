import { mockInternships } from '../data/mockInternships';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { AlertSubscriber, Internship, InternshipInput } from '../types/internship';
import { slugify } from '../utils/formatters';

const INTERNSHIPS_STORAGE_KEY = 'chambapre_internships_v1';
const SUBSCRIBERS_STORAGE_KEY = 'chambapre_subscribers_v1';

// DB row mapping for Supabase snake_case <-> TypeScript camelCase
interface InternshipRow {
  id: string;
  slug: string;
  title: string;
  company: string;
  company_initials: string;
  company_accent: string;
  logo_url?: string | null;
  type: Internship['type'];
  sector: Internship['sector'];
  modality: Internship['modality'];
  area: Internship['area'];
  city_region: Internship['cityRegion'];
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
  published_at: string;
}

function mapRowToInternship(row: InternshipRow): Internship {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    company: row.company,
    companyInitials: row.company_initials,
    companyAccent: row.company_accent,
    logoUrl: row.logo_url ?? undefined,
    type: row.type,
    sector: row.sector,
    modality: row.modality,
    area: row.area,
    cityRegion: row.city_region,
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
    publishedAt: row.published_at,
  };
}

function mapInternshipToRow(item: Internship): Omit<InternshipRow, 'id'> {
  return {
    slug: item.slug,
    title: item.title,
    company: item.company,
    company_initials: item.companyInitials,
    company_accent: item.companyAccent,
    logo_url: item.logoUrl ?? null,
    type: item.type,
    sector: item.sector,
    modality: item.modality,
    area: item.area,
    city_region: item.cityRegion,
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
    published_at: item.publishedAt,
  };
}

function readLocalInternships(): Internship[] {
  try {
    const raw = localStorage.getItem(INTERNSHIPS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(INTERNSHIPS_STORAGE_KEY, JSON.stringify(mockInternships));
      return mockInternships;
    }
    const parsed = JSON.parse(raw) as Internship[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : mockInternships;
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
      .order('deadline', { ascending: true });
    if (!error && data) {
      return (data as InternshipRow[]).map(mapRowToInternship);
    }
  }
  return readLocalInternships();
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

export async function createInternship(input: InternshipInput): Promise<Internship> {
  const nowIso = new Date().toISOString().split('T')[0];
  const generatedSlug =
    input.slug?.trim() || slugify(`${input.company}-${input.title}-${Date.now().toString().slice(-4)}`);

  const newItem: Internship = {
    ...input,
    id: `int-${Date.now()}`,
    slug: generatedSlug,
    publishedAt: nowIso,
  };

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

export async function updateInternship(id: string, input: InternshipInput): Promise<Internship> {
  const current = readLocalInternships();
  const existing = current.find((item) => item.id === id);
  const updatedItem: Internship = {
    ...input,
    id,
    slug: input.slug?.trim() || existing?.slug || slugify(`${input.company}-${input.title}`),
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

export function resetLocalMockInternships(): Internship[] {
  writeLocalInternships(mockInternships);
  return mockInternships;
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
