import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Cpu,
  Crown,
  Download,
  FileText,
  FileUp,
  Lock,
  Printer,
  Send,
  Shield,
  Sparkles,
  Target,
  Upload,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Mascot } from '../components/Mascot';
import { usePlan } from '../context/PlanContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { getInternships } from '../services/internshipService';
import type { CvAnalysisResult } from '../types/cv';
import type { Internship, InternshipType } from '../types/internship';
import { analyzeCv } from '../utils/cvAnalyzer';
import { extractTextFromCvFile } from '../utils/cvFileParser';
import { getDaysRemaining } from '../utils/formatters';
import { exportHarvardResumeToDocx } from '../utils/harvardDocxExport';

const SAMPLE_CV = `VALERIA QUISPE MENDOZA
Lima, Perú | valeria.quispe@pucp.edu.pe | +51 987 654 321 | linkedin.com/in/valeria-quispe

PERFIL
Estudiante de 8vo ciclo de Ingeniería Industrial con enfoque en analítica de datos, mejora de procesos y reportes comerciales.

EDUCACIÓN
Pontificia Universidad Católica del Perú (PUCP) — Lima, Perú
Ingeniería Industrial (8vo ciclo, tercio superior) | 2022 – Actualidad
Cursos relevantes: Estadística Aplicada, Base de Datos, Investigación de Operaciones.

EXPERIENCIA
Centro Federado de Ingeniería — Coordinadora de Finanzas | 2024 – 2025
- Elaboración de presupuestos semestrales y control de caja en Excel.
- Apoyé en la organización de 3 ferias académicas con más de 400 asistentes.

PROYECTOS
Dashboard de Ventas y Stock (Proyecto Académico) | 2025
- Construí un tablero en Power BI conectado a consultas SQL para analizar rotación de inventario de 120 SKUs.
- Automaticé reportes semanales reduciendo en 30% el tiempo de consolidación manual.

HABILIDADES
Excel avanzado (tablas dinámicas, macros básico), SQL intermedio, Power BI, Python básico.

IDIOMAS
Español (Nativo), Inglés (Intermedio B2).`;

function ScoreRing({
  label,
  score,
  accent,
}: {
  label: string;
  score: number;
  accent: string;
}) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="surface-card rounded-2xl p-4 flex items-center gap-4 bg-[#FFFDF8]">
      <div className="relative w-20 h-20 shrink-0">
        <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            stroke="#EFE7DA"
            strokeWidth="7"
          />
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            stroke={accent}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-display font-extrabold text-lg text-[#1C1917]">{score}</span>
        </div>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-wide text-[#78716C]">{label}</p>
        <p className="text-sm font-bold text-[#1C1917] mt-0.5">
          {score >= 80 ? 'Muy bueno' : score >= 60 ? 'Mejorable' : 'Requiere ajustes'}
        </p>
        <div className="w-28 h-1.5 rounded-full bg-[#EFE7DA] mt-2 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${score}%`, backgroundColor: accent }}
          />
        </div>
      </div>
    </div>
  );
}

