import { useMemo, useState } from 'react';
import { BookOpen, Calculator, CheckCircle2, Clock, ShieldCheck, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Mascot } from '../components/Mascot';
import { usePageMeta } from '../hooks/usePageMeta';

const DL_1401_RIGHTS = [
  {
    title: 'Jornada máxima semanal',
    badge: '30h Pre / 48h Pro',
    detail:
      'Las prácticas preprofesionales no pueden exceder 6 horas diarias o 30 horas semanales. Las prácticas profesionales tienen un máximo de 8 horas diarias o 48 horas semanales.',
    icon: Clock,
  },
  {
    title: 'Media subvención cada 6 meses',
    badge: 'Adicional semestral',
    detail:
      'Por cada 6 meses de duración continua del convenio de prácticas, corresponde el pago de media (1/2) subvención económica adicional.',
    icon: Wallet,
  },
  {
    title: 'Descanso físico de 15 días al año',
    badge: 'Subvencionado',
    detail:
      'Si tu convenio dura más de 12 meses, tienes derecho a 15 días calendario de descanso físico subvencionado (vacaciones de practicante) o su pago proporcional al finalizar.',
    icon: CheckCircle2,
  },
  {
    title: 'Seguro médico FOLA / privado',
    badge: '100% cubierto',
    detail:
      'La empresa o entidad está obligada a cubrir un seguro de salud (FOLA en sector privado o cobertura equivalente en el Estado) durante toda la vigencia de tus prácticas.',
    icon: ShieldCheck,
  },
  {
    title: 'Subvención económica mínima',
    badge: 'Referencia RMV S/ 1,130',
    detail:
      'La subvención no puede ser inferior a la Remuneración Mínima Vital (S/ 1,130 en Perú) si cumples la jornada máxima; si trabajas menos horas, se calcula proporcionalmente.',
    icon: BookOpen,
  },
];

