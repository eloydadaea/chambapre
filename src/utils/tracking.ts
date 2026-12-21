import { isSupabaseConfigured, supabase } from '../lib/supabase';

const UTM_STORAGE_KEY = 'chambapre_utms_v1';
const REF_STORAGE_KEY = 'chambapre_referred_by_v1';
const ANALYTICS_STORAGE_KEY = 'chambapre_analytics_events_v1';

export interface UtmParams {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
}

export type AnalyticsEventType = 'apply_click' | 'zero_result_search' | 'view_detail';

export interface AnalyticsEvent {
  id: string;
  eventType: AnalyticsEventType;
  internshipId?: string;
  company?: string;
  searchQuery?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  createdAt: string;
}

export function captureAttributionFromUrl(): void {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);

  // Capture referral code (?ref=CODIGO) into localStorage
  const ref = params.get('ref')?.trim().toUpperCase();
  if (ref && ref.length >= 3 && ref.length <= 32) {
    try {
      localStorage.setItem(REF_STORAGE_KEY, ref);
    } catch {
      // ignore
    }
  }

  // Capture UTM parameters into sessionStorage
  const utm_source = params.get('utm_source')?.trim() || undefined;
  const utm_medium = params.get('utm_medium')?.trim() || undefined;
  const utm_campaign = params.get('utm_campaign')?.trim() || undefined;

  if (utm_source || utm_medium || utm_campaign) {
    try {
      sessionStorage.setItem(
        UTM_STORAGE_KEY,
        JSON.stringify({ utm_source, utm_medium, utm_campaign })
      );
    } catch {
      // ignore
    }
  }
}

export function getStoredUtms(): UtmParams {
  try {
    const raw = sessionStorage.getItem(UTM_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as UtmParams;
  } catch {
    return {};
  }
}

export function getStoredReferredBy(): string | null {
  try {
    return localStorage.getItem(REF_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function clearStoredReferredBy(): void {
  try {
    localStorage.removeItem(REF_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function readLocalEvents(): AnalyticsEvent[] {
  try {
    const raw = localStorage.getItem(ANALYTICS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AnalyticsEvent[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalEvents(events: AnalyticsEvent[]): void {
  try {
    localStorage.setItem(ANALYTICS_STORAGE_KEY, JSON.stringify(events.slice(0, 500)));
  } catch {
    // ignore
  }
}

export async function trackAnalyticsEvent(input: {
  eventType: AnalyticsEventType;
  internshipId?: string;
  company?: string;
  searchQuery?: string;
}): Promise<void> {
  const utms = getStoredUtms();
  const event: AnalyticsEvent = {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    eventType: input.eventType,
    internshipId: input.internshipId,
    company: input.company,
    searchQuery: input.searchQuery?.trim() || undefined,
    utmSource: utms.utm_source || 'directo',
    utmMedium: utms.utm_medium,
    utmCampaign: utms.utm_campaign,
    createdAt: new Date().toISOString(),
  };

  // Always mirror locally for fast B2B demo analytics
  const local = readLocalEvents();
  writeLocalEvents([event, ...local]);

  if (isSupabaseConfigured && supabase) {
    await supabase
      .from('analytics_events')
      .insert({
        event_type: event.eventType,
        internship_id: event.internshipId ?? null,
        company: event.company ?? null,
        search_query: event.searchQuery ?? null,
        utm_source: event.utmSource ?? null,
        utm_medium: event.utmMedium ?? null,
        utm_campaign: event.utmCampaign ?? null,
      })
      .then(() => {}, () => {});
  }
}

export async function getAnalyticsEvents(): Promise<AnalyticsEvent[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('analytics_events')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500);
    if (!error && data) {
      return data.map((row) => ({
        id: row.id,
        eventType: row.event_type as AnalyticsEventType,
        internshipId: row.internship_id ?? undefined,
        company: row.company ?? undefined,
        searchQuery: row.search_query ?? undefined,
        utmSource: row.utm_source ?? 'directo',
        utmMedium: row.utm_medium ?? undefined,
        utmCampaign: row.utm_campaign ?? undefined,
        createdAt: row.created_at,
      }));
    }
  }
  return readLocalEvents();
}

export interface UserPlanStats {
  free: number;
  pro: number;
  exact: boolean;
}

export async function getUserPlanStats(): Promise<UserPlanStats | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const { data, error } = await supabase
    .from('user_plans')
    .select('plan, pro_expires_at');

  if (error || !data) return null;

  const now = new Date();
  let free = 0;
  let pro = 0;

  for (const row of data as Array<{ plan?: string; pro_expires_at?: string | null }>) {
    const expired = row.pro_expires_at ? new Date(row.pro_expires_at) < now : false;
    if (row.plan === 'pro' && !expired) {
      pro++;
    } else {
      free++;
    }
  }

  return { free, pro, exact: true };
}
