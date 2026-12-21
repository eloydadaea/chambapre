import type { InternshipType } from './internship';

export interface CvAnalysisRequest {
  cvText: string;
  jobTitle: string;
  jobCompany?: string;
  jobDescription: string;
  internshipType: InternshipType;
  isPro?: boolean;
}

export interface RewrittenBullet {
  original: string;
  improved: string;
}

export interface HarvardChecklistItem {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface CvRecommendation {
  priority: 'alta' | 'media' | 'baja';
  title: string;
  detail: string;
  before?: string;
  after?: string;
}

export interface HarvardEducationEntry {
  institution: string;
  degree: string;
  period: string;
  details: string[];
}

export interface HarvardExperienceEntry {
  organization: string;
  role: string;
  period: string;
  bullets: string[];
}

export interface HarvardResume {
  fullName: string;
  contactLine: string;
  summary?: string;
  education: HarvardEducationEntry[];
  experience: HarvardExperienceEntry[];
  projects: HarvardExperienceEntry[];
  skills: string[];
  languages: string[];
  plainText: string;
}

export interface CvAnalysisResult {
  engine: 'ai' | 'local';
  scores: {
    ats: number;
    harvard: number;
    match: number;
    overall: number;
  };
  summary: string;
  strengths: string[];
  criticalAlerts: string[];
  keywords: {
    matched: string[];
    missing: string[];
    integrationTips: string[];
  };
  harvardChecklist: HarvardChecklistItem[];
  recommendations: CvRecommendation[];
  rewrittenBullets?: RewrittenBullet[];
  coverLetter?: {
    emailLetter: string;
    linkedinShortMessage: string;
  };
  harvardResume: HarvardResume;
}
