import type {
  CvAnalysisRequest,
  CvAnalysisResult,
  CvRecommendation,
  HarvardChecklistItem,
  HarvardEducationEntry,
  HarvardExperienceEntry,
  HarvardResume,
} from '../types/cv';

const STOPWORDS = new Set([
  'para', 'como', 'con', 'sin', 'por', 'los', 'las', 'del', 'una', 'uno', 'unos', 'unas',
  'que', 'este', 'esta', 'estos', 'estas', 'sobre', 'entre', 'hacia', 'desde', 'hasta',
  'pero', 'mas', 'más', 'muy', 'bien', 'ser', 'estar', 'tener', 'hacer', 'puede', 'pueden',
  'debe', 'deben', 'sus', 'nuestro', 'nuestra', 'tu', 'tus', 'al', 'en', 'de', 'el', 'la',
  'y', 'o', 'a', 'e', 'u', 'se', 'su', 'lo', 'le', 'les', 'me', 'mi', 'nos', 'si', 'no',
  'practica', 'práctica', 'practicas', 'prácticas', 'practicante', 'preprofesional',
  'profesional', 'puesto', 'area', 'área', 'equipo', 'empresa', 'peru', 'perú', 'lima',
  'ciclo', 'estudiante', 'egresado', 'egresada', 'bachiller', 'carrera', 'afines',
  'deseable', 'disponibilidad', 'semanales', 'horas', 'modalidad', 'hibrido', 'híbrido',
  'presencial', 'remoto', 'apoyar', 'apoyo', 'participar', 'trabajo', 'nivel', 'basico',
  'básico', 'intermedio', 'avanzado', 'conocimiento', 'conocimientos', 'manejo', 'experiencia',
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'your', 'our', 'will', 'are',
]);

const KNOWN_SKILLS = [
  'sql', 'python', 'excel', 'power bi', 'tableau', 'databricks', 'git', 'github',
  'react', 'typescript', 'javascript', 'node', 'java', 'c#', 'aws', 'azure', 'gcp',
  'figma', 'ux', 'ui', 'wireframes', 'prototipos', 'design system', 'scrum', 'agile',
  'sap', 'erp', 'nielsen', 'kantar', 'google analytics', 'meta ads', 'google ads', 'seo',
  'trade marketing', 'sell-out', 'pricing', 'revenue', 'kpis', 'kpi', 'dax', 'macros', 'vba',
  'tributacion', 'tributación', 'igv', 'renta', 'codigo tributario', 'sunat', 'derecho administrativo',
  'estados financieros', 'presupuesto', 'fp&a', 'finanzas', 'contabilidad', 'econometria',
  'ingles', 'inglés', 'ingles intermedio', 'ingles avanzado', 'redaccion', 'redacción',
  'licitaciones', 'proveedores', 'api', 'apis', 'rest', 'ci/cd', 'html', 'css', 'tailwind',
];

