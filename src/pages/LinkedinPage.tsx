import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Crown,
  Globe,
  Lock,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Mascot } from '../components/Mascot';
import { usePlan } from '../context/PlanContext';
import { usePageMeta } from '../hooks/usePageMeta';

const LINKEDIN_CHECKLIST = [
  {
    id: 'photo',
    section: 'Foto y Portada',
    label: 'Foto clara con fondo neutro, buena iluminación y expresión cercana (sin selfies recortadas).',
  },
  {
    id: 'banner',
    section: 'Foto y Portada',
    label: 'Portada limpia relacionada con tu carrera o industria objetivo (sin saturación de texto).',
  },
  {
    id: 'headline',
    section: 'Titular',
    label: 'Titular con fórmula: Rol/Carrera + Especialidad + 2–3 herramientas clave (evita solo "Estudiante en...").',
  },
  {
    id: 'url',
    section: 'Titular',
    label: 'URL personalizada limpia (linkedin.com/in/nombre-apellido) sin números aleatorios.',
  },
  {
    id: 'about',
    section: 'Acerca de',
    label: 'Resumen de 2–3 párrafos cortos en primera persona: quién eres, qué proyectos/logros tienes y qué práctica buscas.',
  },
  {
    id: 'exp',
    section: 'Experiencia y Proyectos',
    label: 'Experiencias, voluntariados o proyectos universitarios con 2–3 viñetas orientadas a resultados medibles.',
  },
  {
    id: 'skills',
    section: 'Aptitudes',
    label: 'Al menos 8 habilidades técnicas y de negocio alineadas a las convocatorias que buscas en Perú.',
  },
];

interface LinkedinResult {
  engine: 'ai' | 'local';
  headlines: string[];
  about: string;
  recommendedSkills: string[];
}

function optimizeLinkedinLocally(
  profileText: string,
  targetRole: string,
  language: 'es' | 'en'
): LinkedinResult {
  const role = targetRole.trim() || (language === 'en' ? 'Business & Data Intern' : 'Practicante Preprofesional');
  const detectedSkills = ['Excel', 'SQL', 'Power BI', 'Python', 'Figma', 'React', 'SAP', 'Inglés']
    .filter((skill) => profileText.toLowerCase().includes(skill.toLowerCase()));

  const topSkills =
    detectedSkills.length >= 2
      ? detectedSkills.slice(0, 4)
      : ['Excel Avanzado', 'Análisis de Datos', 'Trabajo en Equipo', 'Gestión de Proyectos'];

  if (language === 'en') {
    return {
      engine: 'local',
      headlines: [
        `${role} | ${topSkills.slice(0, 3).join(' • ')} | University Student in Peru`,
        `Aspiring ${role} focused on measurable impact & analytics | ${topSkills.slice(0, 2).join(' & ')}`,
        `${role} Candidate | Turning academic & hands-on projects into business value | ${topSkills[0]}`,
      ],
      about: `I am a motivated university student in Peru focused on growing as a ${role}. Through academic projects and extracurricular initiatives, I have built hands-on experience with ${topSkills.join(', ')}.\n\nI enjoy solving structured problems, organizing data clearly, and collaborating with cross-functional teams to deliver practical results.\n\nCurrently open to internship opportunities in Peru (hybrid or remote). Feel free to connect or message me!`,
      recommendedSkills: Array.from(
        new Set([...topSkills, 'Problem Solving', 'Data Analysis', 'Communication', 'Agile / Scrum'])
      ).slice(0, 10),
    };
  }

  return {
    engine: 'local',
    headlines: [
      `${role} | ${topSkills.slice(0, 3).join(' • ')} | Estudiante universitario en Perú`,
      `En búsqueda de ${role} | Enfoque analítico y resultados medibles | ${topSkills.slice(0, 2).join(' & ')}`,
      `${role} | Proyectos en ${topSkills.slice(0, 3).join(', ')} | Listo para aportar desde el día 1`,
    ],
    about: `Estudiante universitario en Perú con fuerte interés en desarrollarme como ${role}. A lo largo de mi formación y proyectos académicos he fortalecido mis habilidades en ${topSkills.join(', ')}.\n\nMe caracteriza el enfoque práctico para estructurar información, automatizar tareas repetitivas y trabajar en equipo cumpliendo plazos exigentes.\n\nActualmente estoy en búsqueda de prácticas preprofesionales o profesionales en Perú. ¡Conectemos!`,
    recommendedSkills: Array.from(
      new Set([
        ...topSkills,
        'Análisis de Datos',
        'Resolución de Problemas',
        'Comunicación Efectiva',
        'Gestión del Tiempo',
        'Trabajo en Equipo',
      ])
    ).slice(0, 10),
  };
}

