import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Crown,
  Database,
  Download,
  Edit3,
  Eraser,
  ExternalLink,
  FilePlus2,
  Images,
  Inbox,
  Link2,
  LogOut,
  RotateCcw,
  Sparkles,
  Star,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { AdminAuthGate } from '../components/AdminAuthGate';
import { CompanyLogo } from '../components/CompanyLogo';
import { ClosingSlide, CoverSlide, InternshipSlide } from '../components/InstagramSlides';
import { InternshipCard } from '../components/InternshipCard';
import { usePlan } from '../context/PlanContext';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  approveDraftInternship,
  clearMockInternships,
  createInternship,
  createInternshipsBulk,
  deleteInternship,
  getAllInternshipsForAdmin,
  isMockInternship,
  resetLocalMockInternships,
  toggleInternshipFeatured,
  updateInternship,
} from '../services/internshipService';
import {
  CAREER_AREAS,
  CITY_REGIONS,
  LIMA_ZONES,
  type CareerArea,
  type CityRegion,
  type Internship,
  type InternshipInput,
  type InternshipType,
  type LimaZone,
  type ModalityType,
  type SectorType,
} from '../types/internship';
import { generateInstagramCaption, slugify } from '../utils/formatters';
import {
  getAnalyticsEvents,
  getUserPlanStats,
  type AnalyticsEvent,
  type UserPlanStats,
} from '../utils/tracking';

const DEFAULT_FORM: InternshipInput = {
  title: '',
  company: '',
  shortName: '',
  companyInitials: 'CP',
  companyAccent: '#047857',
  type: 'pre',
  sector: 'privado',
  modality: 'hibrido',
  area: 'Ingeniería / TI',
  cityRegion: 'Lima',
  locationDetail: 'San Isidro, Lima',
  deadline: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
  stipend: '',
  summary: '',
  responsibilities: ['Apoyar en proyectos del área y seguimiento de indicadores clave.'],
  requirements: ['Estudiante de 7mo a 9no ciclo.', 'Excel intermedio y ganas de aprender.'],
  benefits: ['Seguro FOLA', 'Línea de carrera'],
  applyUrl: '',
  applyEmail: '',
  applySubject: '',
};

const SAMPLE_BULK_JSON = JSON.stringify(
  [
    {
      title: 'Practicante Preprofesional de Producto Digital',
      company: 'Culqi',
      shortName: 'Culqi',
      companyInitials: 'CQ',
      companyAccent: '#047857',
      type: 'pre',
      sector: 'privado',
      modality: 'remoto',
      area: 'Ingeniería / TI',
      cityRegion: 'Remoto',
      locationDetail: '100% Remoto (Perú)',
      deadline: new Date(Date.now() + 6 * 86400000).toISOString().split('T')[0],
      stipend: 'Subvención competitiva + FOLA',
      summary:
        'Acompaña al squad de pagos digitales en discovery, métricas de conversión y roadmap.',
      responsibilities: [
        'Analizar funnels de activación y métricas de uso en Amplitude/SQL.',
        'Documentar historias de usuario junto a UX e Ingeniería.',
      ],
      requirements: [
        'Estudiante de 7mo a 9no ciclo de Ing. Industrial, Sistemas o Administración.',
        'Interés en fintech, producto digital y analítica.',
      ],
      benefits: ['100% remoto', 'Seguro FOLA', 'Cultura fintech'],
      applyUrl: 'https://culqi.com/',
      applyEmail: 'talento@culqi.com',
    },
    {
      title: 'Practicante Profesional de Planeamiento Tributario',
      company: 'Banco BBVA Perú',
      shortName: 'BBVA',
      companyInitials: 'BB',
      companyAccent: '#0F4C81',
      type: 'pro',
      sector: 'privado',
      modality: 'hibrido',
      area: 'Impuestos / Pricing',
      cityRegion: 'Lima',
      locationDetail: 'San Isidro, Lima',
      deadline: new Date(Date.now() + 9 * 86400000).toISOString().split('T')[0],
      stipend: 'Subvención competitiva + FOLA',
      summary:
        'Soporte al equipo tributario corporativo en análisis de IGV, Renta y cumplimiento SUNAT.',
      responsibilities: [
        'Revisar liquidaciones mensuales de impuestos y libros electrónicos.',
        'Apoyar en la atención de requerimientos de auditoría tributaria.',
      ],
      requirements: [
        'Egresado(a) reciente de Contabilidad o Derecho.',
        'Excel intermedio-avanzado y base sólida en normativa tributaria peruana.',
      ],
      benefits: ['Modalidad híbrida', 'Seguro FOLA', 'Capacitación interna'],
      applyUrl: 'https://www.bbva.pe/',
      applyEmail: '',
    },
  ],
  null,
  2
);

const EXTRACTION_PROMPT = `Eres un asistente de curación de vacantes para ChambaPre (@chambapre.pe, Perú).
Extrae la información de la(s) convocatoria(s) de prácticas que te pegaré a continuación (pueden venir de LinkedIn, Bumeran, Computrabajo o Talento Perú .gob.pe).

REGLAS ESTRICTAS:
1. Devuelve EXCLUSIVAMENTE JSON válido (sin texto adicional, sin explicaciones y sin bloques markdown). Si hay 1 oferta devuelve un objeto {...}; si hay varias devuelve un arreglo [{...}, {...}].
2. NO inventes ni asumas datos que no estén explícitos en el texto. Si un campo opcional (stipend, applyUrl, applyEmail, applySubject) no aparece, déjalo como "" (string vacío). Si no hay lista explícita de benefits/responsibilities/requirements, devuelve [].
3. Respeta exactamente los valores permitidos:
   - "type": "pre" (prácticas preprofesionales / estudiantes) o "pro" (prácticas profesionales / egresados o bachilleres)
   - "sector": "privado" o "publico"
   - "modality": "presencial", "hibrido" o "remoto"
   - "area": exactamente una de: "Ingeniería / TI", "Administración / Finanzas", "Marketing / Comercial", "Derecho", "Diseño / UX", "Impuestos / Pricing"
   - "cityRegion": exactamente una de: "Lima", "Remoto", "Provincias"
   - "deadline": fecha en formato ISO "YYYY-MM-DD" (si no aparece fecha límite exacta, usa "" para que yo la complete)
   - "companyAccent": un color hex sobrio sin morado (ej. "#047857", "#C2590A", "#0F4C81", "#B91C1C", "#0D9488", "#1C1917")

ESQUEMA EXACTO:
{
  "title": "string (título claro del puesto)",
  "company": "string (nombre oficial completo de la empresa o entidad)",
  "shortName": "string (nombre corto para la tarjeta, ej. 'BCP', 'SUNAT', 'Alicorp')",
  "companyInitials": "string (2-3 letras en mayúscula, ej. 'BCP')",
  "companyAccent": "#047857",
  "type": "pre",
  "sector": "privado",
  "modality": "hibrido",
  "area": "Ingeniería / TI",
  "cityRegion": "Lima",
  "locationDetail": "string (ej. 'San Isidro, Lima', 'Arequipa' o '100% Remoto (Perú)')",
  "deadline": "YYYY-MM-DD",
  "stipend": "string (ej. 'S/ 1,250 mensuales' o '')",
  "summary": "string (resumen claro de 1-2 oraciones basado solo en la oferta)",
  "responsibilities": ["string"],
  "requirements": ["string"],
  "benefits": ["string"],
  "applyUrl": "string (URL oficial o '')",
  "applyEmail": "string (correo oficial o '')",
  "applySubject": "string (asunto solicitado o '')"
}

A continuación te pego el texto de la(s) convocatoria(s):
`;

const ACCENT_PRESETS = ['#047857', '#C2590A', '#0F4C81', '#B91C1C', '#0D9488', '#1C1917'];

interface ParsedJsonResult {
  items: InternshipInput[];
  errors: string[];
  rawCount: number;
}