const ACTION_VERBS = [
  'desarroll', 'implement', 'automatiz', 'optimiz', 'analiz', 'diseñ', 'gestion', 'lider',
  'coordin', 'elabor', 'constru', 'mejor', 'reduc', 'increment', 'aument', 'cre', 'ejecut',
  'evalu', 'model', 'estructur', 'document', 'present', 'negoci', 'impuls', 'integr',
  'developed', 'built', 'led', 'designed', 'automated', 'improved', 'analyzed', 'managed',
];

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function clamp(val: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function extractTargetKeywords(jobTitle: string, jobDescription: string): string[] {
  const combined = `${jobTitle}\n${jobDescription}`;
  const normCombined = normalize(combined);
  const found = new Map<string, string>();

  // 1. Prioritize known Peruvian internship / tech / business skills
  for (const skill of KNOWN_SKILLS) {
    const normSkill = normalize(skill);
    const regex = new RegExp(`(^|[^a-z0-9])${normSkill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`, 'i');
    if (regex.test(normCombined)) {
      const display = skill.length <= 4 ? skill.toUpperCase() : skill[0].toUpperCase() + skill.slice(1);
      found.set(normSkill, display);
    }
  }

  // 2. Add frequent domain words from the job description
  const tokens = combined.match(/[A-Za-zÁÉÍÓÚáéíóúÑñ#+]{4,}/g) || [];
  const freq = new Map<string, { label: string; count: number }>();

  for (const token of tokens) {
    const norm = normalize(token);
    if (STOPWORDS.has(norm) || norm.length < 4 || /^\d+$/.test(norm)) continue;
    const prev = freq.get(norm);
    freq.set(norm, {
      label: prev ? prev.label : token[0].toUpperCase() + token.slice(1).toLowerCase(),
      count: (prev?.count || 0) + 1,
    });
  }

  const rankedTokens = Array.from(freq.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 14);

  for (const [norm, data] of rankedTokens) {
    if (found.size >= 16) break;
    if (!found.has(norm)) {
      found.set(norm, data.label);
    }
  }

  return Array.from(found.values()).slice(0, 14);
}

function buildHarvardPlainText(resume: Omit<HarvardResume, 'plainText'>): string {
  const lines: string[] = [];
  lines.push(resume.fullName.toUpperCase());
  if (resume.contactLine) lines.push(resume.contactLine);
  lines.push('');

  if (resume.summary) {
    lines.push('PERFIL PROFESIONAL');
    lines.push('------------------------------------------------------------');
    lines.push(resume.summary);
    lines.push('');
  }

  if (resume.education.length > 0) {
    lines.push('EDUCACIÓN');
    lines.push('------------------------------------------------------------');
    for (const edu of resume.education) {
      lines.push(`${edu.institution}${edu.period ? ` | ${edu.period}` : ''}`);
      if (edu.degree) lines.push(edu.degree);
      for (const d of edu.details) lines.push(`• ${d}`);
      lines.push('');
    }
  }

  if (resume.experience.length > 0) {
    lines.push('EXPERIENCIA');
    lines.push('------------------------------------------------------------');
    for (const exp of resume.experience) {
      lines.push(`${exp.organization}${exp.period ? ` | ${exp.period}` : ''}`);
      if (exp.role) lines.push(exp.role);
      for (const b of exp.bullets) lines.push(`• ${b}`);
      lines.push('');
    }
  }

  if (resume.projects.length > 0) {
    lines.push('PROYECTOS Y ACTIVIDADES EXTRACURRICULARES');
    lines.push('------------------------------------------------------------');
    for (const proj of resume.projects) {
      lines.push(`${proj.organization}${proj.period ? ` | ${proj.period}` : ''}`);
      if (proj.role) lines.push(proj.role);
      for (const b of proj.bullets) lines.push(`• ${b}`);
      lines.push('');
    }
  }

  if (resume.skills.length > 0 || resume.languages.length > 0) {
    lines.push('HABILIDADES E IDIOMAS');
    lines.push('------------------------------------------------------------');
    if (resume.skills.length > 0) {
      lines.push(`Habilidades técnicas: ${resume.skills.join(', ')}`);
    }
    if (resume.languages.length > 0) {
      lines.push(`Idiomas: ${resume.languages.join(', ')}`);
    }
  }

  return lines.join('\n').trim();
}

function parseCvIntoHarvardStructure(cvText: string, matchedSkills: string[]): HarvardResume {
  const rawLines = cvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  // Name guess: first short non-contact line
  const emailMatch = cvText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = cvText.match(/(?:\+?51[\s-]?)?9\d{2}[\s-]?\d{3}[\s-]?\d{3}/);
  const linkedinMatch = cvText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const githubMatch = cvText.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9_-]+/i);

  const nameCandidate =
    rawLines.find(
      (line) =>
        line.length >= 4 &&
        line.length <= 55 &&
        !line.includes('@') &&
        !/^(curriculum|cv|hoja de vida)/i.test(line) &&
        !/\d{6,}/.test(line)
    ) || 'Tu Nombre Completo';

  const contactParts: string[] = ['Lima, Perú'];
  if (emailMatch) contactParts.push(emailMatch[0]);
  if (phoneMatch) contactParts.push(phoneMatch[0]);
  if (linkedinMatch) contactParts.push(linkedinMatch[0].replace(/^https?:\/\//, ''));
  if (githubMatch) contactParts.push(githubMatch[0].replace(/^https?:\/\//, ''));

  // Partition lines by common Spanish/English section headings
  type SectionKey = 'header' | 'summary' | 'education' | 'experience' | 'projects' | 'skills' | 'languages';
  const sections: Record<SectionKey, string[]> = {
    header: [],
    summary: [],
    education: [],
    experience: [],
    projects: [],
    skills: [],
    languages: [],
  };

  let currentSection: SectionKey = 'header';
  const headingMatchers: Array<{ key: SectionKey; regex: RegExp }> = [
    { key: 'summary', regex: /^(perfil|resumen|sobre mi|sobre mí|objetivo|summary|profile)\b/i },
    { key: 'education', regex: /^(educacion|educación|formacion|formación|estudios|education)\b/i },
    { key: 'experience', regex: /^(experiencia|trayectoria|historial laboral|experience)\b/i },
    { key: 'projects', regex: /^(proyectos|actividades|voluntariado|liderazgo|projects)\b/i },
    { key: 'skills', regex: /^(habilidades|competencias|herramientas|tecnologias|tecnologías|skills|cursos|certificaciones)\b/i },
    { key: 'languages', regex: /^(idiomas|languages)\b/i },
  ];

  for (const line of rawLines) {
    const cleanLine = line.replace(/^[-•*▪●▸\s]+/, '').trim();
    const normLine = normalize(cleanLine);
    const matchedHeading =
      cleanLine.length <= 42
        ? headingMatchers.find((h) => h.regex.test(normLine))
        : undefined;

    if (matchedHeading) {
      currentSection = matchedHeading.key;
      continue;
    }
    sections[currentSection].push(cleanLine);
  }

  const education: HarvardEducationEntry[] = [];
  if (sections.education.length > 0) {
    const periodLine = sections.education.find((l) => /20\d{2}/.test(l));
    const periodMatch = periodLine?.match(/(20\d{2}\s*[-–]\s*(?:20\d{2}|actualidad|presente|actual)|20\d{2})/i);
    education.push({
      institution: sections.education[0] || 'Universidad (completar institución)',
      degree: sections.education[1] || 'Carrera universitaria / Ciclo actual',
      period: periodMatch ? periodMatch[0] : '2022 – Actualidad',
      details: sections.education.slice(2, 5),
    });
  } else {
    education.push({
      institution: 'Universidad [Nombre de tu Universidad]',
      degree: 'Estudiante de [Tu Carrera] — [Ciclo actual]',
      period: '2022 – Actualidad',
      details: ['Cursos relevantes alineados al puesto objetivo.'],
    });
  }

  const buildEntries = (lines: string[], fallbackTitle: string): HarvardExperienceEntry[] => {
    if (lines.length === 0) return [];
    const bullets = lines.slice(1, 5).map((line) => line.replace(/^[-•*▪●▸\s]+/, ''));
    const periodMatch = lines[0].match(/(20\d{2}\s*[-–]\s*(?:20\d{2}|actualidad|presente)|20\d{2})/i);
    return [
      {
        organization: lines[0].replace(periodMatch?.[0] || '', '').trim() || fallbackTitle,
        role: fallbackTitle,
        period: periodMatch ? periodMatch[0] : '2025 – 2026',
        bullets:
          bullets.length > 0
            ? bullets
            : ['Detalla tus responsabilidades iniciando con un verbo de acción y un resultado medible.'],
      },
    ];
  };

  const experience = buildEntries(sections.experience, 'Practicante / Colaborador');
  const projects = buildEntries(sections.projects, 'Proyecto Académico / Extracurricular');

  const extractedSkills = new Set<string>(matchedSkills);
  for (const line of sections.skills) {
    line
      .split(/[,|•;/]/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2 && s.length <= 32)
      .forEach((s) => extractedSkills.add(s));
  }

  const languages: string[] = [];
  if (sections.languages.length > 0) {
    languages.push(...sections.languages.slice(0, 3));
  } else if (/ingl[eé]s/i.test(cvText)) {
    const engMatch = cvText.match(/ingl[eé]s\s*(?:b[aá]sico|intermedio|avanzado|c1|b2|b1)?/i);
    languages.push('Español (Nativo)');
    if (engMatch) languages.push(engMatch[0]);
  } else {
    languages.push('Español (Nativo)', 'Inglés (indicar nivel: Básico / Intermedio / Avanzado)');
  }

  const baseResume: Omit<HarvardResume, 'plainText'> = {
    fullName: nameCandidate,
    contactLine: contactParts.join(' | '),
    summary: sections.summary.slice(0, 2).join(' ') || undefined,
    education,
    experience,
    projects,
    skills: Array.from(extractedSkills).slice(0, 12),
    languages,
  };

  return {
    ...baseResume,
    plainText: buildHarvardPlainText(baseResume),
  };
}

export function analyzeCvLocally(request: CvAnalysisRequest): CvAnalysisResult {
  const { cvText, jobTitle, jobDescription, internshipType } = request;
  const normCv = normalize(cvText);
  const words = cvText.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lines = cvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // 1. Contact checks
  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(cvText);
  const hasPhone = /(?:\+?51[\s-]?)?9\d{2}[\s-]?\d{3}[\s-]?\d{3}|\d{7,9}/.test(cvText);
  const hasLinkedIn = /linkedin\.com/i.test(cvText);

  // 2. Section detection
  const hasProfile = /\b(perfil|resumen|sobre mi|objetivo|profile|summary)\b/.test(normCv);
  const hasEducation = /\b(educacion|formacion|universidad|estudios|ciclo|education)\b/.test(normCv);
  const hasExperience = /\b(experiencia|practicante|asistente|analista|experience)\b/.test(normCv);
  const hasProjects = /\b(proyecto|proyectos|voluntariado|extracurricular|projects)\b/.test(normCv);
  const hasSkills = /\b(habilidades|competencias|herramientas|tecnologias|skills|excel|sql|python|figma)\b/.test(normCv);

  // 3. Action verbs & metrics
  const bulletLines = lines.filter((l) => /^[-•*▪●▸]/.test(l) || l.length > 45);
  const actionVerbCount = ACTION_VERBS.filter((stem) => normCv.includes(stem)).length;
  const metricsMatches = cvText.match(/\b\d+(?:[.,]\d+)?\s*(?:%|soles|usuarios|clientes|proyectos|horas|días|meses|k\b|s\/)/gi) || [];
  const hasWeirdSymbols = /[★☆✓✔✘➜➔➤◆◇►▶■□★]/.test(cvText);
  const hasYearsChronology = (cvText.match(/20\d{2}/g) || []).length >= 2;

  // Check education-before-experience order (key for Preprofesional Harvard format)
  const eduIndex = normCv.search(/\b(educacion|formacion|universidad)\b/);
  const expIndex = normCv.search(/\b(experiencia|experience)\b/);
  const educationFirst = eduIndex !== -1 && (expIndex === -1 || eduIndex < expIndex);

  // 4. Keyword match against target job
  const targetKeywords = extractTargetKeywords(jobTitle, jobDescription);
  const matched: string[] = [];
  const missing: string[] = [];

  for (const kw of targetKeywords) {
    const normKw = normalize(kw);
    if (normCv.includes(normKw)) {
      matched.push(kw);
    } else {
      missing.push(kw);
    }
  }

  const matchScore =
    targetKeywords.length > 0
      ? clamp((matched.length / targetKeywords.length) * 100, 15, 98)
      : 70;

  // 5. ATS Score (0-100)
  let atsScore = 25;
  if (hasEmail) atsScore += 10;
  if (hasPhone) atsScore += 8;
  if (hasLinkedIn) atsScore += 7;
  const sectionsDetected = [hasProfile, hasEducation, hasExperience, hasProjects, hasSkills].filter(Boolean).length;
  atsScore += sectionsDetected * 6; // up to 30
  if (wordCount >= 160 && wordCount <= 650) atsScore += 10;
  else if (wordCount >= 100 && wordCount <= 900) atsScore += 5;
  if (actionVerbCount >= 3) atsScore += 6;
  if (metricsMatches.length >= 2) atsScore += 6;
  if (hasWeirdSymbols) atsScore -= 8;
  atsScore = clamp(atsScore, 20, 98);

  // 6. Harvard Checklist & Score
  const harvardChecklist: HarvardChecklistItem[] = [
    {
      id: 'one-page',
      label: 'Extensión concisa (1 página recomendada)',
      status: wordCount >= 140 && wordCount <= 620 ? 'pass' : wordCount > 620 ? 'warn' : 'fail',
      detail:
        wordCount > 620
          ? `Tu CV tiene ~${wordCount} palabras. Para prácticas en Perú, Harvard recomienda 1 sola página (300–550 palabras).`
          : wordCount < 140
            ? `Detectamos solo ${wordCount} palabras; falta contexto de educación, proyectos o logros.`
            : `Buena extensión (~${wordCount} palabras), ideal para mantenerse en 1 página.`,
    },
    {
      id: 'edu-order',
      label:
        internshipType === 'pre'
          ? 'Educación primero (ideal para Preprofesional)'
          : 'Orden cronológico inverso claro',
      status: internshipType === 'pre' ? (educationFirst ? 'pass' : 'warn') : hasYearsChronology ? 'pass' : 'warn',
      detail:
        internshipType === 'pre'
          ? educationFirst
            ? 'Tu sección de Educación aparece antes de Experiencia, siguiendo el estándar Harvard para universitarios.'
            : 'Para prácticas preprofesionales, coloca Educación (universidad, carrera y ciclo) antes que Experiencia.'
          : hasYearsChronology
            ? 'Se detectaron rangos de años claros para orden cronológico inverso.'
            : 'Agrega fechas claras (Mes/Año – Mes/Año) ordenadas de lo más reciente a lo más antiguo.',
    },
    {
      id: 'action-metrics',
      label: 'Viñetas orientadas a logros (verbo + impacto)',
      status: actionVerbCount >= 3 && metricsMatches.length >= 2 ? 'pass' : actionVerbCount >= 2 ? 'warn' : 'fail',
      detail:
        actionVerbCount >= 3 && metricsMatches.length >= 2
          ? `Excelente: usas verbos de acción y ${metricsMatches.length} indicadores cuantificables.`
          : 'Reescribe tareas genéricas usando la fórmula: Verbo de acción + Qué hiciste + Impacto numérico (%, S/, tiempo ahorrado).',
    },
    {
      id: 'clean-format',
      label: 'Sin símbolos decorativos, tablas ni foto innecesaria',
      status: hasWeirdSymbols ? 'warn' : 'pass',
      detail: hasWeirdSymbols
        ? 'Detectamos símbolos especiales (★, ✔, flechas) que pueden romper lectores ATS. Usa viñetas simples (•).'
        : 'Texto limpio compatible con ATS. Recuerda mantener 1 columna, sin foto ni barras de porcentaje en habilidades.',
    },
    {
      id: 'headings',
      label: 'Encabezados estándar en mayúsculas',
      status: sectionsDetected >= 4 ? 'pass' : sectionsDetected >= 3 ? 'warn' : 'fail',
      detail:
        sectionsDetected >= 4
          ? 'Tu CV incluye secciones estándar reconocibles por filtros ATS (Educación, Experiencia/Proyectos, Habilidades).'
          : 'Asegúrate de usar títulos estándar en mayúsculas: EDUCACIÓN, EXPERIENCIA, PROYECTOS y HABILIDADES.',
    },
  ];

  const harvardPoints = harvardChecklist.reduce(
    (acc, item) => acc + (item.status === 'pass' ? 20 : item.status === 'warn' ? 11 : 4),
    0
  );
  const harvardScore = clamp(harvardPoints, 20, 98);
  const overall = clamp(atsScore * 0.35 + harvardScore * 0.3 + matchScore * 0.35);

  // 7. Strengths & Critical Alerts
  const strengths: string[] = [];
  if (hasEmail && hasPhone) strengths.push('Datos de contacto básicos presentes y legibles por ATS.');
  if (hasLinkedIn) strengths.push('Incluyes tu perfil de LinkedIn, clave para reclutadores en Perú.');
  if (matched.length >= 3) {
    strengths.push(`Buena alineación inicial: tu CV ya menciona ${matched.slice(0, 4).join(', ')}.`);
  }
  if (actionVerbCount >= 3) strengths.push('Empleas verbos de acción que dan protagonismo a tus logros.');
  if (strengths.length === 0) {
    strengths.push('Tienes una base clara sobre la cual reestructurar tu CV en formato Harvard.');
  }

  const criticalAlerts: string[] = [];
  if (!hasEmail || !hasPhone) {
    criticalAlerts.push('Falta correo profesional o teléfono peruano visible en la cabecera.');
  }
  if (!hasLinkedIn) {
    criticalAlerts.push('No se detectó enlace a LinkedIn (agrega linkedin.com/in/tu-usuario).');
  }
  if (metricsMatches.length === 0) {
    criticalAlerts.push('No se detectaron métricas cuantificables (%, montos, cantidad de reportes o usuarios).');
  }
  if (missing.length >= 4) {
    criticalAlerts.push(`Faltan palabras clave relevantes del puesto (${missing.slice(0, 4).join(', ')}).`);
  }
  if (hasWeirdSymbols) {
    criticalAlerts.push('Se detectaron símbolos gráficos que pueden dificultar la lectura automática ATS.');
  }

  // 8. Integration tips for missing keywords (honest, no fabrication)
  const integrationTips: string[] = [];
  if (missing.length > 0) {
    integrationTips.push(
      `Si manejas alguna de estas herramientas a nivel académico (${missing.slice(0, 3).join(', ')}), inclúyela en la sección HABILIDADES TÉCNICAS indicando tu nivel real.`
    );
    integrationTips.push(
      'Agrega un bloque de PROYECTOS ACADÉMICOS donde demuestres cómo aplicaste metodologías o herramientas pedidas en cursos universitarios.'
    );
    integrationTips.push(
      'No inventes experiencia laboral: usa los términos exactos de la convocatoria solo para describir tareas o cursos que realmente realizaste.'
    );
  } else {
    integrationTips.push('Tu CV cubre muy bien las palabras clave principales de la convocatoria.');
  }

  // 9. Prioritized Actionable Recommendations with Before -> After
  const sampleWeakBullet =
    bulletLines.find((l) => l.length > 25 && l.length < 130 && !/\d+%/.test(l)) ||
    'Apoyé en la elaboración de reportes semanales en Excel para el área.';

  const recommendations: CvRecommendation[] = [];

  if (metricsMatches.length < 2) {
    recommendations.push({
      priority: 'alta',
      title: 'Cuantifica tus logros con la fórmula Harvard (Verbo + Tarea + Impacto)',
      detail:
        'Los reclutadores y filtros ATS priorizan viñetas con resultados concretos en lugar de listas de funciones.',
      before: sampleWeakBullet.replace(/^[-•*]\s*/, ''),
      after:
        'Automaticé 4 reportes semanales en Excel y Power BI, reduciendo el tiempo de consolidación del equipo en un 35%.',
    });
  }

  if (missing.length > 0) {
    recommendations.push({
      priority: 'alta',
      title: `Integra palabras clave clave del puesto (${missing.slice(0, 3).join(', ')})`,
      detail:
        'Usa la terminología exacta de la convocatoria en tus habilidades o proyectos universitarios (solo si realmente los conoces).',
      before: 'Conocimientos básicos de herramientas de oficina y análisis de datos.',
      after: `Manejo de ${missing.slice(0, 3).join(', ')} aplicado en proyectos académicos de análisis y automatización.`,
    });
  }

  if (!hasLinkedIn || !hasEmail) {
    recommendations.push({
      priority: 'alta',
      title: 'Completa tu cabecera de contacto en una sola línea limpia',
      detail:
        'Incluye ciudad (Lima, Perú), correo profesional, celular y URL personalizada de LinkedIn sin íconos gráficos.',
      before: 'Contacto: correo personal sin enlace a LinkedIn',
      after: 'Lima, Perú | nombre.apellido@universidad.edu.pe | +51 999 888 777 | linkedin.com/in/tuperfil',
    });
  }

  if (internshipType === 'pre' && !educationFirst) {
    recommendations.push({
      priority: 'media',
      title: 'Coloca EDUCACIÓN al inicio de tu CV',
      detail:
        'Para prácticas preprofesionales en Perú, las empresas filtran primero por universidad, carrera y ciclo actual (ej. 7mo–9no ciclo).',
    });
  }

  recommendations.push({
    priority: 'baja',
    title: 'Usa una sola columna sin foto ni barras de habilidad',
    detail:
      'El formato Harvard clásico evita columnas dobles, gráficos y fotos para garantizar lectura ATS al 100% y escaneo en menos de 10 segundos.',
  });

  const harvardResume = parseCvIntoHarvardStructure(cvText, matched);

  const summary =
    overall >= 78
      ? `Buen punto de partida (${overall}/100) para ${jobTitle || 'tu práctica objetivo'}. Con pequeños ajustes de palabras clave y métricas, tu CV quedará muy competitivo.`
      : overall >= 58
        ? `Tu CV tiene una base sólida (${overall}/100), pero hay oportunidades claras para mejorar el match ATS y el formato Harvard antes de postular.`
        : `Tu CV necesita una reestructuración rápida (${overall}/100) para pasar filtros ATS y destacar en ${jobTitle || 'convocatorias de prácticas en Perú'}. Usa la vista previa Harvard como base.`;

  const candidateBullets = lines
    .filter((l) => /^[-•*]/.test(l) && l.length > 22)
    .slice(0, 3)
    .map((l) => l.replace(/^[-•*\s]+/, ''));

  const rewrittenBullets = (
    candidateBullets.length > 0
      ? candidateBullets
      : [sampleWeakBullet.replace(/^[-•*\s]+/, '')]
  ).map((orig, idx) => {
    const verbs = ['Optimicé', 'Automaticé', 'Implementé'];
    const verb = verbs[idx % verbs.length];
    const cleanOrig = orig.replace(/^(apoy[eé]\s+en\s+|encargad[oa]\s+de\s+|realizaci[oó]n\s+de\s+)/i, '');
    return {
      original: orig,
      improved: `${verb} ${cleanOrig.charAt(0).toLowerCase() + cleanOrig.slice(1).replace(/\.$/, '')}, mejorando la trazabilidad y reduciendo tiempos operativos en [indicar % o horas].`,
    };
  });

  const targetRoleName = jobTitle || 'Practicante';
  const targetCompanyName = request.jobCompany || 'su equipo';
  const topMatchedStr =
    matched.length > 0 ? matched.slice(0, 4).join(', ') : 'análisis, organización y herramientas digitales';

  const coverLetter = {
    emailLetter: `Estimado equipo de Selección de ${targetCompanyName},\n\nMe dirijo a ustedes con mucho interés para postular a la convocatoria de ${targetRoleName}. Como ${internshipType === 'pre' ? 'estudiante universitario(a)' : 'egresado(a) reciente'}, he desarrollado experiencia práctica y proyectos enfocados en ${topMatchedStr}, alineados a los retos del puesto.\n\nAdjunto mi CV en formato Harvard para su revisión. Agradezco de antemano su tiempo y quedo atento(a) a la oportunidad de conversar en una entrevista.\n\nSaludos cordiales,\n${harvardResume.fullName}`,
    linkedinShortMessage: `Hola, ¿qué tal? Vi la convocatoria de ${targetRoleName} en ${targetCompanyName} y me encantaría postular. Cuento con base sólida en ${topMatchedStr} y mucha motivación por aportar al equipo. ¿Podría compartirte mi CV por aquí? ¡Muchas gracias!`,
  };

  return {
    engine: 'local',
    scores: {
      ats: atsScore,
      harvard: harvardScore,
      match: matchScore,
      overall,
    },
    summary,
    strengths,
    criticalAlerts,
    keywords: {
      matched,
      missing,
      integrationTips,
    },
    harvardChecklist,
    recommendations,
    rewrittenBullets,
    coverLetter,
    harvardResume,
  };
}

export async function analyzeCv(request: CvAnalysisRequest): Promise<CvAnalysisResult> {
  try {
    const res = await fetch('/api/analyze-cv', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });

    if (res.ok) {
      const data = (await res.json()) as Partial<CvAnalysisResult>;
      if (data && data.scores && data.harvardResume) {
        return {
          ...(data as CvAnalysisResult),
          engine: 'ai',
          harvardResume: {
            ...data.harvardResume,
            plainText:
              data.harvardResume.plainText ||
              buildHarvardPlainText(data.harvardResume),
          },
        };
      }
    }
  } catch {
    // Silent fallback to local analyzer when running offline or without serverless function
  }

  return analyzeCvLocally(request);
}
