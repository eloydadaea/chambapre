import { useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Lock,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Mascot } from '../components/Mascot';
import { usePlan } from '../context/PlanContext';
import { usePageMeta } from '../hooks/usePageMeta';

interface QuizQuestion {
  q: string;
  options: string[];
  correctIdx: number;
  explanation: string;
}

interface QuizTrack {
  id: 'excel' | 'sql' | 'powerbi' | 'logica';
  name: string;
  subtitle: string;
  questions: QuizQuestion[];
}

const QUIZ_TRACKS: QuizTrack[] = [
  {
    id: 'excel',
    name: 'Excel Intermedio / Avanzado',
    subtitle: 'Búsqueda, tablas dinámicas y lógica',
    questions: [
      {
        q: '¿Qué ventaja clave tiene BUSCARX (XLOOKUP) frente a BUSCARV (VLOOKUP)?',
        options: [
          'Solo funciona con números ordenados',
          'Permite buscar hacia la izquierda y no se rompe si insertas columnas',
          'Reemplaza a las tablas dinámicas',
          'Solo busca coincidencias aproximadas',
        ],
        correctIdx: 1,
        explanation:
          'BUSCARX recibe un rango de búsqueda y un rango de retorno independientes, por lo que busca en cualquier dirección y resiste inserciones de columnas.',
      },
      {
        q: '¿Qué función suma valores cumpliendo múltiples condiciones simultáneas?',
        options: ['SUMAR.SI', 'CONTAR.SI.CONJUNTO', 'SUMAR.SI.CONJUNTO', 'SUMA.PRODUCTO.SI'],
        correctIdx: 2,
        explanation:
          'SUMAR.SI.CONJUNTO (SUMIFS) permite sumar un rango aplicando dos o más criterios en distintas columnas (ej. región = "Lima" y mes = "Enero").',
      },
      {
        q: 'En una fórmula, ¿para qué sirve fijar una celda con $ (ej. $B$2)?',
        options: [
          'Dar formato de moneda en dólares',
          'Mantener fija la referencia de fila y columna al arrastrar la fórmula',
          'Proteger la hoja con contraseña',
          'Redondear el valor a 2 decimales',
        ],
        correctIdx: 1,
        explanation:
          'El símbolo $ crea una referencia absoluta: al copiar o arrastrar la fórmula hacia abajo o la derecha, siempre apuntará a B2.',
      },
      {
        q: '¿Qué herramienta de Excel permite resumir 50,000 filas de ventas por categoría y mes en segundos sin escribir fórmulas?',
        options: ['Formato condicional', 'Tabla dinámica (Pivot Table)', 'Validación de datos', 'Texto en columnas'],
        correctIdx: 1,
        explanation:
          'Las tablas dinámicas agrupan, suman, promedian y filtran grandes volúmenes de datos de forma interactiva.',
      },
      {
        q: '¿Qué devuelve SI.ERROR(10/0; "Revisar")?',
        options: ['#¡DIV/0!', '0', 'Revisar', 'FALSO'],
        correctIdx: 2,
        explanation:
          'SI.ERROR captura errores como #¡DIV/0! o #N/D y devuelve el valor alternativo indicado ("Revisar"), manteniendo limpio el reporte.',
      },
    ],
  },
  {
    id: 'sql',
    name: 'SQL para Datos y Negocio',
    subtitle: 'Joins, agregaciones y filtros',
    questions: [
      {
        q: '¿Cuál es la diferencia entre WHERE y HAVING en una consulta SQL?',
        options: [
          'Son exactamente iguales',
          'WHERE filtra filas antes de agrupar; HAVING filtra grupos después de GROUP BY',
          'HAVING se ejecuta antes que FROM',
          'WHERE solo funciona con texto',
        ],
        correctIdx: 1,
        explanation:
          'WHERE filtra registros individuales antes de la agregación; HAVING filtra resultados ya agrupados (ej. HAVING COUNT(*) > 5).',
      },
      {
        q: '¿Qué tipo de JOIN devuelve todas las filas de la tabla izquierda y solo las coincidencias de la derecha?',
        options: ['INNER JOIN', 'RIGHT JOIN', 'LEFT JOIN', 'CROSS JOIN'],
        correctIdx: 2,
        explanation:
          'LEFT JOIN conserva todos los registros de la tabla izquierda y rellena con NULL las columnas de la derecha cuando no hay coincidencia.',
      },
      {
        q: '¿Qué consulta obtiene los 5 clientes con mayor monto total de compras?',
        options: [
          'SELECT cliente_id, SUM(monto) FROM ventas GROUP BY cliente_id ORDER BY 2 DESC LIMIT 5',
          'SELECT TOP cliente_id FROM ventas WHERE MAX(monto)',
          'SELECT cliente_id, COUNT(monto) FROM ventas ORDER BY cliente_id',
          'GROUP BY cliente_id SELECT SUM(monto) FROM ventas',
        ],
        correctIdx: 0,
        explanation:
          'Debes agrupar por cliente_id, sumar el monto, ordenar de forma descendente (DESC) y limitar a 5 resultados.',
      },
      {
        q: '¿Cómo cuentas cuántos clientes únicos compraron en el mes?',
        options: ['COUNT(*)', 'COUNT(DISTINCT cliente_id)', 'SUM(cliente_id)', 'UNIQUE(cliente_id)'],
        correctIdx: 1,
        explanation:
          'COUNT(DISTINCT columna) elimina duplicados antes de contar, ideal para clientes únicos o usuarios activos.',
      },
      {
        q: '¿Para qué sirve una CTE (WITH cte AS (...)) en SQL?',
        options: [
          'Para eliminar una tabla permanentemente',
          'Para dividir consultas complejas en bloques temporales legibles y reutilizables',
          'Para crear contraseñas de usuarios',
          'Para exportar datos a Excel directamente',
        ],
        correctIdx: 1,
        explanation:
          'Las Common Table Expressions (WITH) mejoran la legibilidad y mantenimiento de consultas con múltiples pasos de transformación.',
      },
    ],
  },
  {
    id: 'powerbi',
    name: 'Power BI & DAX',
    subtitle: 'Modelado y medidas básicas',
    questions: [
      {
        q: '¿Cuál es el esquema de modelado de datos recomendado en Power BI?',
        options: [
          'Una sola tabla plana de 100 columnas siempre',
          'Esquema en estrella (tabla de hechos al centro y dimensiones alrededor)',
          'Relaciones muchos-a-muchos en todas las tablas',
          'Tablas sin relaciones',
        ],
        correctIdx: 1,
        explanation:
          'El esquema en estrella optimiza el rendimiento del motor VertiPaq y hace que las fórmulas DAX sean más simples y predecibles.',
      },
      {
        q: '¿Qué diferencia principal hay entre una Columna Calculada y una Medida en DAX?',
        options: [
          'La medida se calcula dinámicamente según los filtros del reporte; la columna calculada se guarda fila por fila en memoria',
          'No existe diferencia de rendimiento',
          'Las medidas solo aceptan texto',
          'Las columnas calculadas no se pueden usar en filtros',
        ],
        correctIdx: 0,
        explanation:
          'Las medidas se evalúan en tiempo de consulta según el contexto de filtro (segmentadores/gráficos) y casi no consumen RAM.',
      },
      {
        q: '¿Qué función DAX es fundamental para modificar el contexto de filtro de una medida?',
        options: ['SUMX', 'CALCULATE', 'RELATED', 'FILTERONLY'],
        correctIdx: 1,
        explanation:
          'CALCULATE(expresión, filtro1, ...) es la función más poderosa de DAX porque evalúa una expresión bajo filtros nuevos o modificados.',
      },
      {
        q: '¿En qué componente de Power BI se realiza la limpieza y transformación inicial de datos (quitar nulos, cambiar tipos)?',
        options: ['Power Query', 'Vista de modelo', 'Panel de marcadores', 'Power BI Mobile'],
        correctIdx: 0,
        explanation:
          'Power Query (lenguaje M) es el motor ETL de Power BI donde se limpian, combinan y tipan los datos antes de cargarlos al modelo.',
      },
      {
        q: '¿Qué función DAX ayuda a calcular ventas del año anterior usando una tabla de fechas marcada correctamente?',
        options: ['PREVIOUSROW', 'SAMEPERIODLASTYEAR', 'LASTTEXT', 'YEARMINUS'],
        correctIdx: 1,
        explanation:
          'SAMEPERIODLASTYEAR desplaza el periodo filtrado exactamente un año atrás para comparativos YoY (Year-over-Year).',
      },
    ],
  },
  {
    id: 'logica',
    name: 'Razonamiento Lógico y Numérico',
    subtitle: 'Filtros psicotécnicos típicos en Perú',
    questions: [
      {
        q: 'Un producto cuesta S/ 200. Primero sube 20% y luego tiene un descuento de 20%. ¿Cuál es el precio final?',
        options: ['S/ 200', 'S/ 192', 'S/ 196', 'S/ 204'],
        correctIdx: 1,
        explanation:
          '200 + 20% = 240. Luego el 20% de descuento se aplica sobre 240 (48 soles): 240 - 48 = S/ 192.',
      },
      {
        q: 'Continúa la secuencia: 3, 6, 12, 24, 48, ...',
        options: ['72', '84', '96', '108'],
        correctIdx: 2,
        explanation: 'Cada término se multiplica por 2 respecto al anterior: 48 × 2 = 96.',
      },
      {
        q: 'Si 4 practicantes revisan 120 expedientes en 3 horas, ¿cuántos expedientes revisarán 6 practicantes en las mismas 3 horas al mismo ritmo?',
        options: ['150', '160', '180', '200'],
        correctIdx: 2,
        explanation:
          'Cada practicante revisa 120 / 4 = 30 expedientes en 3 horas. Con 6 practicantes: 6 × 30 = 180 expedientes.',
      },
      {
        q: 'Todas las convocatorias de la lista A son remotas. Ninguna convocatoria remota es en planta. Por lo tanto:',
        options: [
          'Algunas convocatorias de la lista A son en planta',
          'Ninguna convocatoria de la lista A es en planta',
          'Todas las convocatorias en planta son de la lista A',
          'No se puede concluir nada',
        ],
        correctIdx: 1,
        explanation:
          'Por silogismo deductivo: A ⊂ Remotas y Remotas ∩ Planta = ∅, entonces A ∩ Planta = ∅ (ninguna de A es en planta).',
      },
      {
        q: 'Las ventas pasaron de S/ 80,000 a S/ 100,000. ¿Cuál fue el crecimiento porcentual?',
        options: ['20%', '22.5%', '25%', '30%'],
        correctIdx: 2,
        explanation:
          'Crecimiento = (100,000 - 80,000) / 80,000 = 20,000 / 80,000 = 0.25 = 25%.',
      },
    ],
  },
];

