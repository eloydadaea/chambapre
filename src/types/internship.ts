export type InternshipType = 'pre' | 'pro';
export type SectorType = 'privado' | 'publico';
export type ModalityType = 'presencial' | 'hibrido' | 'remoto';
export type InternshipStatus = 'published' | 'draft' | 'archived';

export type CareerArea =
  | 'Ingeniería / TI'
  | 'Administración / Finanzas'
  | 'Marketing / Comercial'
  | 'Derecho'
  | 'Diseño / UX'
  | 'Impuestos / Pricing';

export type CityRegion = 'Lima' | 'Remoto' | 'Provincias';

export type LimaZone =
  | 'Lima Moderna'
  | 'Lima Centro'
  | 'Lima Norte'
  | 'Lima Este'
  | 'Lima Sur'
  | 'Callao';

export interface Internship {
  id: string;
  slug: string;
  title: string;
  company: string;
  shortName?: string;
  companyInitials: string;
  companyAccent: string; // hex color for clean brand avatar (no purple)
  logoUrl?: string;
  type: InternshipType;
  sector: SectorType;
  modality: ModalityType;
  area: CareerArea;
  cityRegion: CityRegion;
  zone?: LimaZone;
  locationDetail: string; // e.g. "San Isidro, Lima" or "Arequipa" or "100% Remoto (Perú)"
  deadline: string; // ISO YYYY-MM-DD
  stipend?: string; // e.g. "S/ 1,130 mensuales" or "Subvención competitiva + FOLA"
  summary: string;
  responsibilities: string[];
  requirements: string[];
  benefits: string[];
  applyUrl?: string;
  applyEmail?: string;
  applySubject?: string;
  featured?: boolean;
  isFeatured?: boolean;
  featuredUntil?: string;
  status?: InternshipStatus;
  wantsFeatured?: boolean;
  sourceReferenceUrl?: string;
  dedupHash?: string;
  publishedAt: string; // ISO YYYY-MM-DD
}

export type InternshipInput = Omit<Internship, 'id' | 'slug' | 'publishedAt'> & {
  slug?: string;
};

export interface InternshipFilters {
  query: string;
  type: 'all' | InternshipType;
  sector: 'all' | SectorType;
  modality: 'all' | ModalityType;
  area: 'all' | CareerArea;
  cityRegion: 'all' | CityRegion;
  zone: 'all' | LimaZone;
}

export interface AlertSubscriber {
  id?: string;
  fullName: string;
  contactChannel: 'email' | 'whatsapp';
  contactValue: string;
  career: CareerArea | string;
  cycle: string;
  internshipType: 'pre' | 'pro' | 'ambas';
  createdAt?: string;
}

export const CAREER_AREAS: CareerArea[] = [
  'Ingeniería / TI',
  'Administración / Finanzas',
  'Marketing / Comercial',
  'Derecho',
  'Diseño / UX',
  'Impuestos / Pricing',
];

export const CITY_REGIONS: CityRegion[] = ['Lima', 'Remoto', 'Provincias'];

export const LIMA_ZONES: LimaZone[] = [
  'Lima Moderna',
  'Lima Centro',
  'Lima Norte',
  'Lima Este',
  'Lima Sur',
  'Callao',
];

export const ACADEMIC_CYCLES: string[] = [
  '6to ciclo',
  '7mo ciclo',
  '8vo ciclo',
  '9no ciclo',
  '10mo ciclo',
  'Egresado(a) reciente',
  'Bachiller',
];
