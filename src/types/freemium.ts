export type PlanTier = 'free' | 'pro';
export type PaymentPlanSelection = 'monthly_15' | 'quarterly_29';
export type PaymentStatus = 'pending' | 'approved' | 'rejected';

export type ApplicationStatus = 'saved' | 'applied' | 'interview' | 'offer' | 'rejected';

export interface ApplicationItem {
  id: string;
  internshipId?: string;
  slug?: string;
  title: string;
  company: string;
  url?: string;
  deadline?: string; // ISO YYYY-MM-DD
  status: ApplicationStatus;
  cvVersionNote: string;
  notes: string;
  createdAt: string;
}

export interface PaymentRequest {
  id: string;
  userId?: string;
  email: string;
  planSelected: PaymentPlanSelection;
  operationCode: string;
  status: PaymentStatus;
  createdAt: string;
}

export const FREE_CV_ANALYSES_LIMIT = 2;
export const FREE_SAVED_APPLICATIONS_LIMIT = 5;

export const APPLICATION_STATUS_META: Record<
  ApplicationStatus,
  { label: string; badgeClass: string }
> = {
  saved: { label: 'Guardada', badgeClass: 'bg-[#FAF6EE] text-[#57534E] border-[#E7DFD1]' },
  applied: { label: 'Postulé', badgeClass: 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]' },
  interview: { label: 'Entrevista', badgeClass: 'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]' },
  offer: { label: 'Oferta', badgeClass: 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]' },
  rejected: { label: 'Descartada', badgeClass: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]' },
};
