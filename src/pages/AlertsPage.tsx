import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Bell, CheckCircle2, Mail, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { InstagramIcon } from '../components/InstagramIcon';
import { Mascot } from '../components/Mascot';
import { createSubscriber } from '../services/internshipService';
import { ACADEMIC_CYCLES, CAREER_AREAS, type AlertSubscriber } from '../types/internship';

export function AlertsPage() {
  const [fullName, setFullName] = useState('');
  const [contactChannel, setContactChannel] = useState<'email' | 'whatsapp'>('email');
  const [contactValue, setContactValue] = useState('');
  const [career, setCareer] = useState<string>(CAREER_AREAS[0]);
  const [cycle, setCycle] = useState<string>('7mo ciclo');
  const [internshipType, setInternshipType] = useState<'pre' | 'pro' | 'ambas'>('pre');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedSubscriber, setSavedSubscriber] = useState<AlertSubscriber | null>(null);

  useEffect(() => {
    document.title = 'Alertas de Prácticas en Perú | ChambaPre (@chambapre.pe)';
  }, []);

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
            100% gratis para estudiantes
          </div>
          <h1 className="font-display font-extrabold text-3xl text-[#1C1917] tracking-tight leading-tight">
            Recibe alertas de prácticas según tu carrera
          </h1>
          <p className="text-sm text-[#57534E] leading-relaxed">
            Sin spam. Te enviamos un resumen curado cada semana con las convocatorias pre y pro que calzan con tu ciclo y área en Perú.
          </p>

          <div className="surface-card rounded-2xl p-4 flex items-center gap-3.5 bg-[#FFFDF8]">
            <Mascot size="md" className="shrink-0" />
            <div className="text-xs text-[#57534E] leading-relaxed">
              <strong className="text-[#1C1917] block">Directo desde @chambapre.pe</strong>
              Ideal si no quieres perderte cierres rápidos en banca, consumo masivo, tech o Estado.
            </div>
          </div>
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
                Registramos tus alertas para <strong>{savedSubscriber.career}</strong> ({savedSubscriber.cycle}). Te avisaremos por{' '}
                <strong>{savedSubscriber.contactChannel === 'email' ? 'correo' : 'WhatsApp'}</strong> a{' '}
                <span className="font-mono text-[#1C1917]">{savedSubscriber.contactValue}</span>.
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
                    WhatsApp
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

              {error && (
                <p className="text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3.5 py-2.5">
                  {error}
                </p>
              )}

              <button
                id="btn-submit-alert"
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-5 rounded-2xl bg-[#C2590A] hover:bg-[#A54907] disabled:opacity-60 text-white font-bold text-sm sm:text-base transition-colors shadow-xs"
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