export function GuidePage() {
  const [practiceType, setPracticeType] = useState<'pre' | 'pro'>('pre');
  const [monthlyStipend, setMonthlyStipend] = useState<number>(1200);
  const [monthsWorked, setMonthsWorked] = useState<number>(6);

  usePageMeta({
    title: 'Guía y Calculadora D.L. 1401: Derechos del Practicante en Perú | ChambaPre',
    description:
      'Conoce tus derechos como practicante preprofesional y profesional en Perú (D.L. 1401): jornada máxima, media subvención cada 6 meses, 15 días de descanso, seguro FOLA y calculadora.',
    canonicalPath: '/guia-practicante',
    robots: 'index, follow',
  });

  const calc = useMemo(() => {
    const safeStipend = Math.max(0, Number(monthlyStipend) || 0);
    const safeMonths = Math.max(1, Math.min(36, Number(monthsWorked) || 1));

    const completedSemesters = Math.floor(safeMonths / 6);
    const halfStipendAmount = safeStipend * 0.5;
    const totalHalfStipends = completedSemesters * halfStipendAmount;

    const proportionalVacationDays = Number(((safeMonths / 12) * 15).toFixed(1));
    const proportionalVacationAmount = Number(((safeStipend / 30) * proportionalVacationDays).toFixed(2));

    const weeklyHours = practiceType === 'pre' ? 30 : 48;
    const monthlyHours = weeklyHours * 4.33;
    const hourlyRate = monthlyHours > 0 ? safeStipend / monthlyHours : 0;

    return {
      completedSemesters,
      halfStipendAmount,
      totalHalfStipends,
      proportionalVacationDays,
      proportionalVacationAmount,
      weeklyHours,
      hourlyRate,
    };
  }, [practiceType, monthlyStipend, monthsWorked]);

  return (
    <main className="max-w-5xl mx-auto px-3 sm:px-6 pt-6 sm:pt-10 space-y-8">
      {/* Hero */}
      <section className="surface-card rounded-3xl p-5 sm:p-8 bg-[#FFFDF8] flex flex-col-reverse md:flex-row items-center justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-[#047857] mb-2">
            Guía práctica • Normativa Perú (D.L. 1401 / Ley 28518)
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-4xl text-[#1C1917] tracking-tight leading-tight">
            Guía y Calculadora de Derechos del Practicante en Perú
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] mt-2.5 leading-relaxed">
            Todo lo que debes saber sobre tu jornada, seguro FOLA, descanso físico y media
            subvención cada 6 meses, más una calculadora rápida para estimar tus beneficios.
          </p>
        </div>
        <Mascot size="lg" className="shrink-0" />
      </section>

      {/* Interactive Calculator */}
      <section
        aria-label="Calculadora de beneficios del practicante"
        className="surface-card rounded-3xl p-6 sm:p-8 bg-white space-y-6"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] text-[#C2590A] flex items-center justify-center shrink-0">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-bold text-xl text-[#1C1917]">
              Calculadora de Beneficios (D.L. 1401)
            </h2>
            <p className="text-xs text-[#57534E]">
              Estimación referencial según tu modalidad, subvención y tiempo en la empresa.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <span className="block text-xs font-bold text-[#1C1917] mb-1.5">Tipo de práctica</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPracticeType('pre')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-colors ${
                  practiceType === 'pre'
                    ? 'bg-[#C2590A] text-white border-[#C2590A]'
                    : 'bg-[#FAF6EE] text-[#57534E] border-[#E7DFD1]'
                }`}
              >
                Pre (30h/sem)
              </button>
              <button
                type="button"
                onClick={() => setPracticeType('pro')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-colors ${
                  practiceType === 'pro'
                    ? 'bg-[#047857] text-white border-[#047857]'
                    : 'bg-[#FAF6EE] text-[#57534E] border-[#E7DFD1]'
                }`}
              >
                Pro (48h/sem)
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="calc-stipend" className="block text-xs font-bold text-[#1C1917] mb-1.5">
              Subvención mensual (S/)
            </label>
            <input
              id="calc-stipend"
              type="number"
              min={500}
              max={10000}
              step={50}
              value={monthlyStipend}
              onChange={(e) => setMonthlyStipend(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm font-bold text-[#1C1917]"
            />
          </div>

          <div>
            <label htmlFor="calc-months" className="block text-xs font-bold text-[#1C1917] mb-1.5">
              Meses en la empresa: <strong>{monthsWorked}</strong>
            </label>
            <input
              id="calc-months"
              type="range"
              min={1}
              max={24}
              value={monthsWorked}
              onChange={(e) => setMonthsWorked(Number(e.target.value))}
              className="w-full accent-[#C2590A] mt-2"
            />
            <div className="flex justify-between text-[11px] text-[#78716C]">
              <span>1 mes</span>
              <span>6m</span>
              <span>12m</span>
              <span>24m</span>
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-4">
            <p className="text-[11px] font-bold uppercase text-[#065F46]">
              Media subvención adicional
            </p>
            <p className="font-display font-extrabold text-2xl text-[#1C1917] mt-1">
              S/ {calc.totalHalfStipends.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
            </p>
            <p className="text-xs text-[#047857] mt-1">
              {calc.completedSemesters === 0
                ? `Al cumplir 6 meses recibirás S/ ${calc.halfStipendAmount.toFixed(2)}`
                : `${calc.completedSemesters} ${calc.completedSemesters === 1 ? 'semestre cumplido' : 'semestres cumplidos'} (S/ ${calc.halfStipendAmount.toFixed(2)} c/u)`}
            </p>
          </div>

          <div className="rounded-2xl bg-[#FEF3C7] border border-[#FCD34D] p-4">
            <p className="text-[11px] font-bold uppercase text-[#92400E]">
              Descanso físico proporcional
            </p>
            <p className="font-display font-extrabold text-2xl text-[#1C1917] mt-1">
              {calc.proportionalVacationDays} días
            </p>
            <p className="text-xs text-[#78350F] mt-1">
              Equivalente aprox.: S/{' '}
              {calc.proportionalVacationAmount.toLocaleString('es-PE', {
                minimumFractionDigits: 2,
              })}
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF6EE] border border-[#E7DFD1] p-4">
            <p className="text-[11px] font-bold uppercase text-[#57534E]">Valor estimado por hora</p>
            <p className="font-display font-extrabold text-2xl text-[#1C1917] mt-1">
              S/ {calc.hourlyRate.toFixed(2)} / h
            </p>
            <p className="text-xs text-[#78716C] mt-1">
              Calculado sobre jornada máxima de {calc.weeklyHours}h/semana
            </p>
          </div>
        </div>
      </section>

      {/* Rights Summary Cards */}
      <section className="space-y-4">
        <h2 className="font-display font-bold text-xl sm:text-2xl text-[#1C1917]">
          Resumen de tus 5 derechos clave en Perú
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DL_1401_RIGHTS.map((right) => {
            const Icon = right.icon;
            return (
              <article key={right.title} className="surface-card rounded-2xl p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#FAF6EE] border border-[#E7DFD1] flex items-center justify-center text-[#C2590A]">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="font-display font-bold text-base text-[#1C1917]">
                      {right.title}
                    </h3>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-[#FAF6EE] border border-[#E7DFD1] text-[11px] font-bold text-[#57534E] shrink-0">
                    {right.badge}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#44403C] leading-relaxed">{right.detail}</p>
              </article>
            );
          })}
        </div>

        <p className="text-xs text-[#78716C]">
          Nota informativa: Esta guía es referencial y no constituye asesoría legal individual. Para
          el sector privado aplica la Ley N.° 28518 (Modalidades Formativas) y para el sector
          público el Decreto Legislativo N.° 1401.
        </p>
      </section>

      {/* CTA */}
      <section className="rounded-3xl bg-[#1C1917] text-[#FFFDF8] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-lg sm:text-xl">
            ¿Listo para postular a tu próxima práctica?
          </h2>
          <p className="text-xs sm:text-sm text-[#D6D3D1] mt-1">
            Revisa convocatorias activas hoy o audita tu CV en Formato Harvard gratis.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link
            to="/"
            className="px-4 py-2.5 rounded-xl bg-[#C2590A] hover:bg-[#A54907] text-white text-xs sm:text-sm font-bold"
          >
            Ver convocatorias
          </Link>
          <Link
            to="/analizador-cv"
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold"
          >
            Analizar mi CV
          </Link>
        </div>
      </section>
    </main>
  );
}

export default GuidePage;
