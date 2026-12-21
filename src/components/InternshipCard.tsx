import { useState, type MouseEvent } from 'react';
import { ArrowUpRight, Bookmark, Building2, Calendar, Clock, MapPin, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePlan } from '../context/PlanContext';
import type { Internship } from '../types/internship';
import {
  formatDeadline,
  getDaysRemaining,
  getModalityLabel,
  getSectorLabel,
  getTypeLabel,
  isClosingSoon,
} from '../utils/formatters';

interface InternshipCardProps {
  internship: Internship;
  previewOnly?: boolean;
}

export function InternshipCard({ internship, previewOnly = false }: InternshipCardProps) {
  const { isInternshipSaved, toggleSaveInternship } = usePlan();
  const [limitNotice, setLimitNotice] = useState(false);

  const daysLeft = getDaysRemaining(internship.deadline);
  const isExpired = daysLeft < 0;
  const closingSoon = !isExpired && isClosingSoon(internship.deadline);
  const displayCompany = internship.shortName?.trim() || internship.company;
  const isSaved = !previewOnly && isInternshipSaved(internship.id, internship.slug);

  const handleBookmarkClick = async (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (previewOnly) return;
    const res = await toggleSaveInternship(internship);
    if (res.limitReached) {
      setLimitNotice(true);
      setTimeout(() => setLimitNotice(false), 3500);
    }
  };

  const cardBody = (
    <article
      className={`surface-card surface-card-hover rounded-2xl p-5 h-full flex flex-col justify-between relative ${
        isExpired ? 'opacity-80' : ''
      } ${internship.isFeatured ? 'ring-1 ring-[#F59E0B]/60 bg-[#FFFDF8]' : ''}`}
    >
      <div className="flex flex-col flex-1">
        {/* Featured B2B strip */}
        {internship.isFeatured && (
          <div className="mb-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] border border-[#FCD34D] text-[11px] font-extrabold text-[#92400E]">
              <Star className="w-3 h-3 fill-[#D97706] text-[#D97706]" />
              Destacada
            </span>
          </div>
        )}

        {/* Top row: Company avatar + tags + bookmark */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-display font-extrabold text-sm tracking-tight shrink-0 shadow-xs"
              style={{ backgroundColor: internship.companyAccent || '#047857' }}
              aria-hidden="true"
            >
              {internship.companyInitials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#44403C] truncate" title={internship.company}>
                {displayCompany}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                    internship.type === 'pre'
                      ? 'bg-[#FEF3C7] text-[#92400E]'
                      : 'bg-[#D1FAE5] text-[#065F46]'
                  }`}
                >
                  {getTypeLabel(internship.type, true)}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#78716C]">
                  <Building2 className="w-3 h-3 shrink-0" />
                  {getSectorLabel(internship.sector).replace('Sector ', '')}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isExpired ? (
              <span className="inline-flex items-center px-2 py-1 rounded-lg bg-[#F3ECE0] text-[#78716C] border border-[#E7DFD1] text-[11px] font-bold">
                Cerrada
              </span>
            ) : closingSoon ? (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] text-[11px] font-bold">
                <Clock className="w-3 h-3 shrink-0" />
                Cierra pronto
              </span>
            ) : null}

            {!previewOnly && (
              <button
                type="button"
                onClick={handleBookmarkClick}
                aria-label={isSaved ? 'Quitar de Mi Chamba' : 'Guardar en Mi Chamba'}
                title={isSaved ? 'Guardada en Mi Chamba' : 'Guardar en Mi Chamba'}
                className={`p-1.5 rounded-lg border transition-colors ${
                  isSaved
                    ? 'bg-[#FEF3C7] border-[#FCD34D] text-[#C2590A]'
                    : 'bg-[#FAF6EE] border-[#E7DFD1] text-[#78716C] hover:text-[#1C1917] hover:border-[#D6C7B2]'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {limitNotice && (
          <p className="mt-2 text-[11px] font-semibold text-[#92400E] bg-[#FEF3C7] border border-[#FCD34D] rounded-lg px-2.5 py-1.5">
            Límite de 5 guardadas en Plan Gratis. Activa el Pase Postulante en /planes para ilimitadas.
          </p>
        )}

        {/* Title */}
        <h2 className="font-display font-bold text-[#1C1917] text-[17px] leading-snug mt-3.5 group-hover:text-[#C2590A] transition-colors line-clamp-2">
          {internship.title}
        </h2>

        {/* Area */}
        <p className="text-xs font-medium text-[#78716C] mt-1.5">{internship.area}</p>

        {/* Metadata pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF6EE] border border-[#E7DFD1] font-medium">
            {getModalityLabel(internship.modality)}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF6EE] border border-[#E7DFD1] font-medium max-w-full truncate">
            <MapPin className="w-3.5 h-3.5 text-[#C2590A] shrink-0" />
            <span className="truncate">{internship.locationDetail}</span>
          </span>
        </div>

        {internship.sector === 'publico' && internship.stipend && (
          <p className="mt-3 text-xs font-semibold text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg px-2.5 py-1.5">
            Subvención: {internship.stipend}
          </p>
        )}
      </div>

      {/* Footer row — pinned uniformly to bottom */}
      <div className="mt-5 pt-3.5 border-t border-[#F3ECE0] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs text-[#57534E] min-w-0">
          <Calendar className="w-3.5 h-3.5 text-[#78716C] shrink-0" />
          <span className="truncate">
            {isExpired ? 'Cerró' : 'Hasta'}{' '}
            <strong className="text-[#1C1917]">{formatDeadline(internship.deadline)}</strong>
            {!isExpired && daysLeft >= 0 && daysLeft <= 7 && (
              <span className="text-[#78716C]"> ({daysLeft === 0 ? 'hoy' : `${daysLeft}d`})</span>
            )}
          </span>
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#C2590A] group-hover:translate-x-0.5 transition-transform shrink-0 whitespace-nowrap">
          Ver detalle
          <ArrowUpRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </article>
  );

  if (previewOnly) {
    return <div className="group h-full">{cardBody}</div>;
  }

  return (
    <Link
      to={`/practica/${internship.slug}`}
      className="group flex flex-col h-full focus:outline-none"
    >
      {cardBody}
    </Link>
  );
}
