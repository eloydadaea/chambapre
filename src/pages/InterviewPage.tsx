import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Crown,
  Lock,
  MessageSquare,
  Send,
  Sparkles,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Mascot } from '../components/Mascot';
import { usePlan } from '../context/PlanContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { getInternships } from '../services/internshipService';
import type { Internship } from '../types/internship';
import { getDaysRemaining } from '../utils/formatters';

interface HrQuestion {
  id: string;
  question: string;
  category: string;
  guide: string;
  tip: string;
}

const PERU_HR_QUESTIONS: HrQuestion[] = [
  {
    id: 'q1',
    question: 'Cuéntame sobre ti y por qué elegiste tu carrera.',
    category: 'Presentación (90 seg)',
    guide:
      'Usa la fórmula Presente – Pasado – Futuro: tu ciclo y universidad, 1 proyecto o experiencia relevante y por qué te entusiasma el área del puesto.',
    tip: 'Evita recitar tu edad o colegio; concéntrate en tu perfil académico y metas profesionales.',
  },
  {
    id: 'q2',
    question: '¿Por qué quieres hacer tus prácticas en esta empresa o entidad?',
    category: 'Motivación',
    guide:
      'Menciona 1 dato real de la organización (producto, cultura, proyecto reciente o rol en el país) y conéctalo con lo que buscas aprender y aportar.',
    tip: 'Nunca digas solo "porque es una empresa grande"; demuestra que investigaste 10 minutos antes.',
  },
  {
    id: 'q3',
    question: 'Cuéntame de un reto en un proyecto universitario y cómo lo resolviste.',
    category: 'Método STAR',
    guide:
      'Describe brevemente Situación, Tarea, Acción concreta tuya (en primera persona) y Resultado medible (nota, tiempo ahorrado, entrega exitosa).',
    tip: 'Si fue en grupo, deja claro cuál fue TU aporte específico sin hablar mal de tus compañeros.',
  },
  {
    id: 'q4',
    question: '¿Cuál consideras que es tu principal oportunidad de mejora o debilidad?',
    category: 'Autoconocimiento',
    guide:
      'Elige una debilidad real pero manejable (ej. perfeccionismo en entregas o hablar en público) y explica qué acción concreta estás tomando hoy para mejorarla.',
    tip: 'Evita clichés falsos como "soy demasiado trabajador".',
  },
  {
    id: 'q5',
    question: '¿Cómo manejas tus clases universitarias junto con las 30 horas de prácticas?',
    category: 'Organización',
    guide:
      'Explica tu horario real (clases en la noche/mañana), tu método de organización (calendario, bloques de estudio) y tu disponibilidad para coordinar en época de exámenes.',
    tip: 'En Perú las empresas valoran mucho transparencia sobre tu horario desde el primer filtro.',
  },
  {
    id: 'q6',
    question: '¿Cuál es tu nivel real de Excel / herramientas pedidas en la convocatoria?',
    category: 'Filtro técnico',
    guide:
      'Sé honesto y da ejemplos concretos: "Uso tablas dinámicas, BUSCARX y dashboards en Power BI en proyectos de cursos".',
    tip: 'Nunca exageres tu nivel; es muy común que te tomen una prueba práctica corta de 15 minutos.',
  },
  {
    id: 'q7',
    question: '¿Cuáles son tus expectativas de subvención económica?',
    category: 'Condiciones',
    guide:
      'Para prácticas preprofesionales en Perú la referencia legal mínima es la RMV (S/ 1,130), y en empresas medianas/grandes oscila entre S/ 1,130 y S/ 1,600+. Responde un rango flexible alineado al mercado.',
    tip: 'En el sector público (D.L. 1401) la subvención ya viene fijada en las bases.',
  },
  {
    id: 'q8',
    question: '¿Tienes alguna pregunta para nosotros?',
    category: 'Cierre',
    guide:
      'Siempre haz 1 o 2 preguntas inteligentes: "¿Cómo sería un día típico del practicante en los primeros 3 meses?" o "¿Qué esperan que logre quien ingrese al puesto?"',
    tip: 'Decir "no tengo preguntas" suele interpretarse como poco interés.',
  },
];