function validateAndNormalizeJson(raw: string): ParsedJsonResult {
  if (!raw.trim()) return { items: [], errors: [], rawCount: 0 };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      items: [],
      errors: ['JSON inválido. Revisa comillas, comas y corchetes.'],
      rawCount: 0,
    };
  }

  const list = Array.isArray(parsed) ? parsed : [parsed];
  const validItems: InternshipInput[] = [];
  const errors: string[] = [];

  list.forEach((entry, idx) => {
    const label = list.length > 1 ? `Item #${idx + 1}` : 'Convocatoria';
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      errors.push(`${label}: debe ser un objeto JSON.`);
      return;
    }

    const obj = entry as Record<string, unknown>;
    const title = typeof obj.title === 'string' ? obj.title.trim() : '';
    const company = typeof obj.company === 'string' ? obj.company.trim() : '';

    if (!title || !company) {
      errors.push(`${label}: faltan campos mínimos obligatorios ("title" y "company").`);
      return;
    }

    const rawType = obj.type === 'pro' ? 'pro' : 'pre';
    const rawSector = obj.sector === 'publico' ? 'publico' : 'privado';
    const rawModality: ModalityType =
      obj.modality === 'presencial' || obj.modality === 'remoto' || obj.modality === 'hibrido'
        ? obj.modality
        : 'hibrido';
    const rawArea: CareerArea = CAREER_AREAS.includes(obj.area as CareerArea)
      ? (obj.area as CareerArea)
      : 'Ingeniería / TI';
    const rawCity: CityRegion = CITY_REGIONS.includes(obj.cityRegion as CityRegion)
      ? (obj.cityRegion as CityRegion)
      : rawModality === 'remoto'
        ? 'Remoto'
        : 'Lima';

    const rawDeadline =
      typeof obj.deadline === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.deadline.trim())
        ? obj.deadline.trim()
        : DEFAULT_FORM.deadline;

    const toStringArray = (val: unknown): string[] =>
      Array.isArray(val)
        ? val.map((v) => String(v).trim()).filter(Boolean)
        : [];

    const shortName =
      typeof obj.shortName === 'string' && obj.shortName.trim() ? obj.shortName.trim() : undefined;

    const initials =
      typeof obj.companyInitials === 'string' && obj.companyInitials.trim()
        ? obj.companyInitials.trim().slice(0, 3).toUpperCase()
        : (shortName || company)
            .split(/\s+/)
            .map((w) => w[0])
            .join('')
            .slice(0, 2)
            .toUpperCase() || 'CP';

    validItems.push({
      title,
      company,
      shortName,
      companyInitials: initials,
      companyAccent:
        typeof obj.companyAccent === 'string' && /^#[0-9A-Fa-f]{6}$/.test(obj.companyAccent)
          ? obj.companyAccent
          : '#047857',
      type: rawType,
      sector: rawSector,
      modality: rawModality,
      area: rawArea,
      cityRegion: rawCity,
      locationDetail:
        typeof obj.locationDetail === 'string' && obj.locationDetail.trim()
          ? obj.locationDetail.trim()
          : rawCity === 'Remoto'
            ? '100% Remoto (Perú)'
            : 'Lima, Perú',
      deadline: rawDeadline,
      stipend: typeof obj.stipend === 'string' ? obj.stipend.trim() : '',
      summary:
        typeof obj.summary === 'string' && obj.summary.trim()
          ? obj.summary.trim()
          : `Convocatoria de prácticas en ${shortName || company}.`,
      responsibilities: toStringArray(obj.responsibilities),
      requirements: toStringArray(obj.requirements),
      benefits: toStringArray(obj.benefits),
      applyUrl: typeof obj.applyUrl === 'string' ? obj.applyUrl.trim() : '',
      applyEmail: typeof obj.applyEmail === 'string' ? obj.applyEmail.trim() : '',
      applySubject: typeof obj.applySubject === 'string' ? obj.applySubject.trim() : '',
    });
  });

  return { items: validItems, errors, rawCount: list.length };
}