export function LinkedinPage() {
  const { isPro } = usePlan();
  const [checkedIds, setCheckedIds] = useState<string[]>(['photo', 'url']);
  const [profileText, setProfileText] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [language, setLanguage] = useState<'es' | 'en'>('es');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<LinkedinResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  usePageMeta({
    title: 'Optimizador de LinkedIn para Prácticas en Perú | ChambaPre',
    description:
      'Mejora tu perfil de LinkedIn para conseguir prácticas en Perú: checklist gratuito interactivo y generador Pro de titulares, Acerca de (ES/EN) y aptitudes clave.',
    canonicalPath: '/linkedin',
    robots: 'index, follow',
  });

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const completionPct = Math.round((checkedIds.length / LINKEDIN_CHECKLIST.length) * 100);

  const handleOptimize = async () => {
    if (!isPro || profileText.trim().length < 30) return;
    setLoading(true);
    try {
      const res = await fetch('/api/optimize-linkedin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileText: profileText.trim(), targetRole, language }),
      });
      if (res.ok) {
        const data = (await res.json()) as LinkedinResult;
        if (data && Array.isArray(data.headlines)) {
          setResult({ ...data, engine: 'ai' });
          return;
        }
      }
    } catch {
      // fallback below
    } finally {
      setLoading(false);
    }

    setResult(optimizeLinkedinLocally(profileText, targetRole, language));
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-3 sm:px-6 pt-6 sm:pt-10 space-y-6">
      {/* Hero */}
      <section className="surface-card rounded-3xl p-5 sm:p-8 bg-[#FFFDF8] flex flex-col-reverse md:flex-row items-center justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-[#047857] mb-2">
            Marca personal universitaria • ChambaPre
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-4xl text-[#1C1917] tracking-tight leading-tight">
            Optimizador de LinkedIn para destacar ante reclutadores
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] mt-2">
            Audita tu perfil gratis con nuestro checklist interactivo y genera titulares y un{' '}
            <em>Acerca de</em> profesional en español o inglés con tu Pase Postulante.
          </p>
        </div>
        <Mascot size="lg" className="shrink-0" />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Free Interactive Checklist */}
        <section className="lg:col-span-5 surface-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase text-[#047857]">Gratis</span>
              <h2 className="font-display font-bold text-lg text-[#1C1917]">
                Checklist de perfil
              </h2>
            </div>
            <span className="font-display font-extrabold text-lg text-[#C2590A]">
              {completionPct}%
            </span>
          </div>

          <div className="w-full h-2 rounded-full bg-[#EFE7DA] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#047857] transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>

          <div className="space-y-2.5">
            {LINKEDIN_CHECKLIST.map((item) => {
              const checked = checkedIds.includes(item.id);
              return (
                <label
                  key={item.id}
                  className={`flex items-start gap-2.5 p-3 rounded-2xl border cursor-pointer transition-colors ${
                    checked
                      ? 'bg-[#ECFDF5]/70 border-[#A7F3D0]'
                      : 'bg-[#FFFDF8] border-[#E7DFD1] hover:border-[#D6C7B2]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCheck(item.id)}
                    className="mt-0.5 accent-[#047857]"
                  />
                  <div className="text-xs leading-relaxed">
                    <span className="font-bold text-[#1C1917] block">{item.section}</span>
                    <span className="text-[#57534E]">{item.label}</span>
                  </div>
                </label>
              );
            })}
          </div>
        </section>

        {/* Right: Pro AI LinkedIn Optimizer */}
        <section className="lg:col-span-7 surface-card rounded-3xl p-5 sm:p-6 space-y-4 bg-[#FFFDF8]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase text-[#C2590A]">
                <Crown className="w-3 h-3" /> Pase Postulante (Pro)
              </span>
              <h2 className="font-display font-bold text-lg text-[#1C1917]">
                Generador de Titular y Acerca de con IA
              </h2>
            </div>

            <div className="inline-flex p-1 rounded-xl bg-[#FAF6EE] border border-[#E7DFD1]">
              <button
                type="button"
                onClick={() => setLanguage('es')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold ${
                  language === 'es' ? 'bg-[#1C1917] text-white' : 'text-[#57534E]'
                }`}
              >
                <Globe className="w-3 h-3" />
                Español
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold ${
                  language === 'en' ? 'bg-[#1C1917] text-white' : 'text-[#57534E]'
                }`}
              >
                English
              </button>
            </div>
          </div>

          {!isPro ? (
            <div className="rounded-2xl bg-[#FAF6EE] border border-[#E7DFD1] p-6 text-center space-y-3">
              <Lock className="w-8 h-8 text-[#C2590A] mx-auto" />
              <h3 className="font-display font-bold text-lg text-[#1C1917]">
                Desbloquea el Optimizador de LinkedIn con IA
              </h3>
              <p className="text-xs sm:text-sm text-[#57534E] max-w-md mx-auto">
                Pega tu CV o perfil actual y recibe <strong>3 opciones de titular</strong>, un
                resumen <strong>Acerca de</strong> en español o inglés y tu lista de aptitudes clave.
              </p>
              <Link
                to="/planes"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#C2590A] hover:bg-[#A54907] text-white text-sm font-bold"
              >
                <Crown className="w-4 h-4" />
                Activar Pase Postulante
              </Link>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-bold text-[#1C1917] mb-1">
                  Puesto o área objetivo (opcional)
                </label>
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="Ej. Practicante Preprofesional de Ingeniería de Datos"
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#D6C7B2] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1C1917] mb-1">
                  Pega tu perfil actual de LinkedIn o el texto de tu CV
                </label>
                <textarea
                  rows={6}
                  value={profileText}
                  onChange={(e) => setProfileText(e.target.value)}
                  placeholder="Pega aquí tu carrera, ciclo, proyectos, herramientas y experiencia..."
                  className="w-full p-3.5 rounded-2xl bg-white border border-[#D6C7B2] text-sm focus:outline-none focus:border-[#C2590A]"
                />
              </div>

              <button
                type="button"
                disabled={loading || profileText.trim().length < 30}
                onClick={handleOptimize}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-2xl bg-[#C2590A] hover:bg-[#A54907] disabled:opacity-50 text-white text-sm font-bold transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                {loading ? 'Optimizando tu perfil...' : 'Generar titulares y Acerca de'}
              </button>

              {result && (
                <div className="pt-4 border-t border-[#E7DFD1] space-y-5">
                  <div className="flex justify-end">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#FAF6EE] border border-[#E7DFD1] text-[#57534E]">
                      {result.engine === 'ai' ? (
                        <>
                          <Sparkles className="w-3 h-3 text-[#047857]" /> Generado con IA
                        </>
                      ) : (
                        <>
                          <Cpu className="w-3 h-3 text-[#C2590A]" /> Optimización rápida local
                        </>
                      )}
                    </span>
                  </div>

                  {/* 3 Headlines */}
                  <div className="space-y-2.5">
                    <h3 className="font-display font-bold text-sm uppercase tracking-wide text-[#047857]">
                      3 Opciones de Titular
                    </h3>
                    {result.headlines.map((headline, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl bg-white border border-[#E7DFD1] p-3.5 flex items-start justify-between gap-3"
                      >
                        <p className="text-xs sm:text-sm font-semibold text-[#1C1917]">{headline}</p>
                        <button
                          type="button"
                          onClick={() => handleCopy(`h-${idx}`, headline)}
                          className="shrink-0 p-1.5 rounded-lg bg-[#FAF6EE] hover:bg-[#F3ECE0] text-[#1C1917]"
                          title="Copiar titular"
                        >
                          {copiedKey === `h-${idx}` ? (
                            <Check className="w-3.5 h-3.5 text-[#047857]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* About */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display font-bold text-sm uppercase tracking-wide text-[#047857]">
                        Sección &ldquo;Acerca de&rdquo; ({language === 'en' ? 'English' : 'Español'})
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleCopy('about', result.about)}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#1C1917] text-white text-xs font-bold"
                      >
                        {copiedKey === 'about' ? (
                          <>
                            <Check className="w-3 h-3 text-[#34D399]" /> Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> Copiar
                          </>
                        )}
                      </button>
                    </div>
                    <textarea
                      readOnly
                      rows={6}
                      value={result.about}
                      className="w-full p-3.5 rounded-2xl bg-white border border-[#E7DFD1] text-xs sm:text-sm text-[#1C1917] leading-relaxed"
                    />
                  </div>

                  {/* Recommended Skills */}
                  <div className="space-y-2">
                    <h3 className="font-display font-bold text-sm uppercase tracking-wide text-[#047857]">
                      Aptitudes recomendadas
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {result.recommendedSkills.map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-semibold text-[#065F46]"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}

export default LinkedinPage;