const SECTOR_TRACKS = [
  {
    id: 'banca',
    name: 'Banca y Finanzas (BCP, Interbank, BBVA)',
    filters: 'Pruebas psicotécnicas online (razonamiento numérico/lógico), dinámica grupal de caso de negocio y entrevista con el jefe de área.',
    tips: [
      'Practica casos breves de rentabilidad, atención al cliente y priorización con tiempo limitado (15–20 min).',
      'En dinámicas grupales: aporta estructura, escucha a todos y cuida el tiempo sin interrumpir.',
      'Repasa conceptos básicos de SQL/Excel y KPIs financieros según el área.',
    ],
  },
  {
    id: 'mineria',
    name: 'Minería y Energía (Cerro Verde, Antamina, Southern)',
    filters: 'Filtros de seguridad, evaluación psicolaboral, panel técnico y entrevistas por competencias (trabajo en equipo bajo presión).',
    tips: [
      'Destaca tu compromiso con la seguridad, protocolos y trabajo multidisciplinario.',
      'Prepara ejemplos STAR de resolución de problemas con datos y coordinación con proveedores.',
      'Verifica disponibilidad real de traslado o régimen híbrido/presencial en provincia.',
    ],
  },
  {
    id: 'tech',
    name: 'Tecnología y Fintech (Yape, Culqi, startups)',
    filters: 'Entrevista cultural, reto técnico práctico o live coding / revisión de portafolio (GitHub o Figma) y entrevista con Product/Tech Lead.',
    tips: [
      'Ten listos 2 proyectos propios explicando el problema, tu arquitectura/diseño y qué mejorarías hoy.',
      'Piensa en voz alta durante retos técnicos; evalúan tu razonamiento más que memorizar sintaxis.',
      'Demuestra familiaridad con Git, trabajo en sprints ágiles y métricas de usuario.',
    ],
  },
  {
    id: 'estado',
    name: 'Sector Público (SUNAT, OSINERGMIN, BCRP — D.L. 1401)',
    filters: 'Evaluación curricular estricta (formatos oficiales), examen de conocimientos técnicos y entrevista personal con jurado.',
    tips: [
      'Verifica al 100% los anexos, declaraciones juradas y constancia de ciclo/egreso antes de subirlos.',
      'Repasa normativa base de la entidad (ej. Código Tributario para SUNAT, TUO LPAG 27444 para Derecho).',
      'Practica respuestas formales, claras y estructuradas sobre vocación de servicio público.',
    ],
  },
];

interface FeedbackResult {
  engine: 'ai' | 'local';
  score: number;
  whatWentWell: string[];
  whatToImprove: string[];
  betterExample: string;
}

function evaluateAnswerLocally(question: string, answer: string, jobTitle: string): FeedbackResult {
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  const hasMetric = /\d+(?:[.,]\d+)?\s*(%|horas|días|personas|proyectos|soles|usuarios)/i.test(
    answer
  );
  const hasActionVerb =
    /\b(organic[eé]|lider[eé]|desarroll[eé]|analic[eé]|implement[eé]|automatic[eé]|coordin[eé]|diseñ[eé]|resolv[ií]|mejor[eé])\b/i.test(
      answer
    );

  let score = 58;
  if (words >= 35 && words <= 180) score += 16;
  else if (words >= 20) score += 8;
  if (hasActionVerb) score += 12;
  if (hasMetric) score += 10;

  const whatWentWell: string[] = [];
  if (words >= 30) whatWentWell.push('Buena extensión: explicas el contexto con claridad.');
  if (hasActionVerb) whatWentWell.push('Usas verbos de acción en primera persona.');
  if (hasMetric) whatWentWell.push('Incluyes datos concretos que respaldan tu resultado.');
  if (whatWentWell.length === 0) {
    whatWentWell.push('Respondes directamente a la pregunta planteada.');
  }

  const whatToImprove: string[] = [];
  if (!hasMetric) {
    whatToImprove.push(
      'Agrega un resultado cuantificable (ej. tiempo ahorrado, % de mejora o alcance del proyecto).'
    );
  }
  if (!hasActionVerb) {
    whatToImprove.push(
      'Resalta tu rol específico con verbos concretos ("implementé", "analicé", "coordiné").'
    );
  }
  if (words < 35) {
    whatToImprove.push(
      'Desarrolla un poco más usando el método STAR (Situación, Tarea, Acción y Resultado).'
    );
  }

  return {
    engine: 'local',
    score: Math.min(96, score),
    whatWentWell,
    whatToImprove,
    betterExample: `Para responder "${question}" enfocado en ${jobTitle || 'la práctica'}: "En un proyecto reciente de mi carrera enfrentamos [situación breve]. Mi responsabilidad fue [tarea]. Para resolverlo, [acción concreta con herramienta relevante], logrando [resultado medible]. Esta experiencia me preparó para aportar desde el primer mes en el equipo."`,
  };
}

