import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  deleteApplication,
  getApplications,
  saveInternshipToTracker,
} from '../services/applicationsService';
import {
  FREE_CV_ANALYSES_LIMIT,
  FREE_SAVED_APPLICATIONS_LIMIT,
  type ApplicationItem,
  type PaymentPlanSelection,
  type PaymentRequest,
  type PlanTier,
} from '../types/freemium';
import type { Internship } from '../types/internship';
import { useAuth } from './AuthContext';

const LOCAL_PLAN_KEY = 'chambapre_user_plan_v1';
const LOCAL_DEV_PRO_KEY = 'chambapre_dev_pro_override';
const LOCAL_PAYMENTS_KEY = 'chambapre_payment_requests_v1';

interface LocalPlanState {
  plan: PlanTier;
  proExpiresAt: string | null;
  cvAnalysesUsedMonth: number;
  lastResetMonth: string;
  referralCode: string;
  referralsCount: number;
}

function generateReferralCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 5; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `CP-${suffix}`;
}

function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function readLocalPlan(): LocalPlanState {
  const monthKey = getCurrentMonthKey();
  try {
    const raw = localStorage.getItem(LOCAL_PLAN_KEY);
    if (!raw) {
      const initial: LocalPlanState = {
        plan: 'free',
        proExpiresAt: null,
        cvAnalysesUsedMonth: 0,
        lastResetMonth: monthKey,
        referralCode: generateReferralCode(),
        referralsCount: 0,
      };
      localStorage.setItem(LOCAL_PLAN_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<LocalPlanState>;
    const isExpired = parsed.proExpiresAt ? new Date(parsed.proExpiresAt) < new Date() : false;
    const resetUsage = parsed.lastResetMonth !== monthKey;
    return {
      plan: isExpired ? 'free' : parsed.plan === 'pro' ? 'pro' : 'free',
      proExpiresAt: isExpired ? null : parsed.proExpiresAt ?? null,
      cvAnalysesUsedMonth: resetUsage ? 0 : Number(parsed.cvAnalysesUsedMonth || 0),
      lastResetMonth: monthKey,
      referralCode: parsed.referralCode || generateReferralCode(),
      referralsCount: Number(parsed.referralsCount || 0),
    };
  } catch {
    return {
      plan: 'free',
      proExpiresAt: null,
      cvAnalysesUsedMonth: 0,
      lastResetMonth: monthKey,
      referralCode: generateReferralCode(),
      referralsCount: 0,
    };
  }
}

function writeLocalPlan(state: LocalPlanState): void {
  try {
    localStorage.setItem(LOCAL_PLAN_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

function readLocalPayments(): PaymentRequest[] {
  try {
    const raw = localStorage.getItem(LOCAL_PAYMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PaymentRequest[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalPayments(items: PaymentRequest[]): void {
  try {
    localStorage.setItem(LOCAL_PAYMENTS_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

interface PlanContextValue {
  plan: PlanTier;
  isPro: boolean;
  proExpiresAt: string | null;
  cvAnalysesUsed: number;
  cvAnalysesLimit: number;
  cvAnalysesRemaining: number;
  canRunCvAnalysis: boolean;
  consumeCvAnalysis: () => Promise<void>;

  referralCode: string;
  referralsCount: number;
  registerSimulatedReferral: () => void;

  applications: ApplicationItem[];
  savedAppsLimit: number;
  refreshApplications: () => Promise<void>;
  isInternshipSaved: (internshipId: string, slug?: string) => boolean;
  toggleSaveInternship: (
    internship: Internship
  ) => Promise<{ saved: boolean; limitReached?: boolean }>;

  devProOverride: boolean;
  setDevProOverride: (enabled: boolean) => void;

  paymentRequests: PaymentRequest[];
  refreshPayments: () => Promise<void>;
  submitPaymentRequest: (input: {
    email: string;
    planSelected: PaymentPlanSelection;
    operationCode: string;
  }) => Promise<PaymentRequest>;
  approvePaymentRequest: (id: string) => Promise<void>;
  rejectPaymentRequest: (id: string) => Promise<void>;
}

const PlanContext = createContext<PlanContextValue | null>(null);

export function PlanProvider({ children }: { children: ReactNode }) {
  const { user: authUser } = useAuth();
  const [planState, setPlanState] = useState<LocalPlanState>(() => readLocalPlan());
  const [devProOverride, setDevProOverrideState] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LOCAL_DEV_PRO_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [paymentRequests, setPaymentRequests] = useState<PaymentRequest[]>(() =>
    readLocalPayments()
  );

  const refreshApplications = useCallback(async () => {
    const list = await getApplications();
    setApplications(list);
  }, []);

  const refreshPayments = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('payment_requests')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) {
        setPaymentRequests(
          data.map((row) => ({
            id: row.id,
            userId: row.user_id ?? undefined,
            email: row.email,
            planSelected: row.plan_selected as PaymentPlanSelection,
            operationCode: row.operation_code,
            status: row.status,
            createdAt: row.created_at,
          }))
        );
        return;
      }
    }
    setPaymentRequests(readLocalPayments());
  }, []);

  useEffect(() => {
    refreshApplications();
    refreshPayments();

    // Sync user_plans from Supabase for the authenticated user
    if (isSupabaseConfigured && supabase && authUser?.id) {
      supabase
        .from('user_plans')
        .select('*')
        .eq('user_id', authUser.id)
        .maybeSingle()
        .then(({ data: planRow }) => {
          if (!planRow) return;
          const monthKey = getCurrentMonthKey();
          const expired = planRow.pro_expires_at
            ? new Date(planRow.pro_expires_at) < new Date()
            : false;
          setPlanState((prev) => ({
            ...prev,
            plan: expired ? 'free' : planRow.plan === 'pro' ? 'pro' : 'free',
            proExpiresAt: expired ? null : planRow.pro_expires_at,
            cvAnalysesUsedMonth:
              planRow.last_reset_month === monthKey ? Number(planRow.cv_analyses_used_month || 0) : 0,
            lastResetMonth: monthKey,
            referralCode: planRow.referral_code || prev.referralCode,
            referralsCount: Number(planRow.referrals_count ?? prev.referralsCount),
          }));
        });
    } else if (!authUser) {
      setPlanState(readLocalPlan());
    }
  }, [authUser, refreshApplications, refreshPayments]);

  const effectivePlan: PlanTier = devProOverride ? 'pro' : planState.plan;
  const isPro = effectivePlan === 'pro';

  const registerSimulatedReferral = useCallback(() => {
    setPlanState((prev) => {
      const nextCount = Math.min(3, prev.referralsCount + 1);
      const unlocked = nextCount >= 3;
      const sevenDaysFromNow = new Date(Date.now() + 7 * 86400000).toISOString();
      const nextState: LocalPlanState = {
        ...prev,
        referralsCount: nextCount,
        plan: unlocked ? 'pro' : prev.plan,
        proExpiresAt: unlocked ? sevenDaysFromNow : prev.proExpiresAt,
      };
      writeLocalPlan(nextState);
      return nextState;
    });
  }, []);

  const setDevProOverride = useCallback((enabled: boolean) => {
    setDevProOverrideState(enabled);
    try {
      localStorage.setItem(LOCAL_DEV_PRO_KEY, enabled ? 'true' : 'false');
    } catch {
      // ignore
    }
  }, []);

  const consumeCvAnalysis = useCallback(async () => {
    const monthKey = getCurrentMonthKey();
    const nextUsed =
      planState.lastResetMonth === monthKey ? planState.cvAnalysesUsedMonth + 1 : 1;
    const nextState: LocalPlanState = {
      ...planState,
      cvAnalysesUsedMonth: nextUsed,
      lastResetMonth: monthKey,
    };
    setPlanState(nextState);
    writeLocalPlan(nextState);

    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
      if (data.user?.id) {
        await supabase.from('user_plans').upsert({
          user_id: data.user.id,
          plan: nextState.plan,
          pro_expires_at: nextState.proExpiresAt,
          cv_analyses_used_month: nextUsed,
          last_reset_month: monthKey,
        });
      }
    }
  }, [planState]);

  const isInternshipSaved = useCallback(
    (internshipId: string, slug?: string) =>
      applications.some(
        (app) => app.internshipId === internshipId || (slug && app.slug === slug)
      ),
    [applications]
  );

  const toggleSaveInternship = useCallback(
    async (internship: Internship): Promise<{ saved: boolean; limitReached?: boolean }> => {
      const existing = applications.find(
        (app) => app.internshipId === internship.id || app.slug === internship.slug
      );

      if (existing) {
        await deleteApplication(existing.id);
        setApplications((prev) => prev.filter((item) => item.id !== existing.id));
        return { saved: false };
      }

      if (!isPro && applications.length >= FREE_SAVED_APPLICATIONS_LIMIT) {
        return { saved: false, limitReached: true };
      }

      const created = await saveInternshipToTracker(internship);
      setApplications((prev) => [created, ...prev]);
      return { saved: true };
    },
    [applications, isPro]
  );

  const submitPaymentRequest = useCallback(
    async (input: {
      email: string;
      planSelected: PaymentPlanSelection;
      operationCode: string;
    }): Promise<PaymentRequest> => {
      const reqItem: PaymentRequest = {
        id: `pay-${Date.now()}`,
        email: input.email.trim(),
        planSelected: input.planSelected,
        operationCode: input.operationCode.trim(),
        status: 'pending',
        createdAt: new Date().toISOString(),
      };

      if (isSupabaseConfigured && supabase) {
        const { data: userData } = await supabase.auth
          .getUser()
          .catch(() => ({ data: { user: null } }));
        const { data, error } = await supabase
          .from('payment_requests')
          .insert({
            user_id: userData.user?.id ?? null,
            email: reqItem.email,
            plan_selected: reqItem.planSelected,
            operation_code: reqItem.operationCode,
            status: 'pending',
          })
          .select('*')
          .single();

        if (!error && data) {
          const created: PaymentRequest = {
            ...reqItem,
            id: data.id,
            userId: data.user_id ?? undefined,
            createdAt: data.created_at,
          };
          setPaymentRequests((prev) => [created, ...prev]);
          return created;
        }
      }

      const next = [reqItem, ...readLocalPayments()];
      writeLocalPayments(next);
      setPaymentRequests(next);
      return reqItem;
    },
    []
  );

  const approvePaymentRequest = useCallback(
    async (id: string) => {
      const target = paymentRequests.find((p) => p.id === id);
      const days = target?.planSelected === 'quarterly_29' ? 90 : 30;
      const expiresAt = new Date(Date.now() + days * 86400000).toISOString();

      if (isSupabaseConfigured && supabase) {
        await supabase.from('payment_requests').update({ status: 'approved' }).eq('id', id);
        if (target?.userId) {
          await supabase.from('user_plans').upsert({
            user_id: target.userId,
            plan: 'pro',
            pro_expires_at: expiresAt,
            last_reset_month: getCurrentMonthKey(),
          });
        }
      }

      const nextPayments = paymentRequests.map((item) =>
        item.id === id ? { ...item, status: 'approved' as const } : item
      );
      setPaymentRequests(nextPayments);
      writeLocalPayments(nextPayments);

      // In local fallback mode, approving activates Pro immediately in this browser
      if (!isSupabaseConfigured) {
        const nextPlan: LocalPlanState = {
          ...planState,
          plan: 'pro',
          proExpiresAt: expiresAt,
        };
        setPlanState(nextPlan);
        writeLocalPlan(nextPlan);
      }
    },
    [paymentRequests, planState]
  );

  const rejectPaymentRequest = useCallback(
    async (id: string) => {
      if (isSupabaseConfigured && supabase) {
        await supabase.from('payment_requests').update({ status: 'rejected' }).eq('id', id);
      }
      const nextPayments = paymentRequests.map((item) =>
        item.id === id ? { ...item, status: 'rejected' as const } : item
      );
      setPaymentRequests(nextPayments);
      writeLocalPayments(nextPayments);
    },
    [paymentRequests]
  );

  const value = useMemo<PlanContextValue>(() => {
    const cvAnalysesLimit = isPro ? Infinity : FREE_CV_ANALYSES_LIMIT;
    const cvAnalysesRemaining = isPro
      ? Infinity
      : Math.max(0, FREE_CV_ANALYSES_LIMIT - planState.cvAnalysesUsedMonth);

    return {
      plan: effectivePlan,
      isPro,
      proExpiresAt: planState.proExpiresAt,
      cvAnalysesUsed: planState.cvAnalysesUsedMonth,
      cvAnalysesLimit,
      cvAnalysesRemaining,
      canRunCvAnalysis: isPro || cvAnalysesRemaining > 0,
      consumeCvAnalysis,
      referralCode: planState.referralCode,
      referralsCount: planState.referralsCount,
      registerSimulatedReferral,
      applications,
      savedAppsLimit: isPro ? Infinity : FREE_SAVED_APPLICATIONS_LIMIT,
      refreshApplications,
      isInternshipSaved,
      toggleSaveInternship,
      devProOverride,
      setDevProOverride,
      paymentRequests,
      refreshPayments,
      submitPaymentRequest,
      approvePaymentRequest,
      rejectPaymentRequest,
    };
  }, [
    effectivePlan,
    isPro,
    planState,
    consumeCvAnalysis,
    registerSimulatedReferral,
    applications,
    refreshApplications,
    isInternshipSaved,
    toggleSaveInternship,
    devProOverride,
    setDevProOverride,
    paymentRequests,
    refreshPayments,
    submitPaymentRequest,
    approvePaymentRequest,
    rejectPaymentRequest,
  ]);

  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>;
}

export function usePlan(): PlanContextValue {
  const ctx = useContext(PlanContext);
  if (!ctx) {
    throw new Error('usePlan must be used inside PlanProvider');
  }
  return ctx;
}
