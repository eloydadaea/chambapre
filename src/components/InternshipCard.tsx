import { ArrowUpRight, Building2, Calendar, Clock, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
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
  const closingSoon = isClosingSoon(internship.deadline);
  const daysLeft = getDaysRemaining(internship.deadline);

  const cardBody = (
    <article className="surface-card surface-card-hover rounded-2xl p-5 flex flex-col justify-between h-full">
      <div>
        {/* Top row: Company avatar + tags */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-display font-extrabold text-sm tracking-tight shrink-0 shadow-xs"
              style={{ backgroundColor: internship.companyAccent || '#047857' }}
              aria-hidden="true"
            >
              {internship.companyInitials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#57534E] truncate">{internship.company}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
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
                  <Building2 className="w-3 h-3" />
                  {getSectorLabel(internship.sector).replace('Sector ', '')}
                </span>
              </div>
            </div>
          </div>

          {closingSoon && (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] text-[11px] font-bold shrink-0">
              <Clock className="w-3 h-3" />
              Cierra pronto
            </span>
          )}
        </div>

        {/* Title */}
        <h2 className="font-display font-bold text-[#1C1917] text-[17px] leading-snug mt-3.5 group-hover:text-[#C2590A] transition-colors line-clamp-2">
          {internship.title}
        </h2>

        {/* Area pill */}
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

      {/* Footer row */}
      <div className="mt-5 pt-3.5 border-t border-[#F3ECE0] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs text-[#57534E]">
          <Calendar className="w-3.5 h-3.5 text-[#78716C]" />
          <span>
            Hasta <strong className="text-[#1C1917]">{formatDeadline(internship.deadline)}</strong>
            {daysLeft >= 0 && daysLeft <= 7 && (
              <span className="text-[#78716C]"> ({daysLeft === 0 ? 'hoy' : `${daysLeft}d`})</span>
            )}
          </span>
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#C2590A] group-hover:translate-x-0.5 transition-transform shrink-0">
          Ver detalle
          <ArrowUpRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </article>
  );

  if (previewOnly) {
    return <div className="group">{cardBody}</div>;
  }

  return (
    <Link to={`/practica/${internship.slug}`} className="group block h-full focus:outline-none">
      {cardBody}
    </Link>
  );
}
