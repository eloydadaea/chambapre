import { forwardRef } from 'react';
import { CompanyLogo } from './CompanyLogo';
import type { Internship } from '../types/internship';
import {
  formatDeadline,
  getModalityLabel,
  getSectorLabel,
  getTypeLabel,
  isClosingSoon,
} from '../utils/formatters';

interface CoverSlideProps {
  title: string;
  subtitle: string;
  count: number;
}

export const CoverSlide = forwardRef<HTMLDivElement, CoverSlideProps>(
  ({ title, subtitle, count }, ref) => {
    return (
      <div
        ref={ref}
        style={{ width: 1080, height: 1350, fontFamily: '"Plus Jakarta Sans", Inter, sans-serif' }}
        className="bg-[#FAF6EE] text-[#1C1917] p-[76px] flex flex-col justify-between relative overflow-hidden"
      >
        {/* Subtle warm geometric accents (no purple) */}
        <div
          className="absolute -top-28 -right-28 w-[420px] h-[420px] rounded-full opacity-40 pointer-events-none"
          style={{ backgroundColor: '#FDE68A' }}
        />
        <div
          className="absolute -bottom-32 -left-24 w-[380px] h-[380px] rounded-full opacity-35 pointer-events-none"
          style={{ backgroundColor: '#A7F3D0' }}
        />

        {/* Top Bar */}
        <div className="flex items-center justify-between relative z-10">
          <div className="inline-flex items-center gap-3 px-6 py-3 rounded-2xl bg-[#1C1917] text-[#FFFDF8]">
            <span className="text-[28px] font-extrabold tracking-tight">
              Chamba<span className="text-[#FBBF24]">Pre</span>
            </span>
          </div>
          <span className="text-[26px] font-bold text-[#57534E]">@chambapre.pe</span>
        </div>

        {/* Center Main Content */}
        <div className="relative z-10 my-auto flex flex-col items-start">
          <div className="inline-flex items-center gap-3 px-6 py-2.5 rounded-full bg-[#D1FAE5] text-[#065F46] text-[24px] font-bold mb-8">
            <span>PERÚ • {count} {count === 1 ? 'VACANTE ACTIVA' : 'VACANTES ACTIVAS'}</span>
          </div>

          <h2 className="text-[76px] font-extrabold leading-[1.08] tracking-tight text-[#1C1917] max-w-[920px]">
            {title}
          </h2>

          <p className="text-[32px] font-medium text-[#57534E] mt-7 max-w-[820px] leading-snug">
            {subtitle}
          </p>

          {/* Mascot Highlight Card */}
          <div className="mt-12 w-full rounded-[36px] bg-[#FFFDF8] border-2 border-[#E7DFD1] p-8 flex items-center gap-8 shadow-sm">
            <img
              src="/mascot-llama.png"
              alt="Mascota ChambaPre"
              className="w-[210px] h-[210px] rounded-[28px] object-cover border-2 border-[#E7DFD1] shrink-0"
            />
            <div className="space-y-3">
              <p className="text-[26px] font-bold uppercase tracking-wider text-[#C2590A]">
                Curado para ti
              </p>
              <p className="text-[32px] font-bold text-[#1C1917] leading-snug">
                Empresas top y sector público con link directo de postulación.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="relative z-10 flex items-center justify-between pt-8 border-t-2 border-[#E7DFD1]">
          <span className="text-[26px] font-bold text-[#57534E]">
            Prácticas Pre y Pro • Perú
          </span>
          <span className="inline-flex items-center gap-3 px-7 py-3.5 rounded-2xl bg-[#C2590A] text-white text-[26px] font-extrabold">
            Desliza para ver →
          </span>
        </div>
      </div>
    );
  }
);
CoverSlide.displayName = 'CoverSlide';

interface InternshipSlideProps {
  internship: Internship;
  index: number;
  total: number;
}