export function QuizzesPage() {
  const { isPro } = usePlan();
  const [activeTrackId, setActiveTrackId] = useState<QuizTrack['id']>('excel');
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  usePageMeta({
    title: 'Mini-Pruebas Técnicas de Excel, SQL, Power BI y Lógica | ChambaPre Perú',
    description:
      'Practica gratis con mini-pruebas técnicas de 5 preguntas (Excel, SQL, Power BI y Razonamiento Lógico) usadas en filtros de prácticas en Perú.',
    canonicalPath: '/pruebas',
    robots: 'index, follow',
  });

  const track = QUIZ_TRACKS.find((t) => t.id === activeTrackId) || QUIZ_TRACKS[0];

  const handleSelectTrack = (id: QuizTrack['id']) => {
    setActiveTrackId(id);
    setAnswers({});
    setSubmitted(false);
  };

  const correctCount = track.questions.reduce(
    (acc, q, idx) => acc + (answers[idx] === q.correctIdx ? 1 : 0),
    0
  );

  const allAnswered = Object.keys(answers).length === track.questions.length;

  return (
    <main className="max-w-5xl mx-auto px-3 sm:px-6 pt-6 sm:pt-10 space-y-6">
      {/* Hero */}
      <section className="surface-card rounded-3xl p-5 sm:p-8 bg-[#FFFDF8] flex flex-col-reverse md:flex-row items-center justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-[#047857] mb-2">
            Entrenamiento técnico rápido • ChambaPre
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-4xl text-[#1C1917] tracking-tight leading-tight">
            Banco de Mini-Pruebas Técnicas para Prácticas en Perú
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] mt-2">
            Mide tu nivel en 2 minutos con quizzes de 5 preguntas en Excel, SQL, Power BI y
            Razonamiento Lógico. Activa el Pase Postulante para ver explicaciones paso a paso.
          </p>
        </div>
        <Mascot size="lg" className="shrink-0" />
      </section>

      {/* Track Selector */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {QUIZ_TRACKS.map((t) => {
          const active = t.id === activeTrackId;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => handleSelectTrack(t.id)}
              className={`p-3.5 rounded-2xl border text-left transition-colors ${
                active
                  ? 'bg-[#1C1917] text-white border-[#1C1917]'
                  : 'bg-white text-[#1C1917] border-[#E7DFD1] hover:border-[#C2590A]'
              }`}
            >
              <p className="font-display font-bold text-sm">{t.name}</p>
              <p className={`text-[11px] mt-0.5 ${active ? 'text-[#D6D3D1]' : 'text-[#78716C]'}`}>
                {t.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Score Banner when submitted */}
      {submitted && (
        <div className="surface-card rounded-3xl p-5 sm:p-6 bg-[#FFFDF8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase text-[#C2590A]">Resultado — {track.name}</p>
            <p className="font-display font-extrabold text-2xl text-[#1C1917]">
              {correctCount} / {track.questions.length} correctas (
              {Math.round((correctCount / track.questions.length) * 100)}%)
            </p>
            <p className="text-xs sm:text-sm text-[#57534E]">
              {correctCount >= 4
                ? '¡Muy sólido! Estás listo para pasar este filtro técnico.'
                : 'Buen intento. Revisa las respuestas falladas y vuelve a practicar.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setAnswers({});
              setSubmitted(false);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1C1917] text-white text-xs font-bold shrink-0 self-start"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Intentar de nuevo
          </button>
        </div>
      )}

      {/* Questions */}
      <section className="space-y-4">
        {track.questions.map((question, qIdx) => {
          const picked = answers[qIdx];
          const isCorrect = picked === question.correctIdx;

          return (
            <article key={qIdx} className="surface-card rounded-3xl p-5 sm:p-6 bg-white space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display font-bold text-base text-[#1C1917]">
                  <span className="text-[#C2590A] mr-1.5">{qIdx + 1}.</span>
                  {question.q}
                </h2>
                {submitted && (
                  <span className="shrink-0">
                    {isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-[#047857]" />
                    ) : (
                      <XCircle className="w-5 h-5 text-[#B91C1C]" />
                    )}
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {question.options.map((opt, oIdx) => {
                  const isSelected = picked === oIdx;
                  let style = 'bg-[#FAF6EE]/60 border-[#E7DFD1] text-[#1C1917] hover:border-[#C2590A]';
                  if (submitted) {
                    if (oIdx === question.correctIdx) {
                      style = 'bg-[#ECFDF5] border-[#047857] text-[#065F46] font-bold';
                    } else if (isSelected && oIdx !== question.correctIdx) {
                      style = 'bg-[#FEF2F2] border-[#B91C1C] text-[#991B1B]';
                    }
                  } else if (isSelected) {
                    style = 'bg-[#FEF3C7] border-[#C2590A] text-[#1C1917] font-semibold';
                  }

                  return (
                    <button
                      key={oIdx}
                      type="button"
                      disabled={submitted}
                      onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                      className={`w-full text-left px-4 py-2.5 rounded-xl border text-xs sm:text-sm transition-colors ${style}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {/* Step-by-step explanation (Pro) */}
              {submitted && (
                <div className="pt-2">
                  {isPro ? (
                    <div className="rounded-2xl bg-[#ECFDF5]/70 border border-[#A7F3D0] p-3.5 text-xs sm:text-sm text-[#1C1917]">
                      <span className="inline-flex items-center gap-1 font-bold text-[#047857] mb-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        Explicación paso a paso (Pro):
                      </span>
                      <p className="text-[#44403C]">{question.explanation}</p>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-[#FAF6EE] border border-[#E7DFD1] p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
                      <span className="inline-flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-[#C2590A]" />
                        Explicación paso a paso disponible con <strong>Pase Postulante (Pro)</strong>
                      </span>
                      <Link
                        to="/planes"
                        className="inline-flex items-center gap-1 font-bold text-[#C2590A] hover:underline"
                      >
                        <Crown className="w-3.5 h-3.5" />
                        Ver Pro
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}

        {!submitted && (
          <div className="flex justify-end">
            <button
              type="button"
              disabled={!allAnswered}
              onClick={() => setSubmitted(true)}
              className="px-6 py-3.5 rounded-2xl bg-[#C2590A] hover:bg-[#A54907] disabled:opacity-50 text-white font-bold text-sm transition-colors"
            >
              {allAnswered
                ? 'Corregir mini-prueba'
                : `Responde las ${track.questions.length} preguntas (${Object.keys(answers).length}/${track.questions.length})`}
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

export default QuizzesPage;
