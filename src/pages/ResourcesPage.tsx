import { useState } from 'react';
import { Check, Copy, Download, FileText, Mail, Users } from 'lucide-react';
import { Mascot } from '../components/Mascot';
import { usePageMeta } from '../hooks/usePageMeta';
import type { HarvardResume } from '../types/cv';
import { exportHarvardResumeToDocx } from '../utils/harvardDocxExport';

const TEMPLATE_HARVARD_RESUME: HarvardResume = {
  fullName: 'NOMBRE Y APELLIDOS',
  contactLine: 'Lima, Perú | tu.correo@universidad.edu.pe | +51 999 888 777 | linkedin.com/in/tuperfil',
  summary:
    'Estudiante de [X] ciclo de [Tu Carrera] en [Tu Universidad] con enfoque en [Área objetivo]. Experiencia académica en [Herramienta 1, Herramienta 2] y orientación a resultados.',
  education: [
    {
      institution: 'Universidad [Nombre de tu Universidad] — Lima, Perú',
      degree: 'Bachiller en curso de [Tu Carrera] ([Ciclo actual], Tercio/Quinto Superior)',
      period: '2022 – Actualidad',
      details: [
        'Cursos relevantes: [Curso 1], [Curso 2], [Curso 3].',
        'Reconocimiento o beca académica (opcional).',
      ],
    },
  ],
  experience: [
    {
      organization: 'Nombre de la Empresa u Organización Estudiantil',
      role: 'Practicante / Coordinador(a) de [Área]',
      period: 'Mar 2025 – Actualidad',
      bullets: [
        'Automaticé [tipo de reporte/proceso] usando [Excel/SQL/Power BI], reduciendo el tiempo de ejecución en [X]%.',
        'Coordiné con [N] áreas/proveedores la entrega de [proyecto/evento] cumpliendo el 100% del cronograma.',
      ],
    },
  ],
  projects: [
    {
      organization: 'Proyecto Académico Destacado',
      role: 'Líder de Análisis / Desarrollo',
      period: '2025',
      bullets: [
        'Diseñé [dashboard/modelo/prototipo] en [herramienta] analizando [N] registros para proponer [mejora concreta].',
      ],
    },
  ],
  skills: ['Excel Avanzado', 'SQL Intermedio', 'Power BI', 'Python Básico', 'Figma / Notion'],
  languages: ['Español (Nativo)', 'Inglés (Intermedio B2)'],
  plainText: '',
};

const COLD_TEMPLATES = [
  {
    id: 'dm-linkedin',
    title: 'DM corto en LinkedIn a reclutador(a)',
    context: 'Ideal justo después de postular en el portal oficial.',
    text: `Hola [Nombre], ¿cómo estás? Acabo de postular a la convocatoria de [Nombre del Puesto] en [Empresa]. Soy estudiante de [X] ciclo de [Carrera] y tengo experiencia en proyectos con [Herramienta 1] y [Herramienta 2]. Me encantaría compartirte mi CV por aquí si te resulta útil. ¡Muchas gracias por tu tiempo!`,
  },
  {
    id: 'email-direct',
    title: 'Correo directo de postulación (con CV adjunto)',
    context: 'Cuando la convocatoria pide enviar CV por correo electrónico.',
    text: `Asunto: Postulación [Nombre del Puesto] – [Tu Nombre y Apellido]

Estimado equipo de Selección de [Empresa],

Adjunto mi CV para postular a la posición de [Nombre del Puesto]. Actualmente curso el [X] ciclo de [Carrera] en [Universidad] y he desarrollado proyectos enfocados en [Área/Habilidad clave], logrando [breve resultado concreto].

Cuento con disponibilidad para [modalidad / 30 horas semanales] y muchas ganas de aportar al equipo. Quedo atento(a) a cualquier consulta.

Saludos cordiales,
[Tu Nombre]
[Tu Celular] | [Enlace LinkedIn]`,
  },
  {
    id: 'followup',
    title: 'Mensaje de seguimiento (7–10 días después)',
    context: 'Para reactivar tu postulación con cordialidad sin parecer insistente.',
    text: `Hola [Nombre], espero que estés teniendo una gran semana. Te escribo brevemente para reiterar mi interés en la posición de [Nombre del Puesto] en [Empresa], a la cual postulé hace unos días. Quedo a total disposición por si necesitan algún documento adicional o coordinar una breve conversación. ¡Gracias!`,
  },
];

const ASSESSMENT_CHECKLIST = [
  'Lee el caso completo en los primeros 3 minutos y subraya el objetivo central y la restricción de tiempo/presupuesto.',
  'Propón una estructura simple al inicio (ej. "Dividamos 5 min para analizar, 10 min para decidir y 5 min para preparar la presentación").',
  'Invita a hablar a compañeros que aún no han participado: los evaluadores premian el liderazgo colaborativo, no al que grita más.',
  'Cuida el tiempo visiblemente ("Nos quedan 4 minutos, cerremos los 3 puntos clave").',
  'Sustenta tus ideas con al menos un dato o criterio del caso (costo, impacto, cliente o viabilidad).',
  'Mantén cámara encendida, buena luz y contacto visual si la dinámica es virtual (Zoom/Teams).',
];