export function CvAnalyzerPage() {
  const { isPro, cvAnalysesRemaining, cvAnalysesLimit, canRunCvAnalysis, consumeCvAnalysis } =
    usePlan();
  const [searchParams] = useSearchParams();
  const initialSlug = searchParams.get('practica');

  const [internships, setInternships] = useState<Internship[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>(initialSlug || '');

  // Step 1 inputs
  const [cvMode, setCvMode] = useState<'upload' | 'paste'>('upload');
  const [cvText, setCvText] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [parsingFile, setParsingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const [jobTitle, setJobTitle] = useState('');
  const [jobCompany, setJobCompany] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [internshipType, setInternshipType] = useState<InternshipType>('pre');

  // Step 2 results
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [result, setResult] = useState<CvAnalysisResult | null>(null);
  const [resultTab, setResultTab] = useState<'summary' | 'recommendations' | 'harvard' | 'letter'>(
    'summary'
  );
  const [copiedHarvard, setCopiedHarvard] = useState(false);
  const [exportingDocx, setExportingDocx] = useState(false);
  const [copiedLetterKey, setCopiedLetterKey] = useState<'email' | 'linkedin' | null>(null);

  const resultsSectionRef = useRef<HTMLElement | null>(null);

  usePageMeta({
    title: 'Analizador de CV ATS y Formato Harvard Gratis | ChambaPre Perú',
    description:
      'Evalúa tu CV para prácticas preprofesionales y profesionales en Perú: compatibilidad ATS, checklist Formato Harvard, match con la vacante y plantilla lista para imprimir.',
    canonicalPath: '/analizador-cv',
    robots: 'index, follow',
  });

  const activeInternships = useMemo(
    () => internships.filter((item) => getDaysRemaining(item.deadline) >= 0),
    [internships]
  );

  const applyInternshipToTarget = (item: Internship) => {
    setSelectedSlug(item.slug);
    setJobTitle(item.title);
    setJobCompany(item.company);
    setInternshipType(item.type);
    const descParts = [
      item.summary,
      item.responsibilities.length > 0 ? `Funciones:\n- ${item.responsibilities.join('\n- ')}` : '',
      item.requirements.length > 0 ? `Requisitos:\n- ${item.requirements.join('\n- ')}` : '',
    ].filter(Boolean);
    setJobDescription(descParts.join('\n\n'));
  };

  useEffect(() => {
    let mounted = true;
    getInternships().then((data) => {
      if (!mounted) return;
      setInternships(data);
      if (initialSlug) {
        const found = data.find((item) => item.slug === initialSlug);
        if (found) {
          applyInternshipToTarget(found);
        }
      }
    });
    return () => {
      mounted = false;
    };
  }, [initialSlug]);

  const handleSelectInternship = (slug: string) => {
    setSelectedSlug(slug);
    if (!slug) {
      setJobCompany('');
      return;
    }
    const found = internships.find((item) => item.slug === slug);
    if (found) {
      applyInternshipToTarget(found);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileError(null);
    setParsingFile(true);
    try {
      const extracted = await extractTextFromCvFile(file);
      setCvText(extracted);
      setUploadedFileName(file.name);
    } catch (err) {
      setFileError(
        err instanceof Error ? err.message : 'No pudimos leer tu archivo. Prueba pegando el texto.'
      );
      setUploadedFileName(null);
    } finally {
      setParsingFile(false);
    }
  };

  const handleAnalyze = async () => {
    setAnalysisError(null);
    if (!canRunCvAnalysis) {
      setAnalysisError(
        'Alcanzaste el límite de 2 análisis gratuitos este mes. Activa tu Pase Postulante en /planes para análisis ilimitados.'
      );
      return;
    }
    if (cvText.trim().length < 50) {
      setAnalysisError(
        'Sube un archivo (.pdf o .docx) o pega al menos un resumen completo de tu CV (mínimo 50 caracteres).'
      );
      return;
    }

    setAnalyzing(true);
    try {
      const analysis = await analyzeCv({
        cvText: cvText.trim(),
        jobTitle: jobTitle.trim() || 'Prácticas en Perú',
        jobCompany: jobCompany.trim() || undefined,
        jobDescription: jobDescription.trim(),
        internshipType,
        isPro,
      });
      await consumeCvAnalysis();
      setResult(analysis);
      setResultTab('summary');
      setTimeout(() => {
        resultsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch {
      setAnalysisError('Ocurrió un problema al analizar tu CV. Intenta nuevamente.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCopyHarvard = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.harvardResume.plainText);
      setCopiedHarvard(true);
      setTimeout(() => setCopiedHarvard(false), 2200);
    } catch {
      // ignore
    }
  };

  const handleExportDocx = async () => {
    if (!result || !isPro) return;
    setExportingDocx(true);
    try {
      await exportHarvardResumeToDocx(result.harvardResume);
    } finally {
      setExportingDocx(false);
    }
  };

  const handleCopyLetter = async (key: 'email' | 'linkedin', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLetterKey(key);
      setTimeout(() => setCopiedLetterKey(null), 2000);
    } catch {
      // ignore
    }
  };

  const handlePrintHarvard = () => {
    setResultTab('harvard');
    setTimeout(() => {
      window.print();
    }, 120);
  };

  return (
    <main className="max-w-6xl mx-auto px-3 sm:px-6 pt-6 sm:pt-10">
      {/* Hero Header (hidden on print) */}
      <section className="no-print surface-card rounded-3xl p-5 sm:p-8 bg-[#FFFDF8]">
        <div className="flex flex-col-reverse md:flex-row items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#047857] mb-2">
              Herramienta gratuita • ChambaPre
            </p>
            <h1 className="font-display font-extrabold text-2xl sm:text-4xl text-[#1C1917] tracking-tight leading-tight">
              Analizador de CV: ATS, Formato Harvard y Match con el puesto
            </h1>
            <p className="text-sm sm:text-base text-[#57534E] mt-2.5 leading-relaxed">
              Sube tu CV en PDF o Word (o pega el texto), compáralo con una convocatoria real de
              Perú y obtén una versión reestructurada en Formato Harvard lista para postular.
            </p>
          </div>
          <Mascot size="lg" className="shrink-0" />
        </div>
      </section>

      {/* STEP 1: Input Panel (hidden on print) */}
      <section aria-label="Paso 1: Datos de tu CV y puesto objetivo" className="no-print mt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: CV Input */}
          <div className="lg:col-span-7 surface-card rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#C2590A]">
                  Paso 1A
                </span>
                <h2 className="font-display font-bold text-lg text-[#1C1917]">Tu CV actual</h2>
              </div>

              <div className="inline-flex p-1 rounded-xl bg-[#FAF6EE] border border-[#E7DFD1]">
                <button
                  id="tab-cv-upload"
                  type="button"
                  onClick={() => setCvMode('upload')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    cvMode === 'upload'
                      ? 'bg-[#1C1917] text-white'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  <FileUp className="w-3.5 h-3.5" />
                  Subir archivo
                </button>
                <button
                  id="tab-cv-paste"
                  type="button"
                  onClick={() => setCvMode('paste')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    cvMode === 'paste'
                      ? 'bg-[#1C1917] text-white'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  Pegar texto
                </button>
              </div>
            </div>

            {cvMode === 'upload' && (
              <div className="space-y-3">
                <label
                  htmlFor="cv-file-input"
                  className="flex flex-col items-center justify-center text-center rounded-2xl border-2 border-dashed border-[#D6C7B2] hover:border-[#C2590A] bg-[#FFFDF8] px-5 py-7 cursor-pointer transition-colors"
                >
                  <Upload className="w-7 h-7 text-[#C2590A] mb-2" />
                  <span className="text-sm font-bold text-[#1C1917]">
                    {parsingFile
                      ? 'Extrayendo texto de tu CV...'
                      : uploadedFileName
                        ? `Archivo cargado: ${uploadedFileName}`
                        : 'Haz clic para subir tu CV (.pdf o .docx)'}
                  </span>
                  <span className="text-xs text-[#78716C] mt-1">
                    Máximo 5 MB • Lectura directa en tu navegador
                  </span>
                  <input
                    id="cv-file-input"
                    type="file"
                    accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>

                {fileError && (
                  <p className="text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3.5 py-2.5">
                    {fileError}
                  </p>
                )}

                {cvText && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="cv-extracted-preview"
                      className="block text-xs font-bold text-[#57534E]"
                    >
                      Vista previa editable del texto extraído (corrige cualquier detalle si hace
                      falta)
                    </label>
                    <textarea
                      id="cv-extracted-preview"
                      rows={9}
                      value={cvText}
                      onChange={(e) => setCvText(e.target.value)}
                      className="w-full p-3.5 rounded-2xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm text-[#1C1917] leading-relaxed focus:outline-none focus:border-[#C2590A]"
                    />
                  </div>
                )}
              </div>
            )}

            {cvMode === 'paste' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="cv-paste-textarea" className="text-xs font-bold text-[#57534E]">
                    Pega el contenido completo de tu CV
                  </label>
                  <button
                    type="button"
                    onClick={() => setCvText(SAMPLE_CV)}
                    className="text-xs font-bold text-[#C2590A] hover:underline"
                  >
                    Probar con CV de ejemplo
                  </button>
                </div>
                <textarea
                  id="cv-paste-textarea"
                  rows={12}
                  value={cvText}
                  onChange={(e) => setCvText(e.target.value)}
                  placeholder="Pega aquí tu perfil, educación, experiencia, proyectos, habilidades e idiomas..."
                  className="w-full p-3.5 rounded-2xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm text-[#1C1917] leading-relaxed focus:outline-none focus:border-[#C2590A]"
                />
              </div>
            )}

            {cvMode === 'upload' && !cvText && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setCvMode('paste');
                    setCvText(SAMPLE_CV);
                  }}
                  className="text-xs font-bold text-[#C2590A] hover:underline"
                >
                  ¿No tienes archivo a la mano? Probar con CV de ejemplo
                </button>
              </div>
            )}
          </div>

          {/* Right: Target Role */}
          <div className="lg:col-span-5 surface-card rounded-3xl p-5 sm:p-6 space-y-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#047857]">
                Paso 1B
              </span>
              <h2 className="font-display font-bold text-lg text-[#1C1917]">Puesto objetivo</h2>
            </div>

            <div>
              <label
                htmlFor="cv-select-internship"
                className="block text-xs font-bold text-[#1C1917] mb-1"
              >
                Elegir convocatoria activa de ChambaPre (opcional)
              </label>
              <select
                id="cv-select-internship"
                value={selectedSlug}
                onChange={(e) => handleSelectInternship(e.target.value)}
                className="w-full min-w-0 px-3 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
              >
                <option value="">— Ingresar puesto manualmente —</option>
                {activeInternships.map((item) => (
                  <option key={item.id} value={item.slug}>
                    {item.shortName || item.company} — {item.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="cv-job-title" className="block text-xs font-bold text-[#1C1917] mb-1">
                  Título del puesto
                </label>
                <input
                  id="cv-job-title"
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Ej. Practicante Pre de Datos"
                  className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="cv-job-type" className="block text-xs font-bold text-[#1C1917] mb-1">
                  Nivel de práctica
                </label>
                <select
                  id="cv-job-type"
                  value={internshipType}
                  onChange={(e) => setInternshipType(e.target.value as InternshipType)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm"
                >
                  <option value="pre">Preprofesional</option>
                  <option value="pro">Profesional</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="cv-job-description"
                className="block text-xs font-bold text-[#1C1917] mb-1"
              >
                Descripción / Requisitos del puesto
              </label>
              <textarea
                id="cv-job-description"
                rows={6}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Pega aquí las funciones y requisitos de la oferta para calcular el match de palabras clave..."
                className="w-full p-3 rounded-2xl bg-[#FFFDF8] border border-[#D6C7B2] text-xs sm:text-sm text-[#1C1917] leading-relaxed focus:outline-none focus:border-[#C2590A]"
              />
            </div>

            {/* Privacy notice */}
            <div className="rounded-2xl bg-[#FAF6EE] border border-[#E7DFD1] p-3 flex items-start gap-2.5 text-[11px] text-[#57534E] leading-relaxed">
              <Shield className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
              <p>
                Tu CV se procesa de forma temporal únicamente para generar estas recomendaciones y{' '}
                <strong>no se almacena permanentemente</strong>. Revisa nuestra{' '}
                <Link to="/privacidad" className="font-semibold text-[#1C1917] underline">
                  Política de Privacidad
                </Link>
                .
              </p>
            </div>

            {/* Plan usage indicator */}
            <div className="flex items-center justify-between gap-2 text-xs px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#E7DFD1]">
              {isPro ? (
                <span className="inline-flex items-center gap-1.5 font-bold text-[#047857]">
                  <Crown className="w-3.5 h-3.5" />
                  Pase Postulante: análisis ilimitados + .docx + IA
                </span>
              ) : (
                <>
                  <span className="font-semibold text-[#57534E]">
                    Plan Gratis:{' '}
                    <strong className={canRunCvAnalysis ? 'text-[#1C1917]' : 'text-[#B91C1C]'}>
                      {cvAnalysesRemaining} de {cvAnalysesLimit}
                    </strong>{' '}
                    análisis restantes este mes
                  </span>
                  <Link to="/planes" className="font-bold text-[#C2590A] hover:underline shrink-0">
                    Pasar a Pro
                  </Link>
                </>
              )}
            </div>

            {!canRunCvAnalysis && !isPro && (
              <div className="rounded-2xl bg-[#FEF3C7] border border-[#FCD34D] p-3.5 space-y-2 text-xs text-[#78350F]">
                <p className="font-bold">Llegaste al límite de 2 análisis gratis este mes.</p>
                <p>
                  Activa tu <strong>Pase Postulante</strong> (desde S/ 15/mes) para análisis
                  ilimitados, reescritura de bullets, descarga .docx Harvard y carta de presentación.
                </p>
                <Link
                  to="/planes"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C2590A] hover:bg-[#A54907] text-white font-bold"
                >
                  <Crown className="w-3.5 h-3.5" />
                  Activar Pase Postulante
                </Link>
              </div>
            )}

            {analysisError && (
              <p className="text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3.5 py-2.5">
                {analysisError}
              </p>
            )}

            <button
              id="btn-analyze-cv"
              type="button"
              disabled={analyzing || parsingFile || !canRunCvAnalysis}
              onClick={handleAnalyze}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-[#C2590A] hover:bg-[#A54907] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm sm:text-base shadow-xs transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              {analyzing
                ? 'Analizando tu CV...'
                : !canRunCvAnalysis
                  ? 'Límite mensual alcanzado (Activa Pro)'
                  : 'Analizar mi CV ahora'}
            </button>
          </div>
        </div>
      </section>

      {/* STEP 2: Results Dashboard */}
      {result && (
        <section
          ref={resultsSectionRef}
          aria-label="Paso 2: Resultados y Formato Harvard"
          className="mt-10 space-y-6"
        >
          {/* Results Header + Engine Badge + Tabs (hidden on print) */}
          <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#E7DFD1]">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-display font-extrabold text-2xl text-[#1C1917]">
                  Diagnóstico de tu CV
                </h2>
                <span
                  id="badge-analysis-engine"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                    result.engine === 'ai'
                      ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                      : 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]'
                  }`}
                >
                  {result.engine === 'ai' ? (
                    <>
                      <Sparkles className="w-3 h-3" />
                      Generado con IA
                    </>
                  ) : (
                    <>
                      <Cpu className="w-3 h-3" />
                      Análisis rápido local
                    </>
                  )}
                </span>
              </div>
              <p className="text-sm text-[#57534E] max-w-2xl">{result.summary}</p>
            </div>

            <div className="inline-flex flex-wrap p-1 rounded-2xl bg-[#F3ECE0] border border-[#E7DFD1] self-start">
              {[
                { id: 'summary', label: 'Resumen ATS y Match', icon: Target },
                { id: 'recommendations', label: 'Recomendaciones', icon: ClipboardCheck },
                { id: 'harvard', label: 'Formato Harvard', icon: FileText },
                { id: 'letter', label: 'Carta / LinkedIn', icon: Send },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = resultTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    id={`tab-result-${tab.id}`}
                    type="button"
                    onClick={() => setResultTab(tab.id as typeof resultTab)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                      active
                        ? 'bg-[#1C1917] text-white'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* TAB 1: ATS & Match Summary */}
          {resultTab === 'summary' && (
            <div className="no-print space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <ScoreRing label="Compatibilidad ATS" score={result.scores.ats} accent="#C2590A" />
                <ScoreRing label="Formato Harvard" score={result.scores.harvard} accent="#047857" />
                <ScoreRing label="Match con el puesto" score={result.scores.match} accent="#0F4C81" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Strengths */}
                <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-3">
                  <h3 className="font-display font-bold text-base text-[#1C1917] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#047857]" />
                    Fortalezas detectadas
                  </h3>
                  <ul className="space-y-2">
                    {result.strengths.map((item, idx) => (
                      <li key={idx} className="text-sm text-[#44403C] flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#047857] mt-2 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Critical Alerts */}
                <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-3">
                  <h3 className="font-display font-bold text-base text-[#1C1917] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#C2590A]" />
                    Alertas críticas
                  </h3>
                  {result.criticalAlerts.length === 0 ? (
                    <p className="text-sm text-[#047857] font-medium">
                      ¡Sin alertas críticas! Tu CV tiene muy buena base técnica.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {result.criticalAlerts.map((item, idx) => (
                        <li key={idx} className="text-sm text-[#44403C] flex items-start gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#B91C1C] mt-2 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Keywords Matched vs Missing */}
              <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-5">
                <h3 className="font-display font-bold text-base sm:text-lg text-[#1C1917]">
                  Palabras clave del puesto objetivo
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-[#047857] mb-2.5">
                      Sí tienes en tu CV ({result.keywords.matched.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {result.keywords.matched.length > 0 ? (
                        result.keywords.matched.map((kw) => (
                          <span
                            key={kw}
                            className="px-2.5 py-1 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-semibold text-[#065F46]"
                          >
                            ✓ {kw}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#78716C]">
                          Pega una descripción del puesto para ver coincidencias exactas.
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-[#B91C1C] mb-2.5">
                      Faltantes o por reforzar ({result.keywords.missing.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {result.keywords.missing.length > 0 ? (
                        result.keywords.missing.map((kw) => (
                          <span
                            key={kw}
                            className="px-2.5 py-1 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#991B1B]"
                          >
                            + {kw}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#047857] font-semibold">
                          ¡Cubres las palabras clave detectadas!
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {result.keywords.integrationTips.length > 0 && (
                  <div className="pt-4 border-t border-[#F3ECE0] space-y-1.5">
                    <p className="text-xs font-bold text-[#1C1917]">
                      Cómo integrarlas sin inventar experiencia:
                    </p>
                    {result.keywords.integrationTips.map((tip, idx) => (
                      <p key={idx} className="text-xs sm:text-sm text-[#57534E]">
                        • {tip}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              {/* Harvard Checklist */}
              <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-3.5">
                <h3 className="font-display font-bold text-base sm:text-lg text-[#1C1917]">
                  Checklist de Formato Harvard
                </h3>
                <div className="divide-y divide-[#F3ECE0]">
                  {result.harvardChecklist.map((check) => (
                    <div key={check.id} className="py-3 flex items-start gap-3">
                      {check.status === 'pass' ? (
                        <CheckCircle2 className="w-5 h-5 text-[#047857] shrink-0 mt-0.5" />
                      ) : check.status === 'warn' ? (
                        <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="text-sm font-bold text-[#1C1917]">{check.label}</p>
                        <p className="text-xs sm:text-sm text-[#57534E] mt-0.5">{check.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Prioritized Recommendations + Pro Bullet Rewrites */}
          {resultTab === 'recommendations' && (
            <div className="no-print space-y-4">
              {/* Pro AI Bullet Rewrites */}
              <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-4 bg-[#FFFDF8]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-base text-[#1C1917] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#C2590A]" />
                    Reescritura automática de bullets (Verbo + Tarea + Impacto)
                  </h3>
                  <span className="px-2 py-0.5 rounded-md bg-[#FEF3C7] text-[#92400E] text-[10px] font-extrabold">
                    PRO
                  </span>
                </div>

                {isPro && result.rewrittenBullets && result.rewrittenBullets.length > 0 ? (
                  <div className="space-y-3">
                    {result.rewrittenBullets.map((b, idx) => (
                      <div key={idx} className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="rounded-2xl bg-[#FAF6EE] border border-[#E7DFD1] p-3.5">
                          <span className="text-[11px] font-bold uppercase text-[#78716C]">
                            Bullet original
                          </span>
                          <p className="text-xs sm:text-sm text-[#44403C] mt-1">{b.original}</p>
                        </div>
                        <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-3.5">
                          <span className="text-[11px] font-bold uppercase text-[#047857]">
                            Reescritura Pro (Harvard)
                          </span>
                          <p className="text-xs sm:text-sm text-[#1C1917] font-medium mt-1">
                            {b.improved}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-[#FAF6EE] border border-[#E7DFD1] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#57534E]">
                      <Lock className="w-4 h-4 text-[#C2590A] shrink-0 mt-0.5" />
                      <p>
                        Desbloquea la <strong>reescritura automática de tus viñetas con IA</strong>{' '}
                        activando tu Pase Postulante.
                      </p>
                    </div>
                    <Link
                      to="/planes"
                      className="px-3.5 py-2 rounded-xl bg-[#C2590A] hover:bg-[#A54907] text-white text-xs font-bold shrink-0 text-center"
                    >
                      Activar Pro
                    </Link>
                  </div>
                )}
              </div>

              {result.recommendations.map((rec, idx) => (
                <article key={idx} className="surface-card rounded-3xl p-5 sm:p-6 space-y-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold uppercase ${
                        rec.priority === 'alta'
                          ? 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]'
                          : rec.priority === 'media'
                            ? 'bg-[#FEF3C7] text-[#92400E] border border-[#FCD34D]'
                            : 'bg-[#FAF6EE] text-[#57534E] border border-[#E7DFD1]'
                      }`}
                    >
                      Prioridad {rec.priority}
                    </span>
                    <h3 className="font-display font-bold text-base text-[#1C1917]">{rec.title}</h3>
                  </div>

                  <p className="text-sm text-[#57534E] leading-relaxed">{rec.detail}</p>

                  {rec.before && rec.after && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                      <div className="rounded-2xl bg-[#FEF2F2]/60 border border-[#FECACA] p-3.5">
                        <span className="text-[11px] font-extrabold uppercase text-[#B91C1C]">
                          Antes
                        </span>
                        <p className="text-xs sm:text-sm text-[#44403C] mt-1">{rec.before}</p>
                      </div>
                      <div className="rounded-2xl bg-[#ECFDF5]/70 border border-[#A7F3D0] p-3.5">
                        <span className="text-[11px] font-extrabold uppercase text-[#047857] inline-flex items-center gap-1">
                          Después <ArrowRight className="w-3 h-3" /> Formato Harvard
                        </span>
                        <p className="text-xs sm:text-sm text-[#1C1917] font-medium mt-1">
                          {rec.after}
                        </p>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}

          {/* TAB 3: Classic Harvard Resume Preview (Printable A4 + Pro .docx) */}
          {resultTab === 'harvard' && (
            <div className="space-y-4">
              <div className="no-print flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-[#57534E]">
                  Plantilla clásica de una columna optimizada para ATS y lectura rápida.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    id="btn-copy-harvard"
                    type="button"
                    onClick={handleCopyHarvard}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-[#D6C7B2] hover:border-[#1C1917] text-xs sm:text-sm font-bold text-[#1C1917] transition-colors"
                  >
                    {copiedHarvard ? (
                      <>
                        <Check className="w-4 h-4 text-[#047857]" />
                        <span className="text-[#047857]">Texto copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copiar texto</span>
                      </>
                    )}
                  </button>

                  {isPro ? (
                    <button
                      id="btn-export-docx"
                      type="button"
                      disabled={exportingDocx}
                      onClick={handleExportDocx}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#047857] hover:bg-[#065F46] disabled:opacity-60 text-white text-xs sm:text-sm font-bold transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      <span>{exportingDocx ? 'Generando .docx...' : 'Exportar .docx editable'}</span>
                    </button>
                  ) : (
                    <Link
                      to="/planes"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] border border-[#FCD34D] text-[#92400E] text-xs sm:text-sm font-bold transition-colors"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Exportar .docx (Pro)</span>
                    </Link>
                  )}

                  <button
                    id="btn-print-harvard"
                    type="button"
                    onClick={handlePrintHarvard}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#1C1917] hover:bg-[#292524] text-white text-xs sm:text-sm font-bold transition-colors"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Imprimir / PDF</span>
                  </button>
                </div>
              </div>

              {/* A4 Harvard Sheet */}
              <div
                id="harvard-resume-sheet"
                className="bg-white border border-[#E7DFD1] rounded-2xl shadow-sm max-w-[820px] mx-auto p-7 sm:p-12 text-[#111111]"
                style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
              >
                {/* Header */}
                <div className="text-center pb-3 border-b border-[#111111]">
                  <h3 className="text-2xl font-bold tracking-wide uppercase">
                    {result.harvardResume.fullName}
                  </h3>
                  <p
                    className="text-xs sm:text-[13px] text-[#333333] mt-1"
                    style={{ fontFamily: 'Inter, sans-serif' }}
                  >
                    {result.harvardResume.contactLine}
                  </p>
                </div>

                {/* Optional Summary */}
                {result.harvardResume.summary && (
                  <div className="mt-4">
                    <h4 className="text-xs font-bold uppercase tracking-widest border-b border-[#CCCCCC] pb-1">
                      Perfil Profesional
                    </h4>
                    <p className="text-[13px] leading-relaxed mt-2">
                      {result.harvardResume.summary}
                    </p>
                  </div>
                )}

                {/* Education */}
                {result.harvardResume.education.length > 0 && (
                  <div className="mt-5">
                    <h4 className="text-xs font-bold uppercase tracking-widest border-b border-[#CCCCCC] pb-1">
                      Educación
                    </h4>
                    <div className="mt-2.5 space-y-3">
                      {result.harvardResume.education.map((edu, idx) => (
                        <div key={idx}>
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="font-bold text-sm">{edu.institution}</span>
                            <span className="text-xs text-[#444444]">{edu.period}</span>
                          </div>
                          <p className="italic text-[13px]">{edu.degree}</p>
                          {edu.details.length > 0 && (
                            <ul className="list-disc pl-5 mt-1 space-y-0.5 text-[13px]">
                              {edu.details.map((d, i) => (
                                <li key={i}>{d}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Experience */}
                {result.harvardResume.experience.length > 0 && (
                  <div className="mt-5">
                    <h4 className="text-xs font-bold uppercase tracking-widest border-b border-[#CCCCCC] pb-1">
                      Experiencia
                    </h4>
                    <div className="mt-2.5 space-y-3">
                      {result.harvardResume.experience.map((exp, idx) => (
                        <div key={idx}>
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="font-bold text-sm">{exp.organization}</span>
                            <span className="text-xs text-[#444444]">{exp.period}</span>
                          </div>
                          <p className="italic text-[13px]">{exp.role}</p>
                          <ul className="list-disc pl-5 mt-1 space-y-1 text-[13px] leading-snug">
                            {exp.bullets.map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Projects */}
                {result.harvardResume.projects.length > 0 && (
                  <div className="mt-5">
                    <h4 className="text-xs font-bold uppercase tracking-widest border-b border-[#CCCCCC] pb-1">
                      Proyectos y Actividades Extracurriculares
                    </h4>
                    <div className="mt-2.5 space-y-3">
                      {result.harvardResume.projects.map((proj, idx) => (
                        <div key={idx}>
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="font-bold text-sm">{proj.organization}</span>
                            <span className="text-xs text-[#444444]">{proj.period}</span>
                          </div>
                          <p className="italic text-[13px]">{proj.role}</p>
                          <ul className="list-disc pl-5 mt-1 space-y-1 text-[13px] leading-snug">
                            {proj.bullets.map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Skills & Languages */}
                {(result.harvardResume.skills.length > 0 ||
                  result.harvardResume.languages.length > 0) && (
                  <div className="mt-5">
                    <h4 className="text-xs font-bold uppercase tracking-widest border-b border-[#CCCCCC] pb-1">
                      Habilidades e Idiomas
                    </h4>
                    <div className="mt-2 space-y-1 text-[13px]">
                      {result.harvardResume.skills.length > 0 && (
                        <p>
                          <strong>Habilidades técnicas:</strong>{' '}
                          {result.harvardResume.skills.join(', ')}
                        </p>
                      )}
                      {result.harvardResume.languages.length > 0 && (
                        <p>
                          <strong>Idiomas:</strong> {result.harvardResume.languages.join(', ')}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: Cover Letter & LinkedIn Recruiter Message (Pro) */}
          {resultTab === 'letter' && (
            <div className="no-print space-y-4">
              {isPro && result.coverLetter ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display font-bold text-base text-[#1C1917]">
                        Carta de presentación (Correo)
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleCopyLetter('email', result.coverLetter!.emailLetter)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#1C1917] text-white text-xs font-bold"
                      >
                        {copiedLetterKey === 'email' ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#34D399]" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copiar
                          </>
                        )}
                      </button>
                    </div>
                    <textarea
                      readOnly
                      rows={10}
                      value={result.coverLetter.emailLetter}
                      className="w-full p-3.5 rounded-2xl bg-[#FFFDF8] border border-[#E7DFD1] text-xs sm:text-sm text-[#1C1917] leading-relaxed"
                    />
                  </div>

                  <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display font-bold text-base text-[#1C1917]">
                        Mensaje corto para reclutador (LinkedIn)
                      </h3>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyLetter('linkedin', result.coverLetter!.linkedinShortMessage)
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#047857] text-white text-xs font-bold"
                      >
                        {copiedLetterKey === 'linkedin' ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copiar
                          </>
                        )}
                      </button>
                    </div>
                    <textarea
                      readOnly
                      rows={6}
                      value={result.coverLetter.linkedinShortMessage}
                      className="w-full p-3.5 rounded-2xl bg-[#FFFDF8] border border-[#E7DFD1] text-xs sm:text-sm text-[#1C1917] leading-relaxed"
                    />
                  </div>
                </div>
              ) : (
                <div className="surface-card rounded-3xl p-8 text-center space-y-3 bg-[#FFFDF8]">
                  <Lock className="w-8 h-8 text-[#C2590A] mx-auto" />
                  <h3 className="font-display font-bold text-xl text-[#1C1917]">
                    Generador de Carta y Mensaje LinkedIn (Pro)
                  </h3>
                  <p className="text-sm text-[#57534E] max-w-md mx-auto">
                    Con tu <strong>Pase Postulante</strong> generamos automáticamente una carta de
                    presentación y un mensaje corto personalizado para el reclutador según la
                    vacante elegida.
                  </p>
                  <Link
                    to="/planes"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#C2590A] hover:bg-[#A54907] text-white text-sm font-bold"
                  >
                    <Crown className="w-4 h-4" />
                    Activar Pase Postulante
                  </Link>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </main>
  );
}

export default CvAnalyzerPage;