function AdminDashboard({ onLogout }: { onLogout: () => Promise<void> }) {
  const {
    isPro,
    paymentRequests,
    approvePaymentRequest,
    rejectPaymentRequest,
    devProOverride,
    setDevProOverride,
  } = usePlan();
  const [activeTab, setActiveTab] = useState<
    'cms' | 'drafts' | 'instagram' | 'payments' | 'analytics'
  >('cms');
  const [inputMode, setInputMode] = useState<'form' | 'import' | 'json'>('form');
  const [allInternships, setAllInternships] = useState<Internship[]>([]);
  const [analyticsEvents, setAnalyticsEvents] = useState<AnalyticsEvent[]>([]);
  const [userPlanStats, setUserPlanStats] = useState<UserPlanStats | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Quick Post/Forms Importer state
  const [importRawText, setImportRawText] = useState('');
  const [importApplyUrl, setImportApplyUrl] = useState('');
  const [importRefUrl, setImportRefUrl] = useState('');
  const [parsingJob, setParsingJob] = useState(false);
  const [importWarning, setImportWarning] = useState<string | null>(null);

  const internships = useMemo(
    () => allInternships.filter((i) => (i.status ?? 'published') === 'published'),
    [allInternships]
  );
  const draftInternships = useMemo(
    () => allInternships.filter((i) => i.status === 'draft'),
    [allInternships]
  );
  const setInternships = setAllInternships;

  // Form state
  const [form, setForm] = useState<InternshipInput>(DEFAULT_FORM);
  const [responsibilitiesText, setResponsibilitiesText] = useState(
    DEFAULT_FORM.responsibilities.join('\n')
  );
  const [requirementsText, setRequirementsText] = useState(DEFAULT_FORM.requirements.join('\n'));
  const [benefitsText, setBenefitsText] = useState(DEFAULT_FORM.benefits.join('\n'));
  const [jsonText, setJsonText] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [importingBulk, setImportingBulk] = useState(false);
  const [confirmClearMocks, setConfirmClearMocks] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Instagram Carousel state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [coverTitle, setCoverTitle] = useState('Convocatorias Pre/Pro de la semana');
  const [coverSubtitle, setCoverSubtitle] = useState(
    'Empresas privadas líderes y sector público en Perú'
  );
  const [dmKeyword, setDmKeyword] = useState('CHAMBA');
  const [exportingKey, setExportingKey] = useState<string | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);

  const coverRef = useRef<HTMLDivElement | null>(null);
  const closingRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    getAllInternshipsForAdmin().then((data) => {
      setAllInternships(data);
      const published = data.filter((i) => (i.status ?? 'published') === 'published');
      setSelectedIds(published.slice(0, 3).map((item) => item.id));
    });
    getAnalyticsEvents().then(setAnalyticsEvents);
    getUserPlanStats().then(setUserPlanStats);
  }, []);

  const b2bMetrics = useMemo(() => {
    const applyByCompany = new Map<string, number>();
    const zeroQueries = new Map<string, number>();
    const utmSources = new Map<string, number>();
    let totalApplyClicks = 0;

    for (const evt of analyticsEvents) {
      const src = evt.utmSource || 'directo';
      utmSources.set(src, (utmSources.get(src) || 0) + 1);

      if (evt.eventType === 'apply_click') {
        totalApplyClicks++;
        const key = evt.company || 'Sin empresa';
        applyByCompany.set(key, (applyByCompany.get(key) || 0) + 1);
      } else if (evt.eventType === 'zero_result_search' && evt.searchQuery) {
        const q = evt.searchQuery.toLowerCase();
        zeroQueries.set(q, (zeroQueries.get(q) || 0) + 1);
      }
    }

    const fallbackProCount =
      paymentRequests.filter((p) => p.status === 'approved').length + (isPro ? 1 : 0);
    const fallbackFreeCount = Math.max(
      1,
      paymentRequests.filter((p) => p.status !== 'approved').length + 1
    );

    return {
      totalApplyClicks,
      topCompanies: Array.from(applyByCompany.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8),
      topZeroQueries: Array.from(zeroQueries.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8),
      utmBreakdown: Array.from(utmSources.entries()).sort((a, b) => b[1] - a[1]),
      proUsersCount: userPlanStats ? userPlanStats.pro : fallbackProCount,
      freeUsersCount: userPlanStats ? userPlanStats.free : fallbackFreeCount,
      isExactUserStats: Boolean(userPlanStats?.exact),
    };
  }, [analyticsEvents, paymentRequests, isPro, userPlanStats]);

  const mockCount = useMemo(
    () => internships.filter((item) => isMockInternship(item)).length,
    [internships]
  );

  const jsonValidation = useMemo(() => validateAndNormalizeJson(jsonText), [jsonText]);

  const previewInternship: Internship = useMemo(() => {
    const cleanLines = (raw: string) =>
      raw
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

    return {
      ...form,
      id: editingId || 'preview',
      slug: slugify(`${form.shortName || form.company || 'empresa'}-${form.title || 'practica'}`),
      title: form.title || 'Título de la convocatoria',
      company: form.company || 'Nombre de la empresa',
      shortName: form.shortName?.trim() || undefined,
      companyInitials: form.companyInitials || 'CP',
      responsibilities: cleanLines(responsibilitiesText),
      requirements: cleanLines(requirementsText),
      benefits: cleanLines(benefitsText),
      publishedAt: new Date().toISOString().split('T')[0],
    };
  }, [form, editingId, responsibilitiesText, requirementsText, benefitsText]);

  const selectedInternships = useMemo(
    () => internships.filter((item) => selectedIds.includes(item.id)),
    [internships, selectedIds]
  );

  const generatedCaption = useMemo(
    () => generateInstagramCaption(selectedInternships, dmKeyword, coverTitle),
    [selectedInternships, dmKeyword, coverTitle]
  );

  const resetForm = () => {
    setEditingId(null);
    setForm(DEFAULT_FORM);
    setResponsibilitiesText(DEFAULT_FORM.responsibilities.join('\n'));
    setRequirementsText(DEFAULT_FORM.requirements.join('\n'));
    setBenefitsText(DEFAULT_FORM.benefits.join('\n'));
  };

  const handleLoadEdit = (item: Internship) => {
    setActiveTab('cms');
    setInputMode('form');
    setEditingId(item.id);
    setForm({
      title: item.title,
      company: item.company,
      shortName: item.shortName || '',
      companyInitials: item.companyInitials,
      companyAccent: item.companyAccent,
      type: item.type,
      sector: item.sector,
      modality: item.modality,
      area: item.area,
      cityRegion: item.cityRegion,
      zone: item.zone,
      locationDetail: item.locationDetail,
      deadline: item.deadline,
      stipend: item.stipend || '',
      summary: item.summary,
      responsibilities: item.responsibilities,
      requirements: item.requirements,
      benefits: item.benefits,
      applyUrl: item.applyUrl || '',
      applyEmail: item.applyEmail || '',
      applySubject: item.applySubject || '',
      sourceReferenceUrl: item.sourceReferenceUrl || '',
    });
    setResponsibilitiesText(item.responsibilities.join('\n'));
    setRequirementsText(item.requirements.join('\n'));
    setBenefitsText(item.benefits.join('\n'));
    setStatusMsg({ type: 'ok', text: `Editando "${item.title}"` });
  };

  const handleParseJobFromPostOrUrl = async () => {
    setStatusMsg(null);
    setImportWarning(null);
    if (!importRawText.trim() && !importApplyUrl.trim()) {
      setStatusMsg({
        type: 'err',
        text: 'Pega el texto del post o ingresa la URL oficial de postulación.',
      });
      return;
    }

    setParsingJob(true);
    try {
      const res = await fetch('/api/parse-job', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawText: importRawText.trim(),
          applyUrl: importApplyUrl.trim(),
          referenceUrl: importRefUrl.trim(),
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as Partial<InternshipInput> & {
          es_valida?: boolean;
          motivo_descarte?: string;
        };
        const merged: InternshipInput = {
          ...DEFAULT_FORM,
          ...data,
          applyUrl: data.applyUrl || importApplyUrl.trim(),
          sourceReferenceUrl: data.sourceReferenceUrl || importRefUrl.trim(),
          deadline:
            data.deadline && /^\d{4}-\d{2}-\d{2}$/.test(data.deadline)
              ? data.deadline
              : DEFAULT_FORM.deadline,
        };
        setForm(merged);
        setResponsibilitiesText((merged.responsibilities || []).join('\n'));
        setRequirementsText((merged.requirements || []).join('\n'));
        setBenefitsText((merged.benefits || []).join('\n'));
        setInputMode('form');
        if (data.es_valida === false) {
          setImportWarning(
            `Advertencia de IA: ${data.motivo_descarte || 'Esta oferta podría no cumplir criterios de práctica en Perú.'} Revisa antes de publicar.`
          );
        }
        setStatusMsg({
          type: 'ok',
          text: 'Campos extraídos con Gemini y precargados en el formulario. Revisa todo antes de publicar.',
        });
        return;
      }

      // Graceful local fallback when running without GEMINI_API_KEY
      const firstLine = importRawText.split(/\r?\n/).find((l) => l.trim().length > 4)?.trim() || '';
      const emailFound = importRawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)?.[0] || '';
      const isPro = /\b(profesional|egresad[oa]|bachiller)\b/i.test(importRawText);
      const isPublic = /\b(sunat|bcrp|osinergmin|servir|ministerio|d\.?l\.?\s*1401|\.gob\.pe)\b/i.test(
        `${importRawText} ${importApplyUrl}`
      );
      const isRemote = /\b(100%\s*remoto|modalidad\s*remota|remoto)\b/i.test(importRawText);
      const isPresencial = /\b(presencial)\b/i.test(importRawText);

      const fallbackItem: InternshipInput = {
        ...DEFAULT_FORM,
        title: firstLine.slice(0, 85) || 'Practicante (completar título)',
        company: 'Completar empresa',
        companyInitials: 'CP',
        type: isPro ? 'pro' : 'pre',
        sector: isPublic ? 'publico' : 'privado',
        modality: isRemote ? 'remoto' : isPresencial ? 'presencial' : 'hibrido',
        cityRegion: isRemote ? 'Remoto' : 'Lima',
        locationDetail: isRemote ? '100% Remoto (Perú)' : 'Lima, Perú',
        summary: importRawText.trim().slice(0, 260),
        applyUrl: importApplyUrl.trim(),
        applyEmail: emailFound,
        sourceReferenceUrl: importRefUrl.trim(),
      };
      setForm(fallbackItem);
      setInputMode('form');
      setStatusMsg({
        type: 'ok',
        text: 'Precargado con extracción local rápida (configura GEMINI_API_KEY en Vercel para extracción completa con IA). Revisa y completa los campos.',
      });
    } catch {
      setStatusMsg({
        type: 'err',
        text: 'No se pudo conectar con /api/parse-job. Puedes llenar el formulario o pegar JSON.',
      });
    } finally {
      setParsingJob(false);
    }
  };

  const handleSaveForm = async (e: FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    if (!form.title.trim() || !form.company.trim()) {
      setStatusMsg({ type: 'err', text: 'Completa al menos el título y el nombre de la empresa.' });
      return;
    }

    const payload: InternshipInput = {
      ...form,
      title: form.title.trim(),
      company: form.company.trim(),
      shortName: form.shortName?.trim() || undefined,
      companyInitials:
        form.companyInitials.trim().slice(0, 3).toUpperCase() ||
        (form.shortName?.trim() || form.company.trim()).slice(0, 2).toUpperCase(),
      responsibilities: responsibilitiesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      requirements: requirementsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      benefits: benefitsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      sourceReferenceUrl: form.sourceReferenceUrl?.trim() || undefined,
    };

    try {
      if (editingId) {
        const updated = await updateInternship(editingId, payload);
        setInternships((prev) => prev.map((item) => (item.id === editingId ? updated : item)));
        setStatusMsg({ type: 'ok', text: 'Convocatoria actualizada correctamente.' });
      } else {
        const created = await createInternship(payload);
        setInternships((prev) => [created, ...prev]);
        setSelectedIds((prev) => [created.id, ...prev.slice(0, 3)]);
        setStatusMsg({ type: 'ok', text: 'Convocatoria publicada y lista para el carrusel.' });
      }
      resetForm();
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error al guardar convocatoria.',
      });
    }
  };

  const handleBulkImportJson = async () => {
    setStatusMsg(null);
    if (jsonValidation.items.length === 0) {
      setStatusMsg({
        type: 'err',
        text: jsonValidation.errors[0] || 'Pega un JSON válido antes de importar.',
      });
      return;
    }

    setImportingBulk(true);
    try {
      const createdList = await createInternshipsBulk(jsonValidation.items);
      setInternships((prev) => [...createdList, ...prev]);
      setSelectedIds((prev) => [
        ...createdList.slice(0, 4).map((i) => i.id),
        ...prev.slice(0, Math.max(0, 4 - createdList.length)),
      ]);
      setJsonText('');
      setStatusMsg({
        type: 'ok',
        text:
          createdList.length === 1
            ? `Se importó 1 convocatoria correctamente.`
            : `Se importaron ${createdList.length} convocatorias correctamente.`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error al importar convocatorias.',
      });
    } finally {
      setImportingBulk(false);
    }
  };

  const handleLoadSingleJsonToForm = () => {
    if (jsonValidation.items.length !== 1) return;
    const item = jsonValidation.items[0];
    setForm(item);
    setResponsibilitiesText(item.responsibilities.join('\n'));
    setRequirementsText(item.requirements.join('\n'));
    setBenefitsText(item.benefits.join('\n'));
    setInputMode('form');
    setStatusMsg({
      type: 'ok',
      text: 'JSON cargado en el formulario. Revisa la vista previa y haz clic en Publicar.',
    });
  };

  const handleCopyExtractionPrompt = async () => {
    try {
      await navigator.clipboard.writeText(EXTRACTION_PROMPT);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2400);
    } catch {
      setStatusMsg({ type: 'err', text: 'No se pudo copiar el prompt al portapapeles.' });
    }
  };

  const handleDelete = async (id: string) => {
    await deleteInternship(id);
    setInternships((prev) => prev.filter((item) => item.id !== id));
    setSelectedIds((prev) => prev.filter((itemId) => itemId !== id));
    if (editingId === id) resetForm();
  };

  const handleToggleFeatured = async (item: Internship) => {
    const next = !item.isFeatured;
    try {
      await toggleInternshipFeatured(item.id, next);
      setInternships((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, isFeatured: next } : row))
      );
      setStatusMsg({
        type: 'ok',
        text: next
          ? `"${item.title}" fijada arriba del feed como Destacada (B2B).`
          : `"${item.title}" removida de destacadas.`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'No se pudo actualizar destacada.',
      });
    }
  };

  const handleClearMocks = async () => {
    try {
      const remaining = await clearMockInternships();
      setInternships(remaining);
      setSelectedIds(remaining.slice(0, 3).map((item) => item.id));
      setConfirmClearMocks(false);
      setStatusMsg({
        type: 'ok',
        text: 'Se eliminaron las convocatorias de prueba iniciales. Tus vacantes reales se conservaron.',
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error al limpiar datos de prueba.',
      });
    }
  };

  const handleResetDemo = () => {
    const fresh = resetLocalMockInternships();
    setInternships(fresh);
    setSelectedIds(fresh.slice(0, 3).map((item) => item.id));
    setStatusMsg({ type: 'ok', text: 'Se restauraron las convocatorias de prueba iniciales.' });
  };

  const toggleSelectForCarousel = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const downloadSlideNode = async (node: HTMLDivElement | null, filename: string, key: string) => {
    if (!node) return;
    setExportingKey(key);
    try {
      // Lazy-load html-to-image only when exporting a slide
      const { toPng } = await import('html-to-image');
      const dataUrl = await toPng(node, {
        width: 1080,
        height: 1350,
        pixelRatio: 1,
        cacheBust: true,
      });
      const link = document.createElement('a');
      link.download = `${filename}.png`;
      link.href = dataUrl;
      link.click();
    } catch {
      setStatusMsg({
        type: 'err',
        text: 'No se pudo exportar la imagen PNG. Intenta nuevamente.',
      });
    } finally {
      setExportingKey(null);
    }
  };

  const handleDownloadAllSlides = async () => {
    await downloadSlideNode(coverRef.current, '01-chambapre-portada', 'cover');
    for (let i = 0; i < selectedInternships.length; i++) {
      const item = selectedInternships[i];
      const num = String(i + 2).padStart(2, '0');
      await downloadSlideNode(
        itemRefs.current[item.id] ?? null,
        `${num}-chambapre-${slugify(item.shortName || item.company)}`,
        item.id
      );
    }
    const lastNum = String(selectedInternships.length + 2).padStart(2, '0');
    await downloadSlideNode(closingRef.current, `${lastNum}-chambapre-cierre-cta`, 'closing');
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(generatedCaption);
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2200);
    } catch {
      // ignore
    }
  };

  return (
    <main className="max-w-6xl mx-auto px-3 sm:px-6 pt-6 sm:pt-8">
      {/* Header & Persistence Badge + Logout */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#E7DFD1]">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1917] tracking-tight">
              Panel de Gestión & Carruseles IG
            </h1>
            <span
              id="badge-persistence-status"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                isSupabaseConfigured
                  ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                  : 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]'
              }`}
            >
              <Database className="w-3 h-3 shrink-0" />
              {isSupabaseConfigured ? 'Supabase conectado' : 'Modo local (solo tu navegador)'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#57534E]">
            Administra convocatorias curadas y exporta slides 4:5 listas para @chambapre.pe.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex p-1 rounded-2xl bg-[#F3ECE0] border border-[#E7DFD1]">
            <button
              id="tab-cms"
              type="button"
              onClick={() => setActiveTab('cms')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                activeTab === 'cms'
                  ? 'bg-[#1C1917] text-white'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              Activas ({internships.length})
            </button>
            <button
              id="tab-drafts"
              type="button"
              onClick={() => setActiveTab('drafts')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                activeTab === 'drafts'
                  ? 'bg-[#C2590A] text-white'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <Inbox className="w-3.5 h-3.5" />
              Pendientes ({draftInternships.length})
            </button>
            <button
              id="tab-instagram"
              type="button"
              onClick={() => setActiveTab('instagram')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                activeTab === 'instagram'
                  ? 'bg-[#C2590A] text-white'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <Images className="w-3.5 h-3.5" />
              IG (4:5)
            </button>
            <button
              id="tab-payments"
              type="button"
              onClick={() => setActiveTab('payments')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                activeTab === 'payments'
                  ? 'bg-[#047857] text-white'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <Crown className="w-3.5 h-3.5" />
              Pagos ({paymentRequests.filter((p) => p.status === 'pending').length})
            </button>
            <button
              id="tab-analytics"
              type="button"
              onClick={() => {
                setActiveTab('analytics');
                getAnalyticsEvents().then(setAnalyticsEvents);
                getUserPlanStats().then(setUserPlanStats);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                activeTab === 'analytics'
                  ? 'bg-[#1C1917] text-white'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Métricas B2B
            </button>
          </div>

          <button
            id="btn-admin-logout"
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#E7DFD1] bg-white hover:border-[#B91C1C] hover:text-[#B91C1C] text-xs font-bold text-[#57534E] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Cerrar sesión
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`mt-4 px-4 py-3 rounded-2xl text-xs sm:text-sm font-semibold border ${
            statusMsg.type === 'ok'
              ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
              : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* TAB 1: CMS */}
      {activeTab === 'cms' && (
        <div className="mt-6 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
            {/* Form / JSON Input */}
            <div className="lg:col-span-3 surface-card rounded-3xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <h2 className="font-display font-bold text-lg text-[#1C1917]">
                  {editingId ? 'Editar convocatoria' : 'Nueva convocatoria'}
                </h2>
                <div className="inline-flex flex-wrap rounded-xl bg-[#FAF6EE] border border-[#E7DFD1] p-1 gap-0.5">
                  <button
                    type="button"
                    onClick={() => setInputMode('form')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                      inputMode === 'form' ? 'bg-white text-[#1C1917] shadow-2xs' : 'text-[#78716C]'
                    }`}
                  >
                    Formulario
                  </button>
                  <button
                    id="btn-mode-import"
                    type="button"
                    onClick={() => setInputMode('import')}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold ${
                      inputMode === 'import' ? 'bg-white text-[#1C1917] shadow-2xs' : 'text-[#78716C]'
                    }`}
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    Importar texto / URL
                  </button>
                  <button
                    id="btn-mode-json"
                    type="button"
                    onClick={() => setInputMode('json')}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold ${
                      inputMode === 'json' ? 'bg-white text-[#1C1917] shadow-2xs' : 'text-[#78716C]'
                    }`}
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    Pegar JSON
                  </button>
                </div>
              </div>

              {inputMode === 'import' ? (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-[#FFF7ED] border border-[#FED7AA] text-xs text-[#9A3412] space-y-1">
                    <p className="font-bold">
                      Importador rápido para posts de LinkedIn + Microsoft/Google Forms o portales ATS
                    </p>
                    <p>
                      Pega el texto completo del post (requisitos, carreras, ciclo) y opcionalmente
                      el enlace directo al Form o portal oficial. Gemini normalizará los campos y
                      precargará el formulario para tu revisión <strong>sin publicar automáticamente</strong>.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="import-raw-text"
                      className="block text-xs font-bold text-[#1C1917] mb-1"
                    >
                      Texto completo del post u oferta
                    </label>
                    <textarea
                      id="import-raw-text"
                      rows={7}
                      value={importRawText}
                      onChange={(e) => setImportRawText(e.target.value)}
                      placeholder="Pega aquí el post de LinkedIn (ej. BCP busca Practicante Preprofesional de Ingeniería Industrial, 7mo-9no ciclo, híbrido La Molina, Excel intermedio...) o la descripción de la oferta..."
                      className="w-full p-3 rounded-2xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#C2590A]/30"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="import-apply-url"
                        className="block text-xs font-bold text-[#1C1917] mb-1"
                      >
                        URL de postulación directa (opcional)
                      </label>
                      <input
                        id="import-apply-url"
                        type="url"
                        value={importApplyUrl}
                        onChange={(e) => setImportApplyUrl(e.target.value)}
                        placeholder="https://forms.office.com/... o portal oficial"
                        className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="import-ref-url"
                        className="block text-xs font-bold text-[#1C1917] mb-1"
                      >
                        URL del post original — referencia interna (opcional)
                      </label>
                      <input
                        id="import-ref-url"
                        type="url"
                        value={importRefUrl}
                        onChange={(e) => setImportRefUrl(e.target.value)}
                        placeholder="https://www.linkedin.com/posts/..."
                        className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      id="btn-parse-job-ai"
                      type="button"
                      disabled={parsingJob}
                      onClick={handleParseJobFromPostOrUrl}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C2590A] hover:bg-[#A34806] disabled:opacity-60 text-white text-xs sm:text-sm font-bold transition-colors"
                    >
                      <Sparkles className="w-4 h-4" />
                      {parsingJob
                        ? 'Extrayendo con Gemini...'
                        : 'Extraer con IA y precargar formulario'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setImportRawText('');
                        setImportApplyUrl('');
                        setImportRefUrl('');
                        setImportWarning(null);
                      }}
                      className="px-3.5 py-2.5 rounded-xl border border-[#E7DFD1] text-xs font-bold text-[#57534E] hover:bg-[#FAF6EE]"
                    >
                      Limpiar
                    </button>
                  </div>
                </div>
              ) : inputMode === 'json' ? (
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-[#57534E]">
                      Acepta un objeto <code className="font-mono">{'{ ... }'}</code> o un arreglo{' '}
                      <code className="font-mono">{'[{ ... }, { ... }]'}</code> para carga masiva.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        id="btn-copy-extraction-prompt"
                        type="button"
                        onClick={handleCopyExtractionPrompt}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#92400E] text-xs font-bold transition-colors"
                      >
                        {copiedPrompt ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#047857]" />
                            <span className="text-[#047857]">¡Prompt copiado!</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Copiar prompt de extracción</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setJsonText(SAMPLE_BULK_JSON)}
                        className="text-xs font-bold text-[#C2590A] hover:underline px-1"
                      >
                        Cargar ejemplo (2)
                      </button>
                    </div>
                  </div>

                  <textarea
                    id="textarea-json-import"
                    rows={13}
                    value={jsonText}
                    onChange={(e) => setJsonText(e.target.value)}
                    placeholder='Pega aquí el JSON devuelto por tu prompt: { "title": "...", "company": "..." } o [ { ... }, { ... } ]'
                    className="w-full p-3.5 rounded-2xl bg-[#FFFDF8] border border-[#D6C7B2] font-mono text-xs text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
                  />

                  {/* Live validation summary */}
                  {jsonText.trim() && (
                    <div
                      className={`rounded-2xl p-3.5 text-xs border space-y-1.5 ${
                        jsonValidation.errors.length > 0 && jsonValidation.items.length === 0
                          ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                          : jsonValidation.errors.length > 0
                            ? 'bg-[#FEF3C7] border-[#FCD34D] text-[#92400E]'
                            : 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                      }`}
                    >
                      {jsonValidation.items.length > 0 && (
                        <p className="font-bold">
                          Listas para importar: {jsonValidation.items.length}{' '}
                          {jsonValidation.items.length === 1 ? 'convocatoria' : 'convocatorias'}
                          {jsonValidation.rawCount > jsonValidation.items.length
                            ? ` (de ${jsonValidation.rawCount} detectadas)`
                            : ''}
                        </p>
                      )}
                      {jsonValidation.errors.map((err, i) => (
                        <p key={i} className="font-medium">
                          • {err}
                        </p>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      id="btn-import-json-bulk"
                      type="button"
                      disabled={jsonValidation.items.length === 0 || importingBulk}
                      onClick={handleBulkImportJson}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#C2590A] hover:bg-[#A54907] disabled:opacity-50 text-white text-xs sm:text-sm font-bold transition-colors"
                    >
                      <Upload className="w-4 h-4" />
                      {importingBulk
                        ? 'Importando...'
                        : jsonValidation.items.length > 1
                          ? `Importar convocatorias (${jsonValidation.items.length})`
                          : 'Importar convocatorias'}
                    </button>

                    {jsonValidation.items.length === 1 && (
                      <button
                        type="button"
                        onClick={handleLoadSingleJsonToForm}
                        className="px-4 py-2.5 rounded-xl bg-[#1C1917] hover:bg-[#292524] text-white text-xs font-bold transition-colors"
                      >
                        Previsualizar en formulario
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSaveForm} className="space-y-4">
                  {importWarning && (
                    <div className="p-3 rounded-2xl bg-[#FEF3C7] border border-[#FCD34D] text-xs text-[#92400E] font-medium">
                      {importWarning}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#1C1917] mb-1">
                        Título del puesto *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.title}
                        onChange={(e) => setForm({ ...form, title: e.target.value })}
                        placeholder="Ej. Practicante Pre de Finanzas"
                        className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1C1917] mb-1">
                        Empresa / Entidad (nombre completo) *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.company}
                        onChange={(e) => {
                          const val = e.target.value;
                          setForm({
                            ...form,
                            company: val,
                            companyInitials:
                              val
                                .split(' ')
                                .map((w) => w[0])
                                .join('')
                                .slice(0, 2)
                                .toUpperCase() || 'CP',
                          });
                        }}
                        placeholder="Ej. BCP — Banco de Crédito del Perú"
                        className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
                      />
                    </div>
                  </div>

                  {/* Short name for clean card display */}
                  <div>
                    <label className="block text-xs font-bold text-[#1C1917] mb-1">
                      Nombre corto en tarjeta (opcional)
                    </label>
                    <input
                      type="text"
                      value={form.shortName || ''}
                      onChange={(e) => setForm({ ...form, shortName: e.target.value })}
                      placeholder="Ej. BCP (evita truncados en la tarjeta; el nombre completo sale en el detalle)"
                      className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
                    />
                  </div>

                  {/* Tipo + Sector on comfortable 2-col grid so "Preprofesional" never clips */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="admin-select-type" className="block text-xs font-bold text-[#1C1917] mb-1">
                        Tipo
                      </label>
                      <select
                        id="admin-select-type"
                        value={form.type}
                        onChange={(e) => setForm({ ...form, type: e.target.value as InternshipType })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
                      >
                        <option value="pre">Preprofesional</option>
                        <option value="pro">Profesional</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="admin-select-sector" className="block text-xs font-bold text-[#1C1917] mb-1">
                        Sector
                      </label>
                      <select
                        id="admin-select-sector"
                        value={form.sector}
                        onChange={(e) => setForm({ ...form, sector: e.target.value as SectorType })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
                      >
                        <option value="privado">Privado</option>
                        <option value="publico">Público (Estado)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#1C1917] mb-1">
                        Modalidad
                      </label>
                      <select
                        value={form.modality}
                        onChange={(e) =>
                          setForm({ ...form, modality: e.target.value as ModalityType })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
                      >
                        <option value="hibrido">Híbrido</option>
                        <option value="presencial">Presencial</option>
                        <option value="remoto">Remoto</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1C1917] mb-1">
                        Fecha límite
                      </label>
                      <input
                        type="date"
                        value={form.deadline}
                        onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#1C1917] mb-1">
                        Carrera / Área
                      </label>
                      <select
                        value={form.area}
                        onChange={(e) => setForm({ ...form, area: e.target.value as CareerArea })}
                        className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm"
                      >
                        {CAREER_AREAS.map((area) => (
                          <option key={area} value={area}>
                            {area}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1C1917] mb-1">Región</label>
                      <select
                        value={form.cityRegion}
                        onChange={(e) =>
                          setForm({ ...form, cityRegion: e.target.value as CityRegion })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm"
                      >
                        {CITY_REGIONS.map((city) => (
                          <option key={city} value={city}>
                            {city}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1C1917] mb-1">
                        Distrito / Ciudad
                      </label>
                      <input
                        type="text"
                        value={form.locationDetail}
                        onChange={(e) => setForm({ ...form, locationDetail: e.target.value })}
                        placeholder="Ej. Miraflores, Lima"
                        className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm"
                      />
                    </div>
                  </div>

                  {form.cityRegion === 'Lima' && (
                    <div>
                      <label className="block text-xs font-bold text-[#1C1917] mb-1">
                        Zona de Lima (opcional)
                      </label>
                      <select
                        value={form.zone || ''}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            zone: (e.target.value || undefined) as LimaZone | undefined,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm"
                      >
                        <option value="">Sin especificar</option>
                        {LIMA_ZONES.map((z) => (
                          <option key={z} value={z}>
                            {z}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#1C1917] mb-1">
                        Subvención (opcional)
                      </label>
                      <input
                        type="text"
                        value={form.stipend || ''}
                        onChange={(e) => setForm({ ...form, stipend: e.target.value })}
                        placeholder="Ej. S/ 1,200 + FOLA"
                        className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1C1917] mb-1">
                        Link de postulación
                      </label>
                      <input
                        type="url"
                        value={form.applyUrl || ''}
                        onChange={(e) => setForm({ ...form, applyUrl: e.target.value })}
                        placeholder="https://..."
                        className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1C1917] mb-1">
                        Correo de postulación
                      </label>
                      <input
                        type="email"
                        value={form.applyEmail || ''}
                        onChange={(e) => setForm({ ...form, applyEmail: e.target.value })}
                        placeholder="talento@empresa.pe"
                        className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#1C1917] mb-1">
                      URL de referencia interna — post original (opcional, no visible al público)
                    </label>
                    <input
                      type="url"
                      value={form.sourceReferenceUrl || ''}
                      onChange={(e) => setForm({ ...form, sourceReferenceUrl: e.target.value })}
                      placeholder="https://www.linkedin.com/posts/... (útil si el Forms cierra rápido)"
                      className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm"
                    />
                  </div>

                  {/* Color & Initials */}
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="w-24">
                      <label className="block text-xs font-bold text-[#1C1917] mb-1">
                        Iniciales
                      </label>
                      <input
                        type="text"
                        maxLength={3}
                        value={form.companyInitials}
                        onChange={(e) =>
                          setForm({ ...form, companyInitials: e.target.value.toUpperCase() })
                        }
                        className="w-full px-3 py-1.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs font-bold uppercase"
                      />
                    </div>
                    <div>
                      <span className="block text-xs font-bold text-[#1C1917] mb-1.5">
                        Color del badge
                      </span>
                      <div className="flex items-center gap-2">
                        {ACCENT_PRESETS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => setForm({ ...form, companyAccent: hex })}
                            className={`w-7 h-7 rounded-lg border-2 transition-transform ${
                              form.companyAccent === hex
                                ? 'border-[#1C1917] scale-110'
                                : 'border-transparent'
                            }`}
                            style={{ backgroundColor: hex }}
                            aria-label={`Color ${hex}`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#1C1917] mb-1">
                      Resumen breve
                    </label>
                    <textarea
                      rows={2}
                      value={form.summary}
                      onChange={(e) => setForm({ ...form, summary: e.target.value })}
                      placeholder="Describe brevemente el rol y el equipo..."
                      className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#1C1917] mb-1">
                        Funciones (una por línea)
                      </label>
                      <textarea
                        rows={3}
                        value={responsibilitiesText}
                        onChange={(e) => setResponsibilitiesText(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1C1917] mb-1">
                        Requisitos clave (uno por línea)
                      </label>
                      <textarea
                        rows={3}
                        value={requirementsText}
                        onChange={(e) => setRequirementsText(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#1C1917] mb-1">
                      Beneficios (uno por línea)
                    </label>
                    <textarea
                      rows={2}
                      value={benefitsText}
                      onChange={(e) => setBenefitsText(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-[#C2590A] hover:bg-[#A54907] text-white text-sm font-bold transition-colors"
                    >
                      {editingId ? 'Guardar cambios' : 'Publicar convocatoria'}
                    </button>
                    {editingId && (
                      <button
                        type="button"
                        onClick={resetForm}
                        className="px-4 py-2.5 rounded-xl border border-[#E7DFD1] text-xs font-bold text-[#57534E] hover:text-[#1C1917]"
                      >
                        Cancelar edición
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>

            {/* Live Card Preview */}
            <div className="lg:col-span-2 space-y-4 lg:sticky lg:top-22">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-sm uppercase tracking-wider text-[#78716C]">
                  Vista previa de tarjeta
                </h3>
                <span className="text-xs text-[#78716C]">Así se verá en el buscador</span>
              </div>
              <InternshipCard internship={previewInternship} previewOnly />
            </div>
          </div>

          {/* Existing Internships Table */}
          <div className="surface-card rounded-3xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="font-display font-bold text-lg text-[#1C1917]">
                Convocatorias publicadas ({internships.length})
              </h2>

              <div className="flex flex-wrap items-center gap-2">
                {mockCount > 0 && (
                  <button
                    id="btn-clear-mocks"
                    type="button"
                    onClick={() => setConfirmClearMocks(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] text-xs font-bold text-[#B91C1C] transition-colors"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    Limpiar datos de prueba ({mockCount})
                  </button>
                )}

                {!isSupabaseConfigured && mockCount === 0 && (
                  <button
                    type="button"
                    onClick={handleResetDemo}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E7DFD1] text-xs font-semibold text-[#57534E] hover:text-[#1C1917]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restaurar datos de prueba
                  </button>
                )}
              </div>
            </div>

            {/* Confirmation banner before clearing mock data */}
            {confirmClearMocks && (
              <div className="mb-4 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 text-xs text-[#991B1B]">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>
                    ¿Seguro que quieres eliminar las <strong>{mockCount} vacantes de prueba</strong>{' '}
                    iniciales? Las convocatorias reales que hayas agregado se mantendrán intactas.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    id="btn-confirm-clear-mocks"
                    type="button"
                    onClick={handleClearMocks}
                    className="px-3.5 py-1.5 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-bold"
                  >
                    Sí, limpiar prueba
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearMocks(false)}
                    className="px-3 py-1.5 rounded-xl bg-white border border-[#E7DFD1] text-xs font-bold text-[#57534E]"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}

            {internships.length === 0 ? (
              <p className="text-sm text-[#78716C] py-6 text-center">
                Aún no tienes convocatorias publicadas. Crea una arriba o impórtalas con JSON.
              </p>
            ) : (
              <div className="divide-y divide-[#F3ECE0]">
                {internships.map((item) => (
                  <div
                    key={item.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CompanyLogo
                        companyName={item.company}
                        applyUrl={item.applyUrl}
                        logoUrl={item.logoUrl}
                        initials={item.companyInitials}
                        accentColor={item.companyAccent}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-[#1C1917] truncate">{item.title}</p>
                          {isMockInternship(item) && (
                            <span className="px-1.5 py-0.5 rounded bg-[#FAF6EE] border border-[#E7DFD1] text-[10px] font-bold text-[#78716C] shrink-0">
                              Demo
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#78716C] truncate">
                          {item.shortName || item.company} • {item.area} • Cierra {item.deadline}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(item)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          item.isFeatured
                            ? 'bg-[#FEF3C7] border-[#FCD34D] text-[#92400E]'
                            : 'bg-white border-[#E7DFD1] text-[#57534E] hover:border-[#FCD34D]'
                        }`}
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${item.isFeatured ? 'fill-[#D97706] text-[#D97706]' : ''}`}
                        />
                        {item.isFeatured ? 'Destacada' : 'Destacar (B2B)'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLoadEdit(item)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FAF6EE] hover:bg-[#F3ECE0] text-xs font-semibold text-[#1C1917]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] text-xs font-semibold text-[#B91C1C]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Eliminar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: INSTAGRAM CAROUSEL GENERATOR */}
      {activeTab === 'instagram' && (
        <div className="mt-6 space-y-6">
          {/* Controls Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Select Internships */}
            <div className="lg:col-span-2 surface-card rounded-3xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="font-display font-bold text-base text-[#1C1917]">
                  1. Selecciona convocatorias para el carrusel ({selectedInternships.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setSelectedIds(internships.slice(0, 4).map((i) => i.id))}
                  className="text-xs font-bold text-[#C2590A] hover:underline"
                >
                  Seleccionar top 4
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                {internships.map((item) => {
                  const checked = selectedIds.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[#FFFDF8] border-[#C2590A]'
                          : 'bg-[#FAF6EE]/50 border-[#E7DFD1] hover:border-[#D6C7B2]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelectForCarousel(item.id)}
                        className="mt-0.5 accent-[#C2590A]"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#1C1917] truncate">
                          {item.shortName || item.company}
                        </p>
                        <p className="text-[11px] text-[#57534E] truncate">{item.title}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Cover & CTA Settings */}
            <div className="surface-card rounded-3xl p-5 space-y-3">
              <h2 className="font-display font-bold text-base text-[#1C1917]">
                2. Textos de portada y DM
              </h2>
              <div>
                <label className="block text-xs font-bold text-[#57534E] mb-1">
                  Título de portada
                </label>
                <input
                  type="text"
                  value={coverTitle}
                  onChange={(e) => setCoverTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#57534E] mb-1">
                  Subtítulo de portada
                </label>
                <input
                  type="text"
                  value={coverSubtitle}
                  onChange={(e) => setCoverSubtitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#57534E] mb-1">
                  Palabra clave DM (ManyChat)
                </label>
                <input
                  type="text"
                  value={dmKeyword}
                  onChange={(e) => setDmKeyword(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm font-bold uppercase"
                />
              </div>
              <button
                id="btn-download-all-slides"
                type="button"
                disabled={selectedInternships.length === 0 || Boolean(exportingKey)}
                onClick={handleDownloadAllSlides}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#1C1917] hover:bg-[#292524] disabled:opacity-50 text-white text-xs sm:text-sm font-bold transition-colors"
              >
                <Download className="w-4 h-4" />
                Descargar todas ({selectedInternships.length + 2} PNG)
              </button>
            </div>
          </div>

          {/* 4:5 Slides Preview Grid */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-[#1C1917]">
                Vista previa de slides (4:5 — 1080 × 1350 px)
              </h2>
              <span className="text-xs font-semibold text-[#78716C]">
                Exportación PNG en alta resolución
              </span>
            </div>

            {selectedInternships.length === 0 ? (
              <div className="surface-card rounded-3xl p-8 text-center text-sm text-[#57534E]">
                Selecciona al menos una convocatoria arriba para generar las slides del carrusel.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {/* Slide 1: Cover */}
                <div className="surface-card rounded-3xl p-4 flex flex-col items-center gap-3">
                  <div className="w-full flex items-center justify-between text-xs font-bold text-[#57534E]">
                    <span>Slide 01 • Portada</span>
                    <span>1080×1350</span>
                  </div>
                  <div
                    className="relative overflow-hidden rounded-2xl border border-[#E7DFD1] shadow-xs bg-[#FAF6EE]"
                    style={{ width: 280, height: 350 }}
                  >
                    <div
                      style={{
                        transform: `scale(${280 / 1080})`,
                        transformOrigin: 'top left',
                        width: 1080,
                        height: 1350,
                      }}
                    >
                      <CoverSlide
                        ref={coverRef}
                        title={coverTitle}
                        subtitle={coverSubtitle}
                        count={selectedInternships.length}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={exportingKey === 'cover'}
                    onClick={() =>
                      downloadSlideNode(coverRef.current, '01-chambapre-portada', 'cover')
                    }
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#C2590A] hover:bg-[#A54907] text-white text-xs font-bold transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {exportingKey === 'cover' ? 'Exportando PNG...' : 'Descargar Portada PNG'}
                  </button>
                </div>

                {/* Slides per selected internship */}
                {selectedInternships.map((item, idx) => (
                  <div
                    key={item.id}
                    className="surface-card rounded-3xl p-4 flex flex-col items-center gap-3"
                  >
                    <div className="w-full flex items-center justify-between text-xs font-bold text-[#57534E]">
                      <span className="truncate pr-2">
                        Slide {String(idx + 2).padStart(2, '0')} • {item.shortName || item.company}
                      </span>
                      <span className="shrink-0">1080×1350</span>
                    </div>
                    <div
                      className="relative overflow-hidden rounded-2xl border border-[#E7DFD1] shadow-xs bg-[#FAF6EE]"
                      style={{ width: 280, height: 350 }}
                    >
                      <div
                        style={{
                          transform: `scale(${280 / 1080})`,
                          transformOrigin: 'top left',
                          width: 1080,
                          height: 1350,
                        }}
                      >
                        <InternshipSlide
                          ref={(el) => {
                            itemRefs.current[item.id] = el;
                          }}
                          internship={item}
                          index={idx}
                          total={selectedInternships.length}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={exportingKey === item.id}
                      onClick={() =>
                        downloadSlideNode(
                          itemRefs.current[item.id] ?? null,
                          `${String(idx + 2).padStart(2, '0')}-chambapre-${slugify(item.shortName || item.company)}`,
                          item.id
                        )
                      }
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#1C1917] hover:bg-[#292524] text-white text-xs font-bold transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {exportingKey === item.id ? 'Exportando PNG...' : 'Descargar Slide PNG'}
                    </button>
                  </div>
                ))}

                {/* Closing Slide */}
                <div className="surface-card rounded-3xl p-4 flex flex-col items-center gap-3">
                  <div className="w-full flex items-center justify-between text-xs font-bold text-[#57534E]">
                    <span>
                      Slide {String(selectedInternships.length + 2).padStart(2, '0')} • Cierre CTA
                    </span>
                    <span>1080×1350</span>
                  </div>
                  <div
                    className="relative overflow-hidden rounded-2xl border border-[#E7DFD1] shadow-xs bg-[#1C1917]"
                    style={{ width: 280, height: 350 }}
                  >
                    <div
                      style={{
                        transform: `scale(${280 / 1080})`,
                        transformOrigin: 'top left',
                        width: 1080,
                        height: 1350,
                      }}
                    >
                      <ClosingSlide ref={closingRef} keyword={dmKeyword} />
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={exportingKey === 'closing'}
                    onClick={() =>
                      downloadSlideNode(
                        closingRef.current,
                        `${String(selectedInternships.length + 2).padStart(2, '0')}-chambapre-cierre-cta`,
                        'closing'
                      )
                    }
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-xs font-bold transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {exportingKey === 'closing' ? 'Exportando PNG...' : 'Descargar Cierre PNG'}
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Auto-generated Caption */}
          <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#C2590A]" />
                <h2 className="font-display font-bold text-base sm:text-lg text-[#1C1917]">
                  Caption listo para Instagram (con CTA ManyChat / DM)
                </h2>
              </div>
              <button
                id="btn-copy-caption"
                type="button"
                onClick={handleCopyCaption}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C1917] hover:bg-[#292524] text-white text-xs font-bold transition-colors"
              >
                {copiedCaption ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#34D399]" />
                    <span>¡Caption copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar caption</span>
                  </>
                )}
              </button>
            </div>
            <textarea
              readOnly
              rows={11}
              value={generatedCaption}
              className="w-full p-4 rounded-2xl bg-[#FFFDF8] border border-[#E7DFD1] text-xs sm:text-sm text-[#1C1917] leading-relaxed focus:outline-none"
            />
          </section>
        </div>
      )}

      {/* TAB 3: PAGOS & PRO */}
      {activeTab === 'payments' && (
        <div className="mt-6 space-y-6">
          {/* Dev Pro Simulator Switch */}
          <div className="surface-card rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FFFDF8]">
            <div>
              <h2 className="font-display font-bold text-base text-[#1C1917] flex items-center gap-2">
                <Crown className="w-4 h-4 text-[#C2590A]" />
                Simulador de Modo Pro (Dev / QA)
              </h2>
              <p className="text-xs sm:text-sm text-[#57534E] mt-0.5">
                Activa o desactiva el Pase Postulante en este navegador para probar todas las
                funciones Pro (CV .docx, Entrevistas IA, Mi Chamba Kanban, LinkedIn y Alertas).
              </p>
            </div>
            <label className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-[#FAF6EE] border border-[#D6C7B2] cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={devProOverride}
                onChange={(e) => setDevProOverride(e.target.checked)}
                className="w-4 h-4 accent-[#047857]"
              />
              <span className="text-xs font-bold text-[#1C1917]">
                {devProOverride ? 'Modo Pro ACTIVO' : 'Simular modo Pro (dev)'}
              </span>
            </label>
          </div>

          {/* Yape / Plin Payment Requests List */}
          <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-bold text-lg text-[#1C1917]">
                Solicitudes Yape / Plin ({paymentRequests.length})
              </h2>
              <span className="text-xs text-[#78716C]">
                Al aprobar se activa <code className="font-mono">plan = &apos;pro&apos;</code>
              </span>
            </div>

            {paymentRequests.length === 0 ? (
              <p className="text-sm text-[#78716C] py-8 text-center">
                Aún no hay solicitudes de pago registradas desde <code className="font-mono">/planes</code>.
              </p>
            ) : (
              <div className="divide-y divide-[#F3ECE0]">
                {paymentRequests.map((req) => (
                  <div
                    key={req.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#1C1917]">{req.email}</span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                            req.status === 'approved'
                              ? 'bg-[#D1FAE5] text-[#065F46]'
                              : req.status === 'rejected'
                                ? 'bg-[#FEF2F2] text-[#B91C1C]'
                                : 'bg-[#FEF3C7] text-[#92400E]'
                          }`}
                        >
                          {req.status === 'approved'
                            ? 'Aprobado'
                            : req.status === 'rejected'
                              ? 'Rechazado'
                              : 'Pendiente'}
                        </span>
                      </div>
                      <p className="text-xs text-[#57534E]">
                        Plan:{' '}
                        <strong>
                          {req.planSelected === 'quarterly_29'
                            ? 'Trimestral (S/ 29)'
                            : 'Mensual (S/ 15)'}
                        </strong>{' '}
                        • Código operación:{' '}
                        <strong className="font-mono text-[#1C1917]">{req.operationCode}</strong> •{' '}
                        {new Date(req.createdAt).toLocaleDateString('es-PE')}
                      </p>
                    </div>

                    {req.status === 'pending' && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await approvePaymentRequest(req.id);
                              setStatusMsg({
                                type: 'ok',
                                text: `Pago ${req.operationCode} aprobado y Pase Postulante activado en Supabase para ${req.email}.`,
                              });
                            } catch (err) {
                              setStatusMsg({
                                type: 'err',
                                text:
                                  err instanceof Error
                                    ? err.message
                                    : 'No se pudo activar el Pase Postulante en Supabase.',
                              });
                            }
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-xs font-bold transition-colors"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Aprobar Pro
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await rejectPaymentRequest(req.id);
                              setStatusMsg({
                                type: 'ok',
                                text: `Solicitud ${req.operationCode} marcada como rechazada.`,
                              });
                            } catch (err) {
                              setStatusMsg({
                                type: 'err',
                                text:
                                  err instanceof Error
                                    ? err.message
                                    : 'No se pudo rechazar la solicitud en Supabase.',
                              });
                            }
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA] text-xs font-bold transition-colors"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Rechazar
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: PENDIENTES (/publicar y pipeline de ingesta) */}
      {activeTab === 'drafts' && (
        <div className="mt-6 surface-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-bold text-lg text-[#1C1917]">
              Pendientes de aprobación ({draftInternships.length})
            </h2>
            <span className="text-xs text-[#78716C]">
              Enviados desde <code className="font-mono">/publicar</code> o el pipeline automático (<code className="font-mono">status = draft</code>)
            </span>
          </div>

          {draftInternships.length === 0 ? (
            <p className="text-sm text-[#78716C] py-8 text-center">
              No hay convocatorias pendientes de revisión en este momento.
            </p>
          ) : (
            <div className="divide-y divide-[#F3ECE0]">
              {draftInternships.map((draft) => (
                <div
                  key={draft.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#1C1917]">{draft.title}</span>
                      <span className="px-2 py-0.5 rounded-md bg-[#FAF6EE] border border-[#E7DFD1] text-[10px] font-bold uppercase text-[#57534E]">
                        {draft.type === 'pre' ? 'Pre' : 'Pro'}
                      </span>
                      {draft.wantsFeatured && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FEF3C7] border border-[#FCD34D] text-[10px] font-extrabold text-[#92400E]">
                          <Star className="w-3 h-3 fill-[#D97706] text-[#D97706]" />
                          Interesado en Destacar B2B
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#57534E]">
                      <strong>{draft.company}</strong> • {draft.area} • {draft.locationDetail} •
                      Cierra {draft.deadline}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-0.5">
                      {draft.applyUrl && (
                        <a
                          href={draft.applyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C2590A] hover:underline"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Enlace de postulación
                        </a>
                      )}
                      {draft.sourceReferenceUrl && (
                        <a
                          href={draft.sourceReferenceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#57534E] hover:text-[#1C1917] hover:underline"
                        >
                          <Link2 className="w-3 h-3" />
                          Ver post original (referencia)
                        </a>
                      )}
                      {draft.applyEmail && (
                        <span className="text-[11px] text-[#78716C] font-mono">
                          {draft.applyEmail}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleLoadEdit(draft)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#FAF6EE] hover:bg-[#F3ECE0] text-[#1C1917] border border-[#D6C7B2] text-xs font-bold transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await approveDraftInternship(draft.id);
                        setAllInternships((prev) =>
                          prev.map((i) => (i.id === draft.id ? { ...i, status: 'published' } : i))
                        );
                        setStatusMsg({
                          type: 'ok',
                          text: `"${draft.title}" aprobada y publicada en el buscador.`,
                        });
                      }}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-xs font-bold transition-colors"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Aprobar y publicar
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await handleDelete(draft.id);
                        setStatusMsg({
                          type: 'ok',
                          text: `Borrador "${draft.title}" descartado.`,
                        });
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA] text-xs font-bold transition-colors"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Descartar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: MÉTRICAS B2B */}
      {activeTab === 'analytics' && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="surface-card rounded-2xl p-5 bg-[#FFFDF8]">
              <p className="text-xs font-bold uppercase text-[#78716C]">
                Clics en &ldquo;Postular&rdquo;
              </p>
              <p className="font-display font-extrabold text-3xl text-[#1C1917] mt-1">
                {b2bMetrics.totalApplyClicks}
              </p>
              <p className="text-xs text-[#047857] mt-1">Intención real de postulación</p>
            </div>
            <div className="surface-card rounded-2xl p-5 bg-[#FFFDF8]">
              <p className="text-xs font-bold uppercase text-[#78716C]">
                Búsquedas sin resultados
              </p>
              <p className="font-display font-extrabold text-3xl text-[#C2590A] mt-1">
                {b2bMetrics.topZeroQueries.length}
              </p>
              <p className="text-xs text-[#57534E] mt-1">Demanda insatisfecha para curar</p>
            </div>
            <div className="surface-card rounded-2xl p-5 bg-[#FFFDF8]">
              <p className="text-xs font-bold uppercase text-[#78716C]">Usuarios Free vs. Pro</p>
              <p className="font-display font-extrabold text-3xl text-[#1C1917] mt-1">
                {b2bMetrics.freeUsersCount}{' '}
                <span className="text-base text-[#78716C] font-semibold">/</span>{' '}
                <span className="text-[#047857]">{b2bMetrics.proUsersCount} Pro</span>
              </p>
              <p className="text-xs text-[#57534E] mt-1">
                {b2bMetrics.isExactUserStats
                  ? 'Conteo exacto (tabla user_plans)'
                  : 'Estimado local (sin Supabase)'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="surface-card rounded-3xl p-5 space-y-3">
              <h3 className="font-display font-bold text-base text-[#1C1917]">
                Top clics a Postular por empresa
              </h3>
              {b2bMetrics.topCompanies.length === 0 ? (
                <p className="text-xs text-[#78716C]">
                  Aún no hay clics registrados en &ldquo;Postular ahora&rdquo;.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {b2bMetrics.topCompanies.map(([comp, count]) => (
                    <li
                      key={comp}
                      className="flex items-center justify-between bg-[#FAF6EE] rounded-xl px-3 py-2"
                    >
                      <span className="font-semibold text-[#1C1917] truncate">{comp}</span>
                      <span className="font-extrabold text-[#C2590A]">{count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="surface-card rounded-3xl p-5 space-y-3">
              <h3 className="font-display font-bold text-base text-[#1C1917]">
                Top búsquedas sin resultados
              </h3>
              {b2bMetrics.topZeroQueries.length === 0 ? (
                <p className="text-xs text-[#78716C]">
                  Sin búsquedas vacías registradas todavía.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {b2bMetrics.topZeroQueries.map(([q, count]) => (
                    <li
                      key={q}
                      className="flex items-center justify-between bg-[#FEF2F2] rounded-xl px-3 py-2"
                    >
                      <span className="font-semibold text-[#991B1B] truncate">&ldquo;{q}&rdquo;</span>
                      <span className="font-extrabold text-[#B91C1C]">{count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="surface-card rounded-3xl p-5 space-y-3">
              <h3 className="font-display font-bold text-base text-[#1C1917]">
                Origen de tráfico (UTM source)
              </h3>
              {b2bMetrics.utmBreakdown.length === 0 ? (
                <p className="text-xs text-[#78716C]">Sin eventos registrados aún.</p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {b2bMetrics.utmBreakdown.map(([src, count]) => (
                    <li
                      key={src}
                      className="flex items-center justify-between bg-[#ECFDF5] rounded-xl px-3 py-2"
                    >
                      <span className="font-semibold text-[#065F46] truncate">{src}</span>
                      <span className="font-extrabold text-[#047857]">{count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export function AdminPage() {
  return (
    <AdminAuthGate>{({ onLogout }) => <AdminDashboard onLogout={onLogout} />}</AdminAuthGate>
  );
}

export default AdminPage;