export const InternshipSlide = forwardRef<HTMLDivElement, InternshipSlideProps>(
  ({ internship, index, total }, ref) => {
    const closingSoon = isClosingSoon(internship.deadline);
    const shortRequirements = internship.requirements.slice(0, 3);

    return (
      <div
        ref={ref}
        style={{ width: 1080, height: 1350, fontFamily: '"Plus Jakarta Sans", Inter, sans-serif' }}
        className="bg-[#FAF6EE] text-[#1C1917] p-[72px] flex flex-col justify-between relative overflow-hidden"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="px-5 py-2 rounded-xl bg-[#1C1917] text-[#FFFDF8] text-[24px] font-extrabold">
              {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </span>
            <span
              className={`px-5 py-2 rounded-xl text-[24px] font-extrabold ${
                internship.type === 'pre'
                  ? 'bg-[#FEF3C7] text-[#92400E]'
                  : 'bg-[#D1FAE5] text-[#065F46]'
              }`}
            >
              {getTypeLabel(internship.type)}
            </span>
          </div>
          <span className="text-[24px] font-bold text-[#78716C]">@chambapre.pe</span>
        </div>

        {/* Main Card */}
        <div className="bg-white border-2 border-[#E7DFD1] rounded-[40px] p-[56px] my-auto shadow-sm flex flex-col justify-between">
          {/* Company Header */}
          <div className="flex items-center gap-6">
            <CompanyLogo
              companyName={internship.company}
              applyUrl={internship.applyUrl}
              logoUrl={internship.logoUrl}
              initials={internship.companyInitials}
              accentColor={internship.companyAccent}
              size="ig"
            />
            <div>
              <p className="text-[32px] font-extrabold text-[#1C1917] leading-tight">
                {internship.company}
              </p>
              <p className="text-[24px] font-semibold text-[#78716C] mt-1">
                {getSectorLabel(internship.sector)}
              </p>
            </div>
          </div>

          {/* Role Title */}
          <h2 className="text-[52px] font-extrabold text-[#1C1917] leading-[1.12] tracking-tight mt-9">
            {internship.title}
          </h2>

          {/* Chips Row */}
          <div className="flex flex-wrap gap-3.5 mt-8">
            <span className="px-5 py-2.5 rounded-2xl bg-[#FAF6EE] border-2 border-[#E7DFD1] text-[24px] font-bold text-[#1C1917]">
              {internship.area}
            </span>
            <span className="px-5 py-2.5 rounded-2xl bg-[#FAF6EE] border-2 border-[#E7DFD1] text-[24px] font-bold text-[#1C1917]">
              {getModalityLabel(internship.modality)}
            </span>
            <span className="px-5 py-2.5 rounded-2xl bg-[#FAF6EE] border-2 border-[#E7DFD1] text-[24px] font-bold text-[#1C1917]">
              {internship.locationDetail}
            </span>
          </div>

          {/* Requirements */}
          <div className="mt-10 pt-8 border-t-2 border-[#F3ECE0]">
            <p className="text-[22px] font-extrabold uppercase tracking-wider text-[#047857] mb-5">
              Requisitos clave
            </p>
            <ul className="space-y-4">
              {shortRequirements.map((req, idx) => (
                <li key={idx} className="flex items-start gap-4 text-[26px] font-medium text-[#44403C] leading-snug">
                  <span className="w-3.5 h-3.5 rounded-full bg-[#C2590A] mt-3 shrink-0" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Deadline Footer inside Card */}
          <div
            className={`mt-10 rounded-[24px] px-7 py-5 flex items-center justify-between ${
              closingSoon
                ? 'bg-[#FEF2F2] border-2 border-[#FECACA]'
                : 'bg-[#FAF6EE] border-2 border-[#E7DFD1]'
            }`}
          >
            <span className="text-[24px] font-bold text-[#57534E]">Fecha límite</span>
            <div className="flex items-center gap-3">
              {closingSoon && (
                <span className="px-4 py-1 rounded-xl bg-[#B91C1C] text-white text-[20px] font-extrabold">
                  CIERRA PRONTO
                </span>
              )}
              <span className="text-[28px] font-extrabold text-[#1C1917]">
                {formatDeadline(internship.deadline)}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Strip */}
        <div className="flex items-center justify-between text-[24px] font-bold text-[#57534E]">
          <span>Link de postulación en el cierre</span>
          <span className="text-[#C2590A]">ChambaPre Perú →</span>
        </div>
      </div>
    );
  }
);
InternshipSlide.displayName = 'InternshipSlide';

interface ClosingSlideProps {
  keyword: string;
}

export const ClosingSlide = forwardRef<HTMLDivElement, ClosingSlideProps>(({ keyword }, ref) => {
  const cleanKeyword = (keyword.trim() || 'CHAMBA').toUpperCase();

  return (
    <div
      ref={ref}
      style={{ width: 1080, height: 1350, fontFamily: '"Plus Jakarta Sans", Inter, sans-serif' }}
      className="bg-[#1C1917] text-[#FFFDF8] p-[76px] flex flex-col justify-between relative overflow-hidden"
    >
      {/* Warm Accent Glow */}
      <div
        className="absolute -top-32 -right-32 w-[460px] h-[460px] rounded-full opacity-20 pointer-events-none"
        style={{ backgroundColor: '#D97706' }}
      />
      <div
        className="absolute -bottom-32 -left-32 w-[420px] h-[420px] rounded-full opacity-20 pointer-events-none"
        style={{ backgroundColor: '#047857' }}
      />

      {/* Top */}
      <div className="flex items-center justify-between relative z-10">
        <span className="text-[30px] font-extrabold">
          Chamba<span className="text-[#FBBF24]">Pre</span>
        </span>
        <span className="px-5 py-2 rounded-xl bg-white/10 text-[#FAF6EE] text-[24px] font-bold">
          @chambapre.pe
        </span>
      </div>

      {/* Main CTA */}
      <div className="relative z-10 my-auto flex flex-col items-center text-center">
        <img
          src="/mascot-llama.png"
          alt="Mascota ChambaPre"
          className="w-[240px] h-[240px] rounded-[36px] object-cover border-4 border-[#FAF6EE] mb-10"
        />

        <span className="px-6 py-2.5 rounded-full bg-[#047857] text-white text-[24px] font-extrabold uppercase tracking-wider mb-7">
          Envío automático por DM
        </span>

        <h2 className="text-[72px] font-extrabold leading-[1.08] tracking-tight max-w-[900px]">
          Comenta <span className="text-[#FBBF24]">“{cleanKeyword}”</span> y te enviamos el link directo
        </h2>

        <p className="text-[30px] text-[#D6D3D1] mt-7 max-w-[800px] leading-snug">
          Recibirás el enlace exacto a cada convocatoria en nuestra web para postular en 1 clic.
        </p>

        <div className="mt-12 grid grid-cols-3 gap-5 w-full">
          {[
            { step: '01', text: `Comenta "${cleanKeyword}"` },
            { step: '02', text: 'Abre tu bandeja de DM' },
            { step: '03', text: 'Postula directo hoy' },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-[26px] bg-white/10 border border-white/15 p-6 text-left"
            >
              <span className="text-[24px] font-extrabold text-[#FBBF24]">{item.step}</span>
              <p className="text-[26px] font-bold text-[#FFFDF8] mt-2 leading-tight">
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom */}
      <div className="relative z-10 flex items-center justify-between pt-8 border-t border-white/15 text-[24px] font-semibold text-[#D6D3D1]">
        <span>Guarda y comparte con tu promo</span>
        <span className="text-[#FBBF24] font-extrabold">Sigue a @chambapre.pe</span>
      </div>
    </div>
  );
});
ClosingSlide.displayName = 'ClosingSlide';
