import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { ApplicationItem, ApplicationStatus } from '../types/freemium';
import type { Internship } from '../types/internship';

const STORAGE_KEY = 'chambapre_applications_v1';

function readLocal(): ApplicationItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ApplicationItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocal(items: ApplicationItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

async function getSignedInUserId(): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
  return data.user?.id ?? null;
}

export async function getApplications(): Promise<ApplicationItem[]> {
  const userId = await getSignedInUserId();
  if (userId && supabase) {
    const { data, error } = await supabase
      .from('applications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (!error && data) {
      return data.map((row) => ({
        id: row.id,
        internshipId: row.internship_id ?? undefined,
        title: row.title,
        company: row.company,
        url: row.url ?? undefined,
        deadline: row.deadline ?? undefined,
        status: row.status as ApplicationStatus,
        cvVersionNote: row.cv_version_note ?? '',
        notes: row.notes ?? '',
        createdAt: row.created_at,
      }));
    }
  }
  return readLocal();
}

export async function saveInternshipToTracker(
  internship: Internship
): Promise<ApplicationItem> {
  const item: ApplicationItem = {
    id: `app-${Date.now()}`,
    internshipId: internship.id,
    slug: internship.slug,
    title: internship.title,
    company: internship.shortName || internship.company,
    url: internship.applyUrl || `/practica/${internship.slug}`,
    deadline: internship.deadline,
    status: 'saved',
    cvVersionNote: '',
    notes: '',
    createdAt: new Date().toISOString(),
  };

  const userId = await getSignedInUserId();
  if (userId && supabase) {
    const { data, error } = await supabase
      .from('applications')
      .insert({
        user_id: userId,
        title: item.title,
        company: item.company,
        url: item.url ?? null,
        deadline: item.deadline ?? null,
        status: item.status,
        cv_version_note: item.cvVersionNote,
        notes: item.notes,
      })
      .select('*')
      .single();

    if (!error && data) {
      return { ...item, id: data.id, createdAt: data.created_at };
    }
  }

  const current = readLocal();
  const exists = current.find(
    (a) => a.internshipId === internship.id || a.slug === internship.slug
  );
  if (exists) return exists;
  const updated = [item, ...current];
  writeLocal(updated);
  return item;
}

export async function createCustomApplication(input: {
  title: string;
  company: string;
  url?: string;
  deadline?: string;
  status?: ApplicationStatus;
  cvVersionNote?: string;
  notes?: string;
}): Promise<ApplicationItem> {
  const item: ApplicationItem = {
    id: `app-${Date.now()}`,
    title: input.title.trim(),
    company: input.company.trim(),
    url: input.url?.trim() || undefined,
    deadline: input.deadline?.trim() || undefined,
    status: input.status || 'saved',
    cvVersionNote: input.cvVersionNote?.trim() || '',
    notes: input.notes?.trim() || '',
    createdAt: new Date().toISOString(),
  };

  const userId = await getSignedInUserId();
  if (userId && supabase) {
    const { data, error } = await supabase
      .from('applications')
      .insert({
        user_id: userId,
        title: item.title,
        company: item.company,
        url: item.url ?? null,
        deadline: item.deadline ?? null,
        status: item.status,
        cv_version_note: item.cvVersionNote,
        notes: item.notes,
      })
      .select('*')
      .single();

    if (!error && data) {
      return { ...item, id: data.id, createdAt: data.created_at };
    }
  }

  const current = readLocal();
  writeLocal([item, ...current]);
  return item;
}

export async function updateApplication(
  id: string,
  patch: Partial<Pick<ApplicationItem, 'status' | 'cvVersionNote' | 'notes' | 'deadline'>>
): Promise<void> {
  const userId = await getSignedInUserId();
  if (userId && supabase) {
    await supabase
      .from('applications')
      .update({
        ...(patch.status !== undefined ? { status: patch.status } : {}),
        ...(patch.cvVersionNote !== undefined ? { cv_version_note: patch.cvVersionNote } : {}),
        ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
        ...(patch.deadline !== undefined ? { deadline: patch.deadline } : {}),
      })
      .eq('id', id)
      .eq('user_id', userId);
  }

  const current = readLocal();
  writeLocal(current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
}

export async function deleteApplication(id: string): Promise<void> {
  const userId = await getSignedInUserId();
  if (userId && supabase) {
    await supabase.from('applications').delete().eq('id', id).eq('user_id', userId);
  }
  const current = readLocal();
  writeLocal(current.filter((item) => item.id !== id));
}
