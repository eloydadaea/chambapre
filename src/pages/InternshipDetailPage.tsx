import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileCheck2,
  Link2,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { CompanyLogo } from '../components/CompanyLogo';
import { InstagramIcon } from '../components/InstagramIcon';
import { Mascot } from '../components/Mascot';
import { buildContactMailto } from '../config/legal';
import { SITE_URL } from '../config/site';
import { usePlan } from '../context/PlanContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { getInternshipBySlug } from '../services/internshipService';
import type { Internship } from '../types/internship';
import {
  buildMailtoHref,
  buildWhatsAppShareUrl,
  formatDeadline,
  getDaysRemaining,
  getModalityLabel,
  getSectorLabel,
  getTypeLabel,
  isClosingSoon,
} from '../utils/formatters';
import { buildInternshipMetaDescription, buildJobPostingJsonLd } from '../utils/seo';
import { trackAnalyticsEvent } from '../utils/tracking';

export function InternshipDetailPage() {
  const { isInternshipSaved, toggleSaveInternship } = usePlan();
  const { slug } = useParams<{ slug: string }>();
  const [internship, setInternship] = useState<Internship | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [saveLimitReached, setSaveLimitReached] = useState(false);

  const canonicalPath = internship ? `/practica/${internship.slug}` : `/practica/${slug || ''}`;

  const jobPostingJsonLd = useMemo(() => {
    if (!internship) return null;
    return buildJobPostingJsonLd(internship, `${SITE_URL}/practica/${internship.slug}`);
  }, [internship]);

  usePageMeta({
    title: internship
      ? `${internship.title} en ${internship.company} | ChambaPre`
      : 'Convocatoria de Prácticas en Perú | ChambaPre',
    description: internship
      ? buildInternshipMetaDescription(internship)
      : 'Revisa los requisitos, modalidad, fecha límite y enlace oficial de esta convocatoria de prácticas en Perú en ChambaPre.',
    canonicalPath,
    robots: internship ? 'index, follow' : 'noindex, follow',
    ogType: 'article',
    jsonLd: jobPostingJsonLd,
  });

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    if (slug) {
      getInternshipBySlug(slug).then((data) => {
        if (mounted) {
          setInternship(data);
          setLoading(false);
          if (data) {
            trackAnalyticsEvent({
              eventType: 'view_detail',
              internshipId: data.id,
              company: data.shortName || data.company,
            });
          }
        }
      });
    } else {
      setLoading(false);
    }
    return () => {
      mounted = false;
    };
  }, [slug]);

  const handleCopyEmail = async () => {
    if (!internship?.applyEmail) return;
    try {
      await navigator.clipboard.writeText(internship.applyEmail);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      // Fallback ignored
    }
  };

  const handleCopyLink = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Fallback ignored
    }
  };

  if (loading) {
    return (
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <div className="h-96 rounded-3xl bg-white/70 border border-[#E7DFD1] animate-pulse" />
      </main>
    );
  }

  if (!internship) {
    return (
      <main className="max-w-xl mx-auto px-4 sm:px-6 py-16 text-center">
        <Mascot size="lg" className="mx-auto mb-4" />
        <h1 className="font-display font-bold text-2xl text-[#1C1917]">
          Convocatoria no encontrada
        </h1>
        <p className="text-sm text-[#57534E] mt-2">
          Es posible que esta práctica ya haya cerrado o que el enlace haya cambiado.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 mt-6 px-5 py-2.5 rounded-xl bg-[#1C1917] text-white text-sm font-semibold hover:bg-[#292524]"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver al buscador
        </Link>
      </main>
    );
  }

  const daysLeft = getDaysRemaining(internship.deadline);
  const isExpired = daysLeft < 0;
  const closingSoon = !isExpired && isClosingSoon(internship.deadline);
  const mailtoHref = buildMailtoHref(internship);
  const primaryApplyHref = internship.applyUrl || mailtoHref || '#';
  const whatsappUrl = buildWhatsAppShareUrl(internship, window.location.href);

  return (
    <main className="max-w-5xl mx-auto px-3 sm:px-6 pt-5 sm:pt-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#57534E] hover:text-[#1C1917] transition-colors mb-5"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver a convocatorias
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Main content column */}
        <article className="lg:col-span-2 surface-card rounded-3xl p-5 sm:p-8 space-y-7">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start gap-4">
            <CompanyLogo
              companyName={internship.company}
              applyUrl={internship.applyUrl}
              logoUrl={internship.logoUrl}
              initials={internship.companyInitials}
              accentColor={internship.companyAccent}
              size="lg"
            />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-bold ${
                    internship.type === 'pre'
                      ? 'bg-[#FEF3C7] text-[#92400E]'
                      : 'bg-[#D1FAE5] text-[#065F46]'
                  }`}
                >
                  {getTypeLabel(internship.type)}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-[#FAF6EE] text-[#57534E] border border-[#E7DFD1]">
                  <Building2 className="w-3.5 h-3.5" />
                  {getSectorLabel(internship.sector)}
                </span>
                {isExpired ? (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-bold bg-[#F3ECE0] text-[#78716C] border border-[#E7DFD1]">
                    Convocatoria cerrada
                  </span>
                ) : closingSoon ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-bold bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]">
                    <Clock className="w-3.5 h-3.5" />
                    Cierra pronto
                  </span>
                ) : null}
              </div>

              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1917] tracking-tight mt-2.5 leading-tight">
                {internship.title}
              </h1>
              <p className="text-base font-semibold text-[#57534E] mt-1">{internship.company}</p>
            </div>
          </div>

          {/* Quick structured facts grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="rounded-2xl bg-[#FAF6EE] border border-[#E7DFD1] p-3">
              <span className="text-[11px] font-semibold text-[#78716C] flex items-center gap-1">
                <Briefcase className="w-3.5 h-3.5 text-[#C2590A]" />
                Área
              </span>
              <p className="text-xs sm:text-sm font-bold text-[#1C1917] mt-1">{internship.area}</p>
            </div>
            <div className="rounded-2xl bg-[#FAF6EE] border border-[#E7DFD1] p-3">
              <span className="text-[11px] font-semibold text-[#78716C] flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#C2590A]" />
                Ubicación
              </span>
              <p className="text-xs sm:text-sm font-bold text-[#1C1917] mt-1">
                {internship.locationDetail}
              </p>
            </div>
            <div className="rounded-2xl bg-[#FAF6EE] border border-[#E7DFD1] p-3">
              <span className="text-[11px] font-semibold text-[#78716C]">Modalidad</span>
              <p className="text-xs sm:text-sm font-bold text-[#1C1917] mt-1">
                {getModalityLabel(internship.modality)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#FAF6EE] border border-[#E7DFD1] p-3">
              <span className="text-[11px] font-semibold text-[#78716C] flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#C2590A]" />
                Fecha límite
              </span>
              <p className="text-xs sm:text-sm font-bold text-[#1C1917] mt-1">
                {formatDeadline(internship.deadline)}
                {!isExpired && daysLeft >= 0 && daysLeft <= 7 ? ` (${daysLeft}d)` : ''}
              </p>
            </div>
          </div>

          {/* Stipend highlight if available */}
          {internship.stipend && (
            <div className="flex items-start gap-3 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-4">
              <Wallet className="w-5 h-5 text-[#047857] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[#065F46]">
                  Subvención / Beneficio económico
                </p>
                <p className="text-sm font-semibold text-[#1C1917] mt-0.5">{internship.stipend}</p>
              </div>
            </div>
          )}

          {/* Summary */}
          <section>
            <h2 className="font-display font-bold text-lg text-[#1C1917]">Resumen del puesto</h2>
            <p className="text-sm sm:text-base text-[#44403C] leading-relaxed mt-2">
              {internship.summary}
            </p>
          </section>

          {/* Responsibilities */}
          {internship.responsibilities.length > 0 && (
            <section>
              <h2 className="font-display font-bold text-lg text-[#1C1917]">
                Funciones principales
              </h2>
              <ul className="mt-3 space-y-2.5">
                {internship.responsibilities.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm sm:text-[15px] text-[#44403C]"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C2590A] mt-2 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Requirements */}
          {internship.requirements.length > 0 && (
            <section>
              <h2 className="font-display font-bold text-lg text-[#1C1917]">Requisitos</h2>
              <ul className="mt-3 space-y-2.5">
                {internship.requirements.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm sm:text-[15px] text-[#44403C]"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#047857] mt-0.5 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Benefits */}
          {internship.benefits.length > 0 && (
            <section>
              <h2 className="font-display font-bold text-lg text-[#1C1917]">Beneficios</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {internship.benefits.map((benefit, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center px-3 py-1.5 rounded-xl bg-[#FAF6EE] border border-[#E7DFD1] text-xs sm:text-sm font-medium text-[#1C1917]"
                  >
                    {benefit}
                  </span>
                ))}
              </div>
            </section>
          )}
        </article>

        {/* Sidebar CTA & Funnel Column */}
        <aside className="space-y-4 lg:sticky lg:top-22">
          <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-[#1C1917]">Postula directo</h2>
            <p className="text-xs sm:text-sm text-[#57534E]">
              Te llevamos directo al canal oficial de <strong>{internship.company}</strong>.
            </p>

            {/* Primary CTA + verified badge + disclaimer */}
            <div className="space-y-2.5">
              <a
                id="btn-apply-now"
                href={primaryApplyHref}
                target={internship.applyUrl ? '_blank' : undefined}
                rel={internship.applyUrl ? 'noopener noreferrer' : undefined}
                onClick={() =>
                  trackAnalyticsEvent({
                    eventType: 'apply_click',
                    internshipId: internship.id,
                    company: internship.shortName || internship.company,
                  })
                }
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#C2590A] hover:bg-[#A54907] text-white font-bold text-sm sm:text-base shadow-xs transition-colors"
              >
                <span>Postular ahora</span>
                <ExternalLink className="w-4 h-4" />
              </a>

              {internship.applyUrl && (
                <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[#047857]">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Enlace oficial verificado</span>
                </div>
              )}

              <p className="text-[11px] text-[#78716C] leading-relaxed text-center pt-0.5">
                ChambaPre no gestiona este proceso ni tiene afiliación con la empresa. Serás
                redirigido a la fuente externa. Si el enlace ya no funciona o deseas reportar un
                error,{' '}
                <a
                  href={buildContactMailto(`Reporte de convocatoria: ${internship.title} (${internship.company})`)}
                  className="font-semibold text-[#57534E] underline hover:text-[#C2590A]"
                >
                  contáctanos
                </a>
                .
              </p>

              <Link
                id="btn-analyze-cv-for-internship"
                to={`/analizador-cv?practica=${encodeURIComponent(internship.slug)}`}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#FAF6EE] hover:bg-[#FEF3C7] border border-[#D6C7B2] hover:border-[#C2590A] text-[#1C1917] font-bold text-xs sm:text-sm transition-colors"
              >
                <FileCheck2 className="w-4 h-4 text-[#C2590A] shrink-0" />
                <span>Analizar mi CV para esta práctica</span>
              </Link>

              <Link
                id="btn-prepare-interview"
                to={`/entrevistas?practica=${encodeURIComponent(internship.slug)}`}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-white hover:bg-[#FAF6EE] border border-[#E7DFD1] hover:border-[#1C1917] text-[#1C1917] font-bold text-xs sm:text-sm transition-colors"
              >
                <MessageSquare className="w-4 h-4 text-[#047857] shrink-0" />
                <span>Preparar entrevista</span>
              </Link>

              <button
                id="btn-save-internship"
                type="button"
                onClick={async () => {
                  const res = await toggleSaveInternship(internship);
                  if (res.limitReached) {
                    setSaveLimitReached(true);
                  } else {
                    setSaveLimitReached(false);
                  }
                }}
                className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl border font-bold text-xs sm:text-sm transition-colors ${
                  isInternshipSaved(internship.id, internship.slug)
                    ? 'bg-[#FEF3C7] border-[#FCD34D] text-[#92400E]'
                    : 'bg-white border-[#E7DFD1] text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                <Bookmark
                  className={`w-4 h-4 shrink-0 ${
                    isInternshipSaved(internship.id, internship.slug) ? 'fill-current' : ''
                  }`}
                />
                <span>
                  {isInternshipSaved(internship.id, internship.slug)
                    ? 'Guardada en Mi Chamba'
                    : 'Guardar en Mi Chamba'}
                </span>
              </button>

              {saveLimitReached && (
                <p className="text-[11px] font-semibold text-[#92400E] bg-[#FEF3C7] border border-[#FCD34D] rounded-xl px-3 py-2 text-center">
                  Límite de 5 guardadas en Plan Gratis.{' '}
                  <Link to="/planes" className="underline font-bold">
                    Activa Pase Postulante
                  </Link>{' '}
                  para guardar ilimitadas.
                </p>
              )}
            </div>

            {/* Email direct + 1-click copy */}
            {internship.applyEmail && (
              <div className="rounded-2xl bg-[#FAF6EE] border border-[#E7DFD1] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-[#78716C] flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5" />
                    Correo de postulación
                  </span>
                </div>
                <p
                  className="text-[11px] font-mono font-semibold text-[#1C1917] truncate"
                  title={internship.applyEmail}
                >
                  {internship.applyEmail}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    id="btn-copy-email"
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-white border border-[#D6C7B2] hover:border-[#1C1917] text-xs font-semibold text-[#1C1917] whitespace-nowrap transition-colors"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#047857] shrink-0" />
                        <span className="text-[#047857]">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                  {mailtoHref && (
                    <a
                      href={mailtoHref}
                      className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-[#1C1917] hover:bg-[#292524] text-xs font-semibold text-white whitespace-nowrap transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5 shrink-0" />
                      <span>Enviar mail</span>
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Share actions: Copy link + Share via WhatsApp */}
            <div className="pt-2 border-t border-[#F3ECE0] space-y-2">
              <button
                id="btn-copy-link"
                type="button"
                onClick={handleCopyLink}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-[#E7DFD1] bg-[#FFFDF8] hover:border-[#C2590A] text-xs font-semibold text-[#1C1917] transition-colors"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#047857] shrink-0" />
                    <span className="text-[#047857]">Copiado</span>
                  </>
                ) : (
                  <>
                    <Link2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Copiar enlace</span>
                  </>
                )}
              </button>

              <a
                id="btn-share-whatsapp"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] hover:bg-[#D1FAE5] text-xs font-semibold text-[#065F46] transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Compartir por WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Funnel mini-block */}
          <div className="rounded-3xl bg-[#FFFDF8] border border-[#E7DFD1] p-5 space-y-3.5">
            <div className="flex items-center gap-3">
              <Mascot size="md" loading="lazy" className="rounded-2xl shrink-0" />
              <div>
                <p className="font-display font-bold text-sm text-[#1C1917]">
                  ¿Llegaste desde Instagram?
                </p>
                <p className="text-xs text-[#57534E] mt-0.5">
                  Sigue a <strong>@chambapre.pe</strong> o activa alertas según tu carrera.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2">
              <a
                href="https://instagram.com/chambapre.pe"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1C1917] hover:bg-[#292524] text-white text-xs font-semibold transition-colors"
              >
                <InstagramIcon className="w-3.5 h-3.5" />
                Seguir a @chambapre.pe
              </a>
              <Link
                to="/alertas"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#92400E] text-xs font-semibold transition-colors"
              >
                <Bell className="w-3.5 h-3.5" />
                Recibir alertas de mi carrera
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