export function ResourcesPage() {
  const [downloadingDocx, setDownloadingDocx] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [checkedTips, setCheckedTips] = useState<number[]>([0]);

  usePageMeta({
    title: 'Recursos y Plantillas Gratis para Practicantes en Perú | ChambaPre',
    description:
      'Descarga gratis nuestra plantilla de CV Formato Harvard en Word (.docx), copia 3 correos/DMs en frío para reclutadores y prepárate para Assessment Centers en Perú.',
    canonicalPath: '/recursos',
    robots: 'index, follow',
  });

  const handleDownloadTemplate = async () => {
    setDownloadingDocx(true);
    try {
      await exportHarvardResumeToDocx(TEMPLATE_HARVARD_RESUME);
    } finally {
      setDownloadingDocx(false);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-3 sm:px-6 pt-6 sm:pt-10 space-y-8">
      {/* Hero */}
      <section className="surface-card rounded-3xl p-5 sm:p-8 bg-[#FFFDF8] flex flex-col-reverse md:flex-row items-center justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-[#047857] mb-2">
            Kit gratuito de postulación • ChambaPre
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-4xl text-[#1C1917] tracking-tight leading-tight">
            Plantillas y Recursos Gratis para Conseguir Prácticas
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] mt-2.5">
            Descarga la plantilla editable de CV Harvard en Word, copia mensajes probados para
            reclutadores y repasa el checklist de dinámicas grupales.
          </p>
        </div>
        <Mascot size="lg" className="shrink-0" />
      </section>

      {/* 1. Harvard CV Template .docx Download */}
      <section className="surface-card rounded-3xl p-6 sm:p-8 bg-white flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-bold text-[#065F46]">
            <FileText className="w-3.5 h-3.5" />
            Archivo Word (.docx) 100% editable
          </span>
          <h2 className="font-display font-bold text-xl sm:text-2xl text-[#1C1917]">
            Plantilla de CV Formato Harvard (Perú)
          </h2>
          <p className="text-sm text-[#57534E] leading-relaxed">
            Una columna, tipografía limpia compatible con filtros ATS, sin foto ni tablas que rompan
            la lectura automática. Lista para abrir en Word o Google Docs y completar tus datos.
          </p>
        </div>

        <button
          id="btn-download-harvard-template"
          type="button"
          disabled={downloadingDocx}
          onClick={handleDownloadTemplate}
          className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#C2590A] hover:bg-[#A54907] disabled:opacity-60 text-white font-bold text-sm shrink-0 transition-colors"
        >
          <Download className="w-4 h-4" />
          {downloadingDocx ? 'Generando plantilla...' : 'Descargar CV Harvard (.docx)'}
        </button>
      </section>

      {/* 2. Cold Email / LinkedIn DM Templates */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Mail className="w-5 h-5 text-[#C2590A]" />
          <h2 className="font-display font-bold text-xl text-[#1C1917]">
            3 Plantillas de Correo y DM en frío para Reclutadores
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {COLD_TEMPLATES.map((tpl) => (
            <article
              key={tpl.id}
              className="surface-card rounded-3xl p-5 flex flex-col justify-between gap-4 bg-[#FFFDF8]"
            >
              <div className="space-y-2">
                <h3 className="font-display font-bold text-base text-[#1C1917]">{tpl.title}</h3>
                <p className="text-xs text-[#78716C]">{tpl.context}</p>
                <pre className="whitespace-pre-wrap font-sans text-xs text-[#44403C] bg-white border border-[#E7DFD1] rounded-2xl p-3.5 leading-relaxed">
                  {tpl.text}
                </pre>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(tpl.id, tpl.text)}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#1C1917] hover:bg-[#292524] text-white text-xs font-bold transition-colors"
              >
                {copiedId === tpl.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#34D399]" />
                    ¡Plantilla copiada!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copiar plantilla
                  </>
                )}
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* 3. Assessment Center Checklist */}
      <section className="surface-card rounded-3xl p-6 sm:p-8 bg-white space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] text-[#047857] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-bold text-xl text-[#1C1917]">
              Checklist para Dinámicas Grupales (Assessment Centers)
            </h2>
            <p className="text-xs text-[#57534E]">
              Muy frecuentes en procesos de banca, consumo masivo y retail en Perú.
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          {ASSESSMENT_CHECKLIST.map((tip, idx) => {
            const checked = checkedTips.includes(idx);
            return (
              <label
                key={idx}
                className={`flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer transition-colors ${
                  checked
                    ? 'bg-[#ECFDF5]/60 border-[#A7F3D0]'
                    : 'bg-[#FAF6EE]/60 border-[#E7DFD1] hover:border-[#D6C7B2]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    setCheckedTips((prev) =>
                      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
                    )
                  }
                  className="mt-0.5 accent-[#047857]"
                />
                <span className="text-xs sm:text-sm text-[#1C1917] leading-relaxed">{tip}</span>
              </label>
            );
          })}
        </div>
      </section>
    </main>
  );
}

export default ResourcesPage;
