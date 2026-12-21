import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { toPng } from 'html-to-image';
import {
  Check,
  Code2,
  Copy,
  Download,
  Edit3,
  FilePlus2,
  Images,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { InternshipCard } from '../components/InternshipCard';
import { ClosingSlide, CoverSlide, InternshipSlide } from '../components/InstagramSlides';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  createInternship,
  deleteInternship,
  getInternships,
  resetLocalMockInternships,
  updateInternship,
} from '../services/internshipService';
import {
  CAREER_AREAS,
  CITY_REGIONS,
  type CareerArea,
  type CityRegion,
  type Internship,
  type InternshipInput,
  type InternshipType,
  type ModalityType,
  type SectorType,
} from '../types/internship';
import { generateInstagramCaption, slugify } from '../utils/formatters';

const DEFAULT_FORM: InternshipInput = {
  title: '',
  company: '',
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

const SAMPLE_JSON = JSON.stringify(
  {
    title: 'Practicante Preprofesional de Producto Digital',
    company: 'Culqi',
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
    summary: 'Acompaña al squad de pagos digitales en discovery, métricas de conversión y roadmap.',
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
  null,
  2
);

const ACCENT_PRESETS = ['#047857', '#C2590A', '#0F4C81', '#B91C1C', '#0D9488', '#1C1917'];

export function AdminPage() {
  const [activeTab, setActiveTab] = useState<'cms' | 'instagram'>('cms');
  const [inputMode, setInputMode] = useState<'form' | 'json'>('form');
  const [internships, setInternships] = useState<Internship[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form state
  const [form, setForm] = useState<InternshipInput>(DEFAULT_FORM);
  const [responsibilitiesText, setResponsibilitiesText] = useState(
    DEFAULT_FORM.responsibilities.join('\n')
  );
  const [requirementsText, setRequirementsText] = useState(DEFAULT_FORM.requirements.join('\n'));
  const [benefitsText, setBenefitsText] = useState(DEFAULT_FORM.benefits.join('\n'));
  const [jsonText, setJsonText] = useState('');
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
    document.title = 'Panel Admin & Generador IG | ChambaPre';
    getInternships().then((data) => {
      setInternships(data);
      setSelectedIds(data.slice(0, 3).map((item) => item.id));
    });
  }, []);

  const previewInternship: Internship = useMemo(() => {
    const cleanLines = (raw: string) =>
      raw
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

    return {
      ...form,
      id: editingId || 'preview',
      slug: slugify(`${form.company || 'empresa'}-${form.title || 'practica'}`),
      title: form.title || 'Título de la convocatoria',
      company: form.company || 'Nombre de la empresa',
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
      companyInitials: item.companyInitials,
      companyAccent: item.companyAccent,
      type: item.type,
      sector: item.sector,
      modality: item.modality,
      area: item.area,
      cityRegion: item.cityRegion,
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
    });
    setResponsibilitiesText(item.responsibilities.join('\n'));
    setRequirementsText(item.requirements.join('\n'));
    setBenefitsText(item.benefits.join('\n'));
    setStatusMsg({ type: 'ok', text: `Editando "${item.title}"` });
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
      companyInitials:
        form.companyInitials.trim().slice(0, 3).toUpperCase() ||
        form.company.trim().slice(0, 2).toUpperCase(),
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

  const handleParseJsonToForm = () => {
    setStatusMsg(null);
    try {
      const parsed = JSON.parse(jsonText) as Partial<InternshipInput>;
      if (!parsed.title || !parsed.company) {
        setStatusMsg({
          type: 'err',
          text: 'El JSON debe incluir al menos "title" y "company".',
        });
        return;
      }
      const merged: InternshipInput = {
        ...DEFAULT_FORM,
        ...parsed,
        companyInitials:
          parsed.companyInitials || parsed.company.slice(0, 2).toUpperCase(),
      };
      setForm(merged);
      setResponsibilitiesText((merged.responsibilities || []).join('\n'));
      setRequirementsText((merged.requirements || []).join('\n'));
      setBenefitsText((merged.benefits || []).join('\n'));
      setInputMode('form');
      setStatusMsg({
        type: 'ok',
        text: 'JSON cargado en el formulario. Revisa la vista previa y haz clic en Publicar.',
      });
    } catch {
      setStatusMsg({ type: 'err', text: 'JSON inválido. Revisa comillas y comas.' });
    }
  };

  const handleDelete = async (id: string) => {
    await deleteInternship(id);
    setInternships((prev) => prev.filter((item) => item.id !== id));
    setSelectedIds((prev) => prev.filter((itemId) => itemId !== id));
    if (editingId === id) resetForm();
  };

  const handleResetDemo = () => {
    const fresh = resetLocalMockInternships();
    setInternships(fresh);
    setSelectedIds(fresh.slice(0, 3).map((item) => item.id));
    setStatusMsg({ type: 'ok', text: 'Se restauraron las convocatorias demo iniciales.' });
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
        `${num}-chambapre-${slugify(item.company)}`,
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
    <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
      {/* Header & Mode Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E7DFD1]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1917] tracking-tight">
              Panel de Gestión & Carruseles IG
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-[#57534E] mt-1">
            Modo de datos:{' '}
            <strong className={isSupabaseConfigured ? 'text-[#047857]' : 'text-[#C2590A]'}>
              {isSupabaseConfigured ? 'Supabase PostgreSQL conectado' : 'Local (mockInternships + localStorage)'}
            </strong>
          </p>
        </div>

        <div className="inline-flex p-1 rounded-2xl bg-[#F3ECE0] border border-[#E7DFD1] self-start">
          <button
            id="tab-cms"
            type="button"
            onClick={() => setActiveTab('cms')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
              activeTab === 'cms'
                ? 'bg-[#1C1917] text-white'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            <FilePlus2 className="w-4 h-4" />
            Convocatorias ({internships.length})
          </button>
          <button
            id="tab-instagram"
            type="button"
            onClick={() => setActiveTab('instagram')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
              activeTab === 'instagram'
                ? 'bg-[#C2590A] text-white'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            <Images className="w-4 h-4" />
            Generador IG (4:5)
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
                <div className="inline-flex rounded-xl bg-[#FAF6EE] border border-[#E7DFD1] p-1">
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

              {inputMode === 'json' ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-[#57534E]">
                      Pega un JSON estructurado para precargar el formulario y previsualizar la card.
                    </p>
                    <button
                      type="button"
                      onClick={() => setJsonText(SAMPLE_JSON)}
                      className="text-xs font-bold text-[#C2590A] hover:underline shrink-0"
                    >
                      Cargar ejemplo
                    </button>
                  </div>
                  <textarea
                    rows={14}
                    value={jsonText}
                    onChange={(e) => setJsonText(e.target.value)}
                    placeholder='{ "title": "...", "company": "...", ... }'
                    className="w-full p-3.5 rounded-2xl bg-[#FFFDF8] border border-[#D6C7B2] font-mono text-xs text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
                  />
                  <button
                    type="button"
                    onClick={handleParseJsonToForm}
                    className="px-5 py-2.5 rounded-xl bg-[#1C1917] hover:bg-[#292524] text-white text-xs sm:text-sm font-bold"
                  >
                    Previsualizar JSON en formulario
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSaveForm} className="space-y-4">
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
                        Empresa / Entidad *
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
                        placeholder="Ej. Credicorp Capital"
                        className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#1C1917] mb-1">Tipo</label>
                      <select
                        value={form.type}
                        onChange={(e) => setForm({ ...form, type: e.target.value as InternshipType })}
                        className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm"
                      >
                        <option value="pre">Preprofesional</option>
                        <option value="pro">Profesional</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1C1917] mb-1">Sector</label>
                      <select
                        value={form.sector}
                        onChange={(e) => setForm({ ...form, sector: e.target.value as SectorType })}
                        className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm"
                      >
                        <option value="privado">Privado</option>
                        <option value="publico">Público</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1C1917] mb-1">
                        Modalidad
                      </label>
                      <select
                        value={form.modality}
                        onChange={(e) =>
                          setForm({ ...form, modality: e.target.value as ModalityType })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm"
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
                        className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm"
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
              {!isSupabaseConfigured && (
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E7DFD1] text-xs font-semibold text-[#57534E] hover:text-[#1C1917]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restaurar mock Perú
                </button>
              )}
            </div>

            <div className="divide-y divide-[#F3ECE0]">
              {internships.map((item) => (
                <div
                  key={item.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-white text-xs font-extrabold shrink-0"
                      style={{ backgroundColor: item.companyAccent }}
                    >
                      {item.companyInitials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#1C1917] truncate">{item.title}</p>
                      <p className="text-xs text-[#78716C] truncate">
                        {item.company} • {item.area} • Cierra {item.deadline}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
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
                        <p className="text-xs font-bold text-[#1C1917] truncate">{item.company}</p>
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
                        Slide {String(idx + 2).padStart(2, '0')} • {item.company}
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
                          `${String(idx + 2).padStart(2, '0')}-chambapre-${slugify(item.company)}`,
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
                    <span>Slide {String(selectedInternships.length + 2).padStart(2, '0')} • Cierre CTA</span>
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
    </main>
  );
}