export function InterviewPage() {
  const { isPro } = usePlan();
  const [searchParams] = useSearchParams();
  const initialSlug = searchParams.get('practica') || '';

  const [activeTab, setActiveTab] = useState<'bank' | 'simulator' | 'sectors'>('bank');
  const [openQuestionId, setOpenQuestionId] = useState<string>('q1');
  const [internships, setInternships] = useState<Internship[]>([]);
  const [selectedSlug, setSelectedSlug] = useState(initialSlug);

  // Simulator state
  const [selectedPromptIdx, setSelectedPromptIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackResult | null>(null);

  usePageMeta({
    title: 'Simulador de Entrevistas de Prácticas en Perú | ChambaPre',
    description:
      'Prepárate para tus entrevistas de prácticas preprofesionales y profesionales en Perú: banco de preguntas RR. HH., simulador con IA y guías por sector (Banca, Minería, Tech, Estado).',
    canonicalPath: '/entrevistas',
    robots: 'index, follow',
  });

  useEffect(() => {
    getInternships().then((data) => {
      setInternships(data);
      if (initialSlug) {
        setSelectedSlug(initialSlug);
        setActiveTab('simulator');
      }
    });
  }, [initialSlug]);

  const activeInternships = useMemo(
    () => internships.filter((item) => getDaysRemaining(item.deadline) >= 0),
    [internships]
  );

  const selectedInternship = useMemo(
    () => internships.find((item) => item.slug === selectedSlug) || activeInternships[0] || null,
    [internships, activeInternships, selectedSlug]
  );

  const tailoredQuestions = useMemo(() => {
    if (!selectedInternship) {
      return [
        'Cuéntame de un proyecto universitario donde hayas aplicado tus habilidades analíticas o técnicas.',
        '¿Cómo priorizas varias entregas urgentes cuando coinciden con tus exámenes?',
      ];
    }
    const req1 = selectedInternship.requirements[0] || 'los requisitos del puesto';
    const req2 = selectedInternship.requirements[1] || 'las herramientas del área';
    return [
      `Para el rol de ${selectedInternship.title} en ${selectedInternship.shortName || selectedInternship.company}, ¿cómo demostrarías tu experiencia o base académica en: "${req2}"?`,
      `Cuéntame una situación donde tuviste que resolver un problema complejo relacionado con ${selectedInternship.area}. ¿Qué hiciste y cuál fue el resultado?`,
      `¿Por qué consideras que tu perfil calza con "${req1}" y qué te motiva de sumarte a ${selectedInternship.shortName || selectedInternship.company}?`,
    ];
  }, [selectedInternship]);

  const currentQuestion = tailoredQuestions[selectedPromptIdx % tailoredQuestions.length];

  const handleEvaluate = async () => {
    if (!isPro || answer.trim().length < 20) return;
    setEvaluating(true);
    try {
      const res = await fetch('/api/interview-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: currentQuestion,
          answer: answer.trim(),
          jobTitle: selectedInternship?.title,
          company: selectedInternship?.company,
          requirements: selectedInternship?.requirements || [],
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as FeedbackResult;
        if (data && typeof data.score === 'number') {
          setFeedback({ ...data, engine: 'ai' });
          return;
        }
      }
    } catch {
      // fallback below
    } finally {
      setEvaluating(false);
    }

    setFeedback(
      evaluateAnswerLocally(currentQuestion, answer, selectedInternship?.title || 'la práctica')
    );
  };

  return (
    <main className="max-w-5xl mx-auto px-3 sm:px-6 pt-6 sm:pt-10 space-y-6">
      {/* Hero */}
      <section className="surface-card rounded-3xl p-5 sm:p-8 bg-[#FFFDF8] flex flex-col-reverse md:flex-row items-center justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-[#047857] mb-2">
            Preparación para entrevistas • Perú
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-4xl text-[#1C1917] tracking-tight leading-tight">
            Simulador de Entrevistas para Prácticas Pre y Pro
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] mt-2">
            Domina las preguntas clásicas de RR. HH. en Perú gratis, o practica con nuestro
            simulador interactivo con IA y rutas por sector con tu Pase Postulante.
          </p>
        </div>
        <Mascot size="lg" className="shrink-0" />
      </section>

      {/* Tabs */}
      <div className="inline-flex flex-wrap p-1 rounded-2xl bg-[#F3ECE0] border border-[#E7DFD1]">
        {[
          { id: 'bank', label: '8 Preguntas RR. HH. (Gratis)', icon: BookOpen },
          { id: 'simulator', label: 'Simulador IA (Pro)', icon: MessageSquare },
          { id: 'sectors', label: 'Rutas por Sector (Pro)', icon: Building2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                active ? 'bg-[#1C1917] text-white' : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Free 8 HR Questions Bank */}
      {activeTab === 'bank' && (
        <section className="space-y-3">
          {PERU_HR_QUESTIONS.map((item, idx) => {
            const isOpen = openQuestionId === item.id;
            return (
              <article key={item.id} className="surface-card rounded-2xl overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setOpenQuestionId(isOpen ? '' : item.id)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left"
                >
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-[#C2590A]">
                      0{idx + 1} • {item.category}
                    </span>
                    <h2 className="font-display font-bold text-base text-[#1C1917] mt-0.5">
                      {item.question}
                    </h2>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-5 h-5 text-[#78716C] shrink-0" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-[#78716C] shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-1 border-t border-[#F3ECE0] space-y-2.5 text-sm text-[#44403C]">
                    <p>
                      <strong className="text-[#1C1917]">Cómo responder:</strong> {item.guide}
                    </p>
                    <p className="text-xs bg-[#FAF6EE] border border-[#E7DFD1] rounded-xl px-3.5 py-2.5 text-[#57534E]">
                      <strong className="text-[#047857]">Tip ChambaPre:</strong> {item.tip}
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* TAB 2: Interactive AI Simulator (Pro) */}
      {activeTab === 'simulator' && (
        <section className="space-y-5">
          {!isPro ? (
            <div className="surface-card rounded-3xl p-8 text-center space-y-3 bg-[#FFFDF8]">
              <Lock className="w-8 h-8 text-[#C2590A] mx-auto" />
              <h2 className="font-display font-bold text-xl text-[#1C1917]">
                Simulador interactivo con IA (Pase Postulante)
              </h2>
              <p className="text-sm text-[#57534E] max-w-lg mx-auto">
                Practica preguntas técnicas y por competencias generadas según los requisitos reales
                de cada convocatoria en Perú y recibe feedback estructurado al instante.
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
            <div className="surface-card rounded-3xl p-5 sm:p-7 space-y-5 bg-[#FFFDF8]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#1C1917] mb-1">
                    Convocatoria objetivo
                  </label>
                  <select
                    value={selectedInternship?.slug || ''}
                    onChange={(e) => {
                      setSelectedSlug(e.target.value);
                      setFeedback(null);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#D6C7B2] text-xs sm:text-sm"
                  >
                    {activeInternships.map((item) => (
                      <option key={item.id} value={item.slug}>
                        {item.shortName || item.company} — {item.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1C1917] mb-1">
                    Pregunta simulada
                  </label>
                  <div className="flex items-center gap-2">
                    {tailoredQuestions.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setSelectedPromptIdx(i);
                          setFeedback(null);
                        }}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border ${
                          selectedPromptIdx === i
                            ? 'bg-[#1C1917] text-white border-[#1C1917]'
                            : 'bg-white text-[#57534E] border-[#E7DFD1]'
                        }`}
                      >
                        Pregunta {i + 1}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-[#FAF6EE] border border-[#E7DFD1] p-4">
                <p className="text-[11px] font-bold uppercase text-[#C2590A]">
                  Entrevistador pregunta:
                </p>
                <p className="font-display font-bold text-base sm:text-lg text-[#1C1917] mt-1">
                  {currentQuestion}
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1C1917] mb-1.5">
                  Escribe tu respuesta (usa método STAR si aplica)
                </label>
                <textarea
                  rows={5}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Escribe aquí cómo responderías en la entrevista..."
                  className="w-full p-3.5 rounded-2xl bg-white border border-[#D6C7B2] text-sm text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
                />
              </div>

              <button
                type="button"
                disabled={evaluating || answer.trim().length < 20}
                onClick={handleEvaluate}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C2590A] hover:bg-[#A54907] disabled:opacity-50 text-white text-sm font-bold transition-colors"
              >
                <Send className="w-4 h-4" />
                {evaluating ? 'Evaluando tu respuesta...' : 'Evaluar mi respuesta'}
              </button>

              {feedback && (
                <div className="pt-4 border-t border-[#E7DFD1] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display font-extrabold text-xl text-[#1C1917]">
                      Puntaje de respuesta: {feedback.score}/100
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#FAF6EE] border border-[#E7DFD1] text-[#57534E]">
                      {feedback.engine === 'ai' ? (
                        <>
                          <Sparkles className="w-3 h-3 text-[#047857]" /> Evaluado con IA
                        </>
                      ) : (
                        <>
                          <Cpu className="w-3 h-3 text-[#C2590A]" /> Evaluación rápida local
                        </>
                      )}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-4 space-y-1.5">
                      <p className="text-xs font-bold uppercase text-[#065F46]">Qué estuvo bien</p>
                      {feedback.whatWentWell.map((item, i) => (
                        <p key={i} className="text-xs sm:text-sm text-[#1C1917] flex gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </p>
                      ))}
                    </div>

                    <div className="rounded-2xl bg-[#FEF3C7] border border-[#FCD34D] p-4 space-y-1.5">
                      <p className="text-xs font-bold uppercase text-[#92400E]">Qué mejorar</p>
                      {feedback.whatToImprove.map((item, i) => (
                        <p key={i} className="text-xs sm:text-sm text-[#78350F]">
                          • {item}
                        </p>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white border border-[#E7DFD1] p-4 space-y-1">
                    <p className="text-xs font-bold uppercase text-[#0F4C81]">
                      Ejemplo de mejor respuesta
                    </p>
                    <p className="text-sm text-[#1C1917] leading-relaxed">
                      {feedback.betterExample}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: Sector Prep Tracks (Pro) */}
      {activeTab === 'sectors' && (
        <section className="space-y-4">
          {!isPro ? (
            <div className="surface-card rounded-3xl p-8 text-center space-y-3 bg-[#FFFDF8]">
              <Lock className="w-8 h-8 text-[#C2590A] mx-auto" />
              <h2 className="font-display font-bold text-xl text-[#1C1917]">
                Rutas cortas por sector en Perú (Pro)
              </h2>
              <p className="text-sm text-[#57534E] max-w-lg mx-auto">
                Accede a guías específicas para procesos de <strong>Banca, Minería, Tech y Estado (D.L. 1401)</strong> con tips de dinámicas grupales y filtros comunes.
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {SECTOR_TRACKS.map((track) => (
                <article key={track.id} className="surface-card rounded-3xl p-5 sm:p-6 space-y-3">
                  <h2 className="font-display font-bold text-lg text-[#1C1917]">{track.name}</h2>
                  <p className="text-xs bg-[#FAF6EE] border border-[#E7DFD1] rounded-xl p-3 text-[#57534E]">
                    <strong className="text-[#1C1917]">Filtros habituales:</strong> {track.filters}
                  </p>
                  <ul className="space-y-2 text-xs sm:text-sm text-[#44403C]">
                    {track.tips.map((tip, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}

export default InterviewPage;
