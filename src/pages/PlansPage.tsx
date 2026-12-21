import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Gift,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Mascot } from '../components/Mascot';
import { SITE_URL } from '../config/site';
import { useAuth } from '../context/AuthContext';
import { usePlan } from '../context/PlanContext';
import { usePageMeta } from '../hooks/usePageMeta';
import type { PaymentPlanSelection, PaymentRequest } from '../types/freemium';

const YAPE_NUMBER =
  (import.meta.env.VITE_YAPE_NUMBER as string | undefined)?.trim() || '999 888 777';
const YAPE_HOLDER =
  (import.meta.env.VITE_YAPE_HOLDER as string | undefined)?.trim() || 'ChambaPre Perú';

const FREE_FEATURES = [
  'Acceso ilimitado al buscador de prácticas en Perú',
  'Resumen semanal gratuito de convocatorias por correo',
  '2 análisis de CV al mes (puntaje ATS + checklist Harvard)',
  'Banco de 8 preguntas típicas de RR. HH. en Perú',
  'Hasta 5 convocatorias guardadas en Mi Chamba',
  'Checklist interactivo de perfil de LinkedIn',
];

const PRO_FEATURES = [
  'Todo lo del Plan Gratis, sin límites',
  'Alertas en tiempo real (WhatsApp / Correo) por carrera y distrito',
  'Analizador de CV ilimitado + reescritura de bullets con IA',
  'Exportación directa a .docx editable en Formato Harvard',
  'Generador de carta de presentación y mensaje para reclutador',
  'Simulador interactivo de entrevistas con IA + rutas por sector',
  'Tablero Kanban ilimitado en Mi Chamba + alertas de cierre',
  'Optimizador de LinkedIn con IA (3 titulares + Acerca de ES/EN)',
];

