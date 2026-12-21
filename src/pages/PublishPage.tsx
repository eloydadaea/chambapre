import { useState, type FormEvent } from 'react';
import { Building2, CheckCircle2, Send, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Mascot } from '../components/Mascot';
import { usePageMeta } from '../hooks/usePageMeta';
import { submitCompanyDraft } from '../services/internshipService';
import {
  CAREER_AREAS,
  CITY_REGIONS,
  LIMA_ZONES,
  type CareerArea,
  type CityRegion,
  type InternshipType,
  type LimaZone,
  type ModalityType,
  type SectorType,
} from '../types/internship';

export function PublishPage() {
  const [company, setCompany] = useState('');
  const [title, setTitle] = useState('');
  const [type, setType] = useState<InternshipType>('pre');
  const [sector, setSector] = useState<SectorType>('privado');
  const [modality, setModality] = useState<ModalityType>('hibrido');
  const [area, setArea] = useState<CareerArea>(CAREER_AREAS[0]);
  const [cityRegion, setCityRegion] = useState<CityRegion>('Lima');
  const [zone, setZone] = useState<LimaZone | ''>('Lima Moderna');
  const [locationDetail, setLocationDetail] = useState('San Isidro, Lima');
  const [deadline, setDeadline] = useState(
    new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]
  );
  const [applyUrl, setApplyUrl] = useState('');
  const [corporateEmail, setCorporateEmail] = useState('');
  const [summary, setSummary] = useState('');
  const [requirementsText, setRequirementsText] = useState('');
  const [wantsFeatured, setWantsFeatured] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedTitle, setSubmittedTitle] = useState<string | null>(null);

  usePageMeta({
    title: 'Publicar Convocatoria de Prácticas en Perú | ChambaPre Empresas',
    description:
      'Reclutadores y startups en Perú: envía gratis tu convocatoria de prácticas preprofesionales o profesionales para revisión y publicación en ChambaPre (@chambapre.pe).',
    canonicalPath: '/publicar',
    robots: 'index, follow',
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!company.trim() || !title.trim() || !corporateEmail.trim()) {
      setError('Completa el nombre de la empresa, el puesto y tu correo corporativo.');
      return;
    }

    if (!applyUrl.trim() && !corporateEmail.includes('@')) {
      setError('Indica un enlace oficial de postulación o un correo válido.');
      return;
    }

    setSubmitting(true);
    try {
      const initials =
        company
          .trim()
          .split(/\s+/)
          .map((w) => w[0])
          .join('')
          .slice(0, 2)
          .toUpperCase() || 'CP';

      await submitCompanyDraft({
        company: company.trim(),
        shortName: company.trim(),
        companyInitials: initials,
        companyAccent: sector === 'publico' ? '#047857' : '#C2590A',
        title: title.trim(),
        type,
        sector,
        modality,
        area,
        cityRegion,
        zone: cityRegion === 'Lima' && zone ? zone : undefined,
        locationDetail: locationDetail.trim() || cityRegion,
        deadline,
        summary:
          summary.trim() ||
          `Convocatoria de prácticas enviada por ${company.trim()} para estudiantes y egresados en Perú.`,
        responsibilities: [],
        requirements: requirementsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        benefits: [],
        applyUrl: applyUrl.trim() || undefined,
        applyEmail: corporateEmail.trim(),
        status: 'draft',
        wantsFeatured,
      });

      setSubmittedTitle(`${title.trim()} en ${company.trim()}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos enviar tu convocatoria.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-4xl mx-auto px-3 sm:px-6 pt-6 sm:pt-10">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6 items-start">
        {/* Left info */}
        <div className="md:col-span-2 space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-bold text-[#065F46]">
            <Building2 className="w-3.5 h-3.5" />
            Para empresas y startups en Perú
          </span>
          <h1 className="font-display font-extrabold text-3xl text-[#1C1917] tracking-tight leading-tight">
            Publica tu convocatoria de prácticas en ChambaPre
          </h1>
          <p className="text-sm text-[#57534E] leading-relaxed">
            Llega directamente a estudiantes universitarios y recién egresados de las principales
            universidades del Perú. Revisamos cada envío antes de publicarlo.
          </p>

          <div className="surface-card rounded-2xl p-4 flex items-center gap-3 bg-[#FFFDF8]">
            <Mascot size="md" loading="lazy" className="shrink-0" />
            <p className="text-xs text-[#57534E] leading-relaxed">
              <strong className="text-[#1C1917] block">¿Buscas mayor visibilidad?</strong>
              Marca la opción de convocatoria destacada para fijarla arriba del feed y difundirla en
              @chambapre.pe.
            </p>
          </div>
        </div>

        {/* Right Form */}
        <div className="md:col-span-3 surface-card rounded-3xl p-6 sm:p-8 bg-white">
          {submittedTitle ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#ECFDF5] text-[#047857] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="font-display font-bold text-2xl text-[#1C1917]">
                ¡Convocatoria recibida!
              </h2>
              <p className="text-sm text-[#57534E] max-w-md mx-auto">
                Guardamos <strong>{submittedTitle}</strong> en revisión editorial. Una vez
                verificada, aparecerá publicada en el buscador principal.
              </p>
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1C1917] text-white text-sm font-bold"
              >
                Volver al buscador
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#1C1917] mb-1">
                    Empresa / Organización *
                  </label>
                  <input
                    type="text"
                    required
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Ej. Fintech Perú SAC"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1C1917] mb-1">
                    Título del puesto *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ej. Practicante Pre de Marketing"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#1C1917] mb-1">
                    Link oficial de postulación
                  </label>
                  <input
                    type="url"
                    value={applyUrl}
                    onChange={(e) => setApplyUrl(e.target.value)}
                    placeholder="https://empresa.pe/carreras/..."
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1C1917] mb-1">
                    Correo corporativo *
                  </label>
                  <input
                    type="email"
                    required
                    value={corporateEmail}
                    onChange={(e) => setCorporateEmail(e.target.value)}
                    placeholder="talento@empresa.pe"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-[#1C1917] mb-1">Tipo</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as InternshipType)}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs"
                  >
                    <option value="pre">Preprofesional</option>
                    <option value="pro">Profesional</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1C1917] mb-1">Sector</label>
                  <select
                    value={sector}
                    onChange={(e) => setSector(e.target.value as SectorType)}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs"
                  >
                    <option value="privado">Privado</option>
                    <option value="publico">Público</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1C1917] mb-1">Modalidad</label>
                  <select
                    value={modality}
                    onChange={(e) => setModality(e.target.value as ModalityType)}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs"
                  >
                    <option value="hibrido">Híbrido</option>
                    <option value="presencial">Presencial</option>
                    <option value="remoto">Remoto</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1C1917] mb-1">Fecha límite</label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#1C1917] mb-1">Área</label>
                  <select
                    value={area}
                    onChange={(e) => setArea(e.target.value as CareerArea)}
                    className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs"
                  >
                    {CAREER_AREAS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1C1917] mb-1">Ciudad</label>
                  <select
                    value={cityRegion}
                    onChange={(e) => setCityRegion(e.target.value as CityRegion)}
                    className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs"
                  >
                    {CITY_REGIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                {cityRegion === 'Lima' ? (
                  <div>
                    <label className="block text-xs font-bold text-[#1C1917] mb-1">
                      Zona de Lima
                    </label>
                    <select
                      value={zone}
                      onChange={(e) => setZone(e.target.value as LimaZone | '')}
                      className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs"
                    >
                      <option value="">Sin especificar</option>
                      {LIMA_ZONES.map((z) => (
                        <option key={z} value={z}>
                          {z}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-[#1C1917] mb-1">
                      Ubicación exacta
                    </label>
                    <input
                      type="text"
                      value={locationDetail}
                      onChange={(e) => setLocationDetail(e.target.value)}
                      placeholder="Ej. Arequipa / 100% Remoto"
                      className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1C1917] mb-1">
                  Resumen y requisitos principales (opcional)
                </label>
                <textarea
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Describe brevemente el rol, equipo o ciclo buscado..."
                  className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1C1917] mb-1">
                  Requisitos clave (uno por línea, opcional)
                </label>
                <textarea
                  rows={2}
                  value={requirementsText}
                  onChange={(e) => setRequirementsText(e.target.value)}
                  placeholder="Ej. Estudiante de 7mo a 9no ciclo&#10;Excel intermedio"
                  className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs"
                />
              </div>

              <label className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#FEF3C7]/60 border border-[#FCD34D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={wantsFeatured}
                  onChange={(e) => setWantsFeatured(e.target.checked)}
                  className="mt-0.5 accent-[#C2590A]"
                />
                <span className="text-xs text-[#78350F] leading-relaxed">
                  <strong className="inline-flex items-center gap-1 text-[#92400E]">
                    <Star className="w-3.5 h-3.5 fill-[#D97706] text-[#D97706]" />
                    Me interesa destacar esta convocatoria (B2B)
                  </strong>{' '}
                  — Fíjala arriba del buscador y recibe difusión en @chambapre.pe.
                </span>
              </label>

              {error && (
                <p className="text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3.5 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-[#C2590A] hover:bg-[#A54907] disabled:opacity-60 text-white font-bold text-sm transition-colors"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Enviando borrador...' : 'Enviar convocatoria para revisión'}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}

export default PublishPage;
