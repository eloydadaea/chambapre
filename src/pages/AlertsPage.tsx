import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Bell, CheckCircle2, Crown, Mail, MessageCircle, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { InstagramIcon } from '../components/InstagramIcon';
import { Mascot } from '../components/Mascot';
import { COMMUNITY_CHANNEL_URL } from '../config/site';
import { useAuth } from '../context/AuthContext';
import { usePlan } from '../context/PlanContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { createSubscriber } from '../services/internshipService';
import { ACADEMIC_CYCLES, CAREER_AREAS, type AlertSubscriber } from '../types/internship';

export function AlertsPage() {
  const { profile } = useAuth();
  const { isPro } = usePlan();
  const [alertMode, setAlertMode] = useState<'weekly' | 'realtime'>('weekly');
  const [showProUpsell, setShowProUpsell] = useState(false);
  const [fullName, setFullName] = useState('');
  const [contactChannel, setContactChannel] = useState<'email' | 'whatsapp'>('email');
  const [contactValue, setContactValue] = useState('');
  const [career, setCareer] = useState<string>(CAREER_AREAS[0]);
  const [cycle, setCycle] = useState<string>('7mo ciclo');
  const [internshipType, setInternshipType] = useState<'pre' | 'pro' | 'ambas'>('pre');
  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedSubscriber, setSavedSubscriber] = useState<AlertSubscriber | null>(null);

  useEffect(() => {
    if (!profile) return;
    setFullName((prev) => prev || profile.fullName);
    setCareer(profile.career || CAREER_AREAS[0]);
    setCycle(profile.cycle || '7mo ciclo');
    setInternshipType(profile.targetType || 'ambas');
    setContactValue((prev) => {
      if (prev) return prev;
      return contactChannel === 'whatsapp' ? profile.phone || '' : profile.email || '';
    });
  }, [profile, contactChannel]);

  usePageMeta({
    title: 'Alertas Gratuitas de Prácticas por Carrera en Perú | ChambaPre',
    description:
      'Suscríbete gratis y recibe alertas semanales de prácticas preprofesionales y profesionales en Perú según tu carrera y ciclo universitario. Curado por @chambapre.pe.',
    canonicalPath: '/alertas',
    robots: 'index, follow',
  });

  const handleSelectAlertMode = (mode: 'weekly' | 'realtime') => {
    if (mode === 'realtime' && !isPro) {
      setShowProUpsell(true);
      return;
    }
    setShowProUpsell(false);
    setAlertMode(mode);
    if (mode === 'weekly') {
      setContactChannel('email');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !contactValue.trim()) {
      setError('Por favor completa tu nombre y tu correo o número de WhatsApp.');
      return;
    }

    if (contactChannel === 'email' && !contactValue.includes('@')) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }

    if (!acceptedLegal) {
      setError('Debes aceptar los Términos y Condiciones y la Política de Privacidad para continuar.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createSubscriber({
        fullName: fullName.trim(),
        contactChannel,
        contactValue: contactValue.trim(),
        career,
        cycle,
        internshipType,
      });
      setSavedSubscriber(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar tu alerta. Intenta de nuevo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6 items-start">
        {/* Left brand & value column */}
        <div className="md:col-span-2 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#FEF3C7] text-[#92400E] text-xs font-bold">
            <Bell className="w-3.5 h-3.5" />
            {isPro ? 'Pase Postulante activo: Alertas en tiempo real' : 'Resumen semanal 100% gratis'}
          </div>
          <h1 className="font-display font-extrabold text-3xl text-[#1C1917] tracking-tight leading-tight">
            Recibe alertas de prácticas según tu carrera
          </h1>
          <p className="text-sm text-[#57534E] leading-relaxed">
            Sin spam. Elige el resumen semanal gratuito por correo o activa alertas en tiempo real
            por WhatsApp y correo con tu Pase Postulante.
          </p>

          <div className="surface-card rounded-2xl p-4 flex items-center gap-3.5 bg-[#FFFDF8]">
            <Mascot size="md" loading="lazy" className="shrink-0" />
            <div className="text-xs text-[#57534E] leading-relaxed">
              <strong className="text-[#1C1917] block">Directo desde @chambapre.pe</strong>
              Ideal si no quieres perderte cierres rápidos en banca, consumo masivo, tech o Estado.
            </div>
          </div>

          <a
            href={COMMUNITY_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-3 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] hover:bg-[#D1FAE5] p-4 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#047857] text-white flex items-center justify-center shrink-0">
                <MessageCircle className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#065F46]">
                  Únete al canal gratuito (WhatsApp / Telegram)
                </p>
                <p className="text-[11px] text-[#047857] truncate">
                  Recibe avisos diarios sin llenar formularios
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#047857] shrink-0" />
          </a>
        </div>

        {/* Right form column */}
        <div className="md:col-span-3 surface-card rounded-3xl p-6 sm:p-8">
          {savedSubscriber ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#D1FAE5] text-[#047857] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="font-display font-bold text-2xl text-[#1C1917]">
                ¡Listo, {savedSubscriber.fullName.split(' ')[0]}!
              </h2>
              <p className="text-sm text-[#57534E] max-w-md mx-auto">
                Registramos tus alertas{' '}
                <strong>{alertMode === 'realtime' ? 'en tiempo real (Pro)' : 'semanales'}</strong>{' '}
                para <strong>{savedSubscriber.career}</strong> ({savedSubscriber.cycle}). Te
                avisaremos por{' '}
                <strong>{savedSubscriber.contactChannel === 'email' ? 'correo' : 'WhatsApp'}</strong>{' '}
                a <span className="font-mono text-[#1C1917]">{savedSubscriber.contactValue}</span>.
              </p>

              <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#C2590A] hover:bg-[#A54907] text-white text-sm font-semibold transition-colors"
                >
                  Ver convocatorias hoy
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="https://instagram.com/chambapre.pe"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E7DFD1] text-[#1C1917] hover:border-[#1C1917] text-sm font-semibold transition-colors"
                >
                  <InstagramIcon className="w-4 h-4" />
                  Ir a @chambapre.pe
                </a>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {/* Frequency Tier Selector: Free Weekly vs Pro Realtime */}
              <div>
                <span className="block text-xs font-bold text-[#1C1917] mb-1.5">
                  Frecuencia de alertas
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectAlertMode('weekly')}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      alertMode === 'weekly'
                        ? 'bg-[#1C1917] text-white border-[#1C1917]'
                        : 'bg-[#FAF6EE] text-[#57534E] border-[#E7DFD1] hover:text-[#1C1917]'
                    }`}
                  >
                    <p className="text-xs font-bold">Resumen semanal</p>
                    <p className={`text-[11px] mt-0.5 ${alertMode === 'weekly' ? 'text-[#D6D3D1]' : 'text-[#78716C]'}`}>
                      Gratis • Por correo
                    </p>
                  </button>

                  <button
                    id="btn-alerts-realtime-pro"
                    type="button"
                    onClick={() => handleSelectAlertMode('realtime')}
                    className={`p-3 rounded-xl border text-left transition-colors relative ${
                      alertMode === 'realtime'
                        ? 'bg-[#047857] text-white border-[#047857]'
                        : 'bg-[#FFFDF8] text-[#1C1917] border-[#FCD34D] hover:border-[#C2590A]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1 text-xs font-bold">
                      <Zap className="w-3.5 h-3.5 text-[#D97706]" />
                      En tiempo real
                      <span className="px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] text-[10px] font-extrabold">
                        PRO
                      </span>
                    </span>
                    <p className={`text-[11px] mt-0.5 ${alertMode === 'realtime' ? 'text-[#D1FAE5]' : 'text-[#78716C]'}`}>
                      WhatsApp o Correo al instante
                    </p>
                  </button>
                </div>

                {showProUpsell && !isPro && (
                  <div className="mt-2.5 rounded-2xl bg-[#FEF3C7] border border-[#FCD34D] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2 text-xs text-[#78350F]">
                      <Crown className="w-4 h-4 text-[#C2590A] shrink-0 mt-0.5" />
                      <p>
                        Las <strong>alertas en tiempo real por WhatsApp/Correo</strong> son parte
                        del <strong>Pase Postulante</strong> (desde S/ 15/mes).
                      </p>
                    </div>
                    <Link
                      to="/planes"
                      className="px-3 py-1.5 rounded-xl bg-[#C2590A] hover:bg-[#A54907] text-white text-xs font-bold whitespace-nowrap shrink-0 text-center"
                    >
                      Ver Pase Postulante
                    </Link>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="alert-name" className="block text-xs font-bold text-[#1C1917] mb-1.5">
                  Tu nombre
                </label>
                <input
                  id="alert-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ej. Valeria Quispe"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
                />
              </div>

              {/* Channel selector */}
              <div>
                <span className="block text-xs font-bold text-[#1C1917] mb-1.5">
                  ¿Dónde prefieres recibir las alertas?
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setContactChannel('email');
                      setContactValue('');
                    }}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-colors ${
                      contactChannel === 'email'
                        ? 'bg-[#1C1917] text-white border-[#1C1917]'
                        : 'bg-[#FAF6EE] text-[#57534E] border-[#E7DFD1] hover:text-[#1C1917]'
                    }`}
                  >
                    <Mail className="w-4 h-4" />
                    Correo electrónico
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isPro) {
                        setShowProUpsell(true);
                        return;
                      }
                      setAlertMode('realtime');
                      setContactChannel('whatsapp');
                      setContactValue('');
                    }}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-colors ${
                      contactChannel === 'whatsapp'
                        ? 'bg-[#047857] text-white border-[#047857]'
                        : 'bg-[#FAF6EE] text-[#57534E] border-[#E7DFD1] hover:text-[#1C1917]'
                    }`}
                  >
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp {!isPro && <span className="text-[10px] font-extrabold text-[#C2590A]">(PRO)</span>}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="alert-contact" className="block text-xs font-bold text-[#1C1917] mb-1.5">
                  {contactChannel === 'email' ? 'Correo electrónico' : 'Número de WhatsApp (Perú)'}
                </label>
                <input
                  id="alert-contact"
                  type={contactChannel === 'email' ? 'email' : 'tel'}
                  required
                  value={contactValue}
                  onChange={(e) => setContactValue(e.target.value)}
                  placeholder={contactChannel === 'email' ? 'valeria@universidad.edu.pe' : '+51 987 654 321'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="alert-career" className="block text-xs font-bold text-[#1C1917] mb-1.5">
                    Carrera / Área de interés
                  </label>
                  <select
                    id="alert-career"
                    value={career}
                    onChange={(e) => setCareer(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
                  >
                    {CAREER_AREAS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="alert-cycle" className="block text-xs font-bold text-[#1C1917] mb-1.5">
                    Ciclo actual
                  </label>
                  <select
                    id="alert-cycle"
                    value={cycle}
                    onChange={(e) => setCycle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
                  >
                    {ACADEMIC_CYCLES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <span className="block text-xs font-bold text-[#1C1917] mb-1.5">
                  Tipo de práctica que buscas
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: 'pre', label: 'Preprofesional' },
                    { value: 'pro', label: 'Profesional' },
                    { value: 'ambas', label: 'Ambas' },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setInternshipType(option.value as 'pre' | 'pro' | 'ambas')}
                      className={`py-2.5 px-2 rounded-xl text-xs font-semibold border transition-colors ${
                        internshipType === option.value
                          ? 'bg-[#C2590A] text-white border-[#C2590A]'
                          : 'bg-[#FAF6EE] text-[#57534E] border-[#E7DFD1] hover:text-[#1C1917]'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mandatory legal consent checkbox */}
              <label
                htmlFor="alert-accept-legal"
                className="flex items-start gap-2.5 pt-1 cursor-pointer select-none"
              >
                <input
                  id="alert-accept-legal"
                  type="checkbox"
                  checked={acceptedLegal}
                  onChange={(e) => {
                    setAcceptedLegal(e.target.checked);
                    if (e.target.checked && error) setError(null);
                  }}
                  className="mt-0.5 w-4 h-4 rounded accent-[#C2590A] shrink-0"
                  required
                />
                <span className="text-xs text-[#57534E] leading-relaxed">
                  Acepto los{' '}
                  <Link
                    to="/terminos"
                    className="font-semibold text-[#1C1917] underline hover:text-[#C2590A]"
                  >
                    Términos y Condiciones
                  </Link>{' '}
                  y la{' '}
                  <Link
                    to="/privacidad"
                    className="font-semibold text-[#1C1917] underline hover:text-[#C2590A]"
                  >
                    Política de Privacidad
                  </Link>{' '}
                  para recibir alertas de prácticas.
                </span>
              </label>

              {error && (
                <p className="text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3.5 py-2.5">
                  {error}
                </p>
              )}

              <button
                id="btn-submit-alert"
                type="submit"
                disabled={submitting || !acceptedLegal}
                className="w-full py-3.5 px-5 rounded-2xl bg-[#C2590A] hover:bg-[#A54907] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm sm:text-base transition-colors shadow-xs"
              >
                {submitting ? 'Guardando tu alerta...' : 'Activar alertas gratis'}
              </button>

              <p className="text-[11px] text-[#78716C] text-center">
                Puedes darte de baja en cualquier momento. Tus datos solo se usan para avisarte de convocatorias.
              </p>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