export function PlansPage() {
  const { user } = useAuth();
  const {
    isPro,
    proExpiresAt,
    devProOverride,
    setDevProOverride,
    referralCode,
    referralsCount,
    registerSimulatedReferral,
    submitPaymentRequest,
    paymentRequests,
  } = usePlan();

  const [selectedPlan, setSelectedPlan] = useState<PaymentPlanSelection>('quarterly_29');
  const [email, setEmail] = useState('');

  useEffect(() => {
    if (user?.email) {
      setEmail((prev) => prev || user.email);
    }
  }, [user]);
  const [operationCode, setOperationCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedYape, setCopiedYape] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRequest, setSubmittedRequest] = useState<PaymentRequest | null>(null);

  const referralUrl = `${SITE_URL}/?ref=${referralCode}`;

  const handleCopyRef = async () => {
    try {
      await navigator.clipboard.writeText(referralUrl);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      // ignore
    }
  };

  usePageMeta({
    title: 'Pase Postulante (Pro) vs. Gratis | ChambaPre Perú',
    description:
      'Desbloquea alertas en tiempo real, analizador de CV ilimitado con exportación .docx Harvard, simulador de entrevistas con IA y tablero Mi Chamba por S/ 15/mes o S/ 29 por 3 meses.',
    canonicalPath: '/planes',
    robots: 'index, follow',
  });

  const handleCopyYape = async () => {
    try {
      await navigator.clipboard.writeText(YAPE_NUMBER.replace(/\s+/g, ''));
      setCopiedYape(true);
      setTimeout(() => setCopiedYape(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleSubmitPayment = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !email.includes('@')) {
      setError('Ingresa un correo electrónico válido para activar tu Pase Postulante.');
      return;
    }
    if (operationCode.trim().length < 4) {
      setError('Ingresa el número o código de operación de tu Yape o Plin.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitPaymentRequest({
        email,
        planSelected: selectedPlan,
        operationCode,
      });
      setSubmittedRequest(created);
      setOperationCode('');
    } catch {
      setError('No pudimos registrar tu solicitud. Intenta nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const amountText = selectedPlan === 'quarterly_29' ? 'S/ 29 (3 meses)' : 'S/ 15 (1 mes)';

  return (
    <main className="max-w-5xl mx-auto px-3 sm:px-6 pt-6 sm:pt-10 space-y-8">
      {/* Header */}
      <section className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF3C7] border border-[#FCD34D] text-xs font-bold text-[#92400E]">
          <Crown className="w-3.5 h-3.5" />
          Pase Postulante • Hecho para universitarios en Perú
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#1C1917] tracking-tight leading-tight">
          Consigue tu práctica más rápido con herramientas Pro
        </h1>
        <p className="text-sm sm:text-base text-[#57534E]">
          El buscador siempre será gratis. Activa el <strong>Pase Postulante</strong> para
          destacar en filtros ATS, entrevistas y postular antes que nadie.
        </p>

        {isPro && (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs sm:text-sm font-bold text-[#065F46]">
            <CheckCircle2 className="w-4 h-4" />
            <span>
              Tu Pase Postulante está activo
              {proExpiresAt
                ? ` hasta el ${new Date(proExpiresAt).toLocaleDateString('es-PE')}`
                : devProOverride
                  ? ' (Modo dev simulado)'
                  : ''}
            </span>
          </div>
        )}

        {import.meta.env.DEV && (
          <div className="pt-1 flex justify-center">
            <label className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#FAF6EE] border border-[#D6C7B2] text-xs font-bold text-[#57534E] cursor-pointer">
              <input
                id="toggle-dev-pro"
                type="checkbox"
                checked={devProOverride}
                onChange={(e) => setDevProOverride(e.target.checked)}
                className="accent-[#047857]"
              />
              Simular modo Pro (dev)
            </label>
          </div>
        )}
      </section>

      {/* Comparison Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
        {/* Free Plan */}
        <article className="surface-card rounded-3xl p-6 sm:p-8 flex flex-col justify-between bg-[#FFFDF8]">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#78716C]">Plan Gratis</p>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="font-display font-extrabold text-4xl text-[#1C1917]">S/ 0</span>
              <span className="text-sm text-[#78716C]">/ siempre</span>
            </div>
            <p className="text-xs sm:text-sm text-[#57534E] mt-2">
              Todo lo esencial para encontrar convocatorias verificadas cada semana.
            </p>

            <ul className="mt-6 space-y-3">
              {FREE_FEATURES.map((feat) => (
                <li key={feat} className="flex items-start gap-2.5 text-sm text-[#44403C]">
                  <Check className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <Link
            to="/"
            className="mt-8 w-full inline-flex items-center justify-center py-3 px-4 rounded-2xl border border-[#D6C7B2] bg-white hover:border-[#1C1917] text-sm font-bold text-[#1C1917] transition-colors"
          >
            Seguir con Gratis
          </Link>
        </article>

        {/* Pro Plan: Pase Postulante */}
        <article className="rounded-3xl p-6 sm:p-8 flex flex-col justify-between bg-[#1C1917] text-[#FFFDF8] border-2 border-[#C2590A] shadow-md relative">
          <span className="absolute -top-3.5 right-6 px-3 py-1 rounded-full bg-[#C2590A] text-white text-[11px] font-extrabold uppercase tracking-wider">
            Más elegido
          </span>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#FBBF24] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Pase Postulante (Pro)
            </p>

            <div className="mt-3 flex flex-wrap items-baseline gap-3">
              <div>
                <span className="font-display font-extrabold text-4xl text-white">S/ 15</span>
                <span className="text-sm text-[#D6D3D1]"> / mes</span>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-[#047857] text-white text-xs font-bold">
                o S/ 29 por 3 meses (ahorra 35%)
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[#D6D3D1] mt-2">
              Sin tarjeta de crédito ni cobros automáticos. Pagas fácil por Yape o Plin.
            </p>

            <ul className="mt-6 space-y-3">
              {PRO_FEATURES.map((feat) => (
                <li key={feat} className="flex items-start gap-2.5 text-sm text-[#FAF6EE]">
                  <Check className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <a
            href="#activar-yape"
            className="mt-8 w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-[#C2590A] hover:bg-[#A54907] text-white text-sm font-bold transition-colors"
          >
            <Smartphone className="w-4 h-4" />
            Activar con Yape / Plin
          </a>
        </article>
      </section>

      {/* Manual Yape / Plin Activation Flow */}
      <section
        id="activar-yape"
        className="surface-card rounded-3xl p-6 sm:p-8 bg-[#FFFDF8] grid grid-cols-1 lg:grid-cols-5 gap-6 items-start"
      >
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center gap-3">
            <Mascot size="md" loading="lazy" className="shrink-0" />
            <div>
              <h2 className="font-display font-bold text-xl text-[#1C1917]">
                Activación rápida por Yape / Plin
              </h2>
              <p className="text-xs text-[#57534E]">Verificación manual en menos de 2 horas.</p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#FAF6EE] border border-[#E7DFD1] p-4 space-y-3">
            <div>
              <span className="text-[11px] font-bold uppercase text-[#78716C]">
                Número Yape / Plin
              </span>
              <div className="flex items-center justify-between gap-2 mt-1">
                <span className="font-display font-extrabold text-xl text-[#1C1917] tracking-wide">
                  {YAPE_NUMBER}
                </span>
                <button
                  type="button"
                  onClick={handleCopyYape}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#D6C7B2] text-xs font-bold text-[#1C1917] hover:border-[#C2590A]"
                >
                  {copiedYape ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#047857]" />
                      <span className="text-[#047857]">Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-[#57534E] mt-1">Titular: {YAPE_HOLDER}</p>
            </div>

            <ol className="text-xs text-[#44403C] space-y-1.5 pt-2 border-t border-[#E7DFD1] list-decimal pl-4">
              <li>Elige tu plan (<strong>{amountText}</strong>).</li>
              <li>Realiza el yapeo o plineo al número indicado.</li>
              <li>Registra tu correo y el <strong>código de operación</strong> aquí.</li>
            </ol>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#047857] font-semibold">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Sin renovación automática ni cobros sorpresa.</span>
          </div>
        </div>

        <div className="lg:col-span-3">
          {submittedRequest ? (
            <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-6 space-y-3 text-center">
              <Clock className="w-10 h-10 text-[#047857] mx-auto" />
              <h3 className="font-display font-bold text-xl text-[#1C1917]">
                ¡Solicitud recibida — Estado: Pendiente!
              </h3>
              <p className="text-sm text-[#44403C] max-w-md mx-auto">
                Registramos tu operación{' '}
                <strong className="font-mono">{submittedRequest.operationCode}</strong> para{' '}
                <strong>{submittedRequest.email}</strong> (
                {submittedRequest.planSelected === 'quarterly_29'
                  ? '3 meses — S/ 29'
                  : '1 mes — S/ 15'}
                ). Validaremos tu pago y activaremos tu Pase Postulante pronto.
              </p>
              <button
                type="button"
                onClick={() => setSubmittedRequest(null)}
                className="text-xs font-bold text-[#047857] hover:underline pt-2"
              >
                Registrar otra operación
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitPayment} className="space-y-4" noValidate>
              <div>
                <span className="block text-xs font-bold text-[#1C1917] mb-1.5">
                  1. Selecciona tu plan
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedPlan('monthly_15')}
                    className={`p-3.5 rounded-2xl border text-left transition-colors ${
                      selectedPlan === 'monthly_15'
                        ? 'bg-[#FFFDF8] border-[#C2590A] ring-2 ring-[#C2590A]/15'
                        : 'bg-white border-[#E7DFD1] hover:border-[#D6C7B2]'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#57534E]">Mensual</p>
                    <p className="font-display font-extrabold text-xl text-[#1C1917] mt-0.5">
                      S/ 15 <span className="text-xs font-medium text-[#78716C]">/ 30 días</span>
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedPlan('quarterly_29')}
                    className={`p-3.5 rounded-2xl border text-left transition-colors relative ${
                      selectedPlan === 'quarterly_29'
                        ? 'bg-[#FFFDF8] border-[#047857] ring-2 ring-[#047857]/15'
                        : 'bg-white border-[#E7DFD1] hover:border-[#D6C7B2]'
                    }`}
                  >
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-[#D1FAE5] text-[#065F46] text-[10px] font-extrabold">
                      -35%
                    </span>
                    <p className="text-xs font-bold text-[#57534E]">Trimestral (Temporada)</p>
                    <p className="font-display font-extrabold text-xl text-[#1C1917] mt-0.5">
                      S/ 29 <span className="text-xs font-medium text-[#78716C]">/ 90 días</span>
                    </p>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pay-email" className="block text-xs font-bold text-[#1C1917] mb-1">
                    2. Tu correo electrónico
                  </label>
                  <input
                    id="pay-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tu-correo@universidad.edu.pe"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D6C7B2] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="pay-op-code" className="block text-xs font-bold text-[#1C1917] mb-1">
                    3. Código de operación Yape/Plin
                  </label>
                  <input
                    id="pay-op-code"
                    type="text"
                    required
                    value={operationCode}
                    onChange={(e) => setOperationCode(e.target.value)}
                    placeholder="Ej. 0482913"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D6C7B2] text-sm font-mono"
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3.5 py-2">
                  {error}
                </p>
              )}

              <button
                id="btn-submit-yape-payment"
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-5 rounded-2xl bg-[#C2590A] hover:bg-[#A54907] disabled:opacity-60 text-white font-bold text-sm transition-colors"
              >
                {submitting
                  ? 'Registrando comprobante...'
                  : `Confirmar pago (${amountText})`}
              </button>
            </form>
          )}

          {paymentRequests.length > 0 && (
            <div className="mt-5 pt-4 border-t border-[#E7DFD1] space-y-2">
              <p className="text-xs font-bold text-[#57534E]">Tus solicitudes recientes:</p>
              {paymentRequests.slice(0, 3).map((req) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between gap-2 text-xs bg-white border border-[#E7DFD1] rounded-xl px-3 py-2"
                >
                  <span className="truncate">
                    <strong className="font-mono">{req.operationCode}</strong> •{' '}
                    {req.planSelected === 'quarterly_29' ? 'S/ 29 (3m)' : 'S/ 15 (1m)'}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md font-bold shrink-0 ${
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
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Referral Reward Card */}
      <section className="surface-card rounded-3xl p-6 sm:p-8 bg-[#FFFDF8] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#047857]">
              <Gift className="w-4 h-4" />
              Programa de referidos
            </span>
            <h2 className="font-display font-bold text-xl text-[#1C1917]">
              Invita a 3 amigos y desbloquea 7 días de Pase Postulante
            </h2>
            <p className="text-xs sm:text-sm text-[#57534E]">
              Comparte tu enlace con compañeros de tu universidad. Cuando 3 amigos activen sus
              alertas con tu link, recibes 7 días de Pro gratis.
            </p>
          </div>
          <span className="px-3.5 py-2 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] font-display font-extrabold text-lg text-[#065F46] shrink-0 self-start">
            {referralsCount} / 3
          </span>
        </div>

        <div className="w-full h-2.5 rounded-full bg-[#EFE7DA] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#047857] transition-all duration-300"
            style={{ width: `${Math.min(100, (referralsCount / 3) * 100)}%` }}
          />
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <input
            readOnly
            value={referralUrl}
            aria-label="Tu enlace personal de referido"
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-white border border-[#D6C7B2] font-mono text-xs text-[#1C1917]"
          />
          <button
            type="button"
            onClick={handleCopyRef}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1C1917] hover:bg-[#292524] text-white text-xs font-bold shrink-0 transition-colors"
          >
            {copiedRef ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#34D399]" />
                Enlace copiado
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copiar enlace
              </>
            )}
          </button>
          {import.meta.env.DEV && referralsCount < 3 && (
            <button
              type="button"
              onClick={registerSimulatedReferral}
              className="px-3 py-2.5 rounded-xl border border-[#D6C7B2] text-xs font-bold text-[#57534E] hover:text-[#1C1917]"
            >
              +1 referido (dev)
            </button>
          )}
        </div>
      </section>
    </main>
  );
}

export default PlansPage;
