import type { Internship, InternshipType, ModalityType, SectorType } from '../types/internship';

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

export function getDaysRemaining(deadlineIso: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [year, month, day] = deadlineIso.split('-').map(Number);
  const target = new Date(year, (month || 1) - 1, day || 1);
  target.setHours(0, 0, 0, 0);
  const diffMs = target.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function isClosingSoon(deadlineIso: string): boolean {
  const days = getDaysRemaining(deadlineIso);
  return days >= 0 && days <= 4;
}

export function formatDeadline(deadlineIso: string): string {
  const [year, month, day] = deadlineIso.split('-').map(Number);
  const date = new Date(year, (month || 1) - 1, day || 1);
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function getTypeLabel(type: InternshipType, short = false): string {
  if (short) return type === 'pre' ? 'Pre' : 'Pro';
  return type === 'pre' ? 'Práctica Preprofesional' : 'Práctica Profesional';
}

export function getSectorLabel(sector: SectorType): string {
  return sector === 'privado' ? 'Sector Privado' : 'Sector Público';
}

export function getModalityLabel(modality: ModalityType): string {
  switch (modality) {
    case 'presencial':
      return 'Presencial';
    case 'hibrido':
      return 'Híbrido';
    case 'remoto':
      return 'Remoto';
  }
}

export function buildMailtoHref(internship: Internship): string | null {
  if (!internship.applyEmail) return null;
  const subject = encodeURIComponent(
    internship.applySubject || `Postulación: ${internship.title} - ${internship.company}`
  );
  const body = encodeURIComponent(
    `Estimado equipo de Selección de ${internship.company},\n\nAdjunto mi CV para postular a la convocatoria de ${internship.title}.\n\nQuedo atento(a) a cualquier consulta.\n\nSaludos cordiales,`
  );
  return `mailto:${internship.applyEmail}?subject=${subject}&body=${body}`;
}

export function buildWhatsAppShareUrl(internship: Internship, pageUrl: string): string {
  const text = `Mira esta convocatoria en ChambaPre (@chambapre.pe):\n\n*${internship.title}* en *${internship.company}*\nTipo: ${getTypeLabel(internship.type)} | ${getModalityLabel(internship.modality)} | ${internship.locationDetail}\nCierra: ${formatDeadline(internship.deadline)}\n\nPostula aquí: ${pageUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function generateInstagramCaption(
  internships: Internship[],
  keyword = 'CHAMBA',
  coverTitle = 'Convocatorias Pre/Pro de la semana'
): string {
  const lines: string[] = [
    `${coverTitle} en Perú`,
    '',
    'Te resumimos las mejores prácticas activas para que postules hoy sin perder horas buscando:',
    '',
  ];

  internships.forEach((item, index) => {
    lines.push(
      `${index + 1}. ${item.company} — ${item.title} (${getTypeLabel(item.type, true)} | ${getModalityLabel(item.modality)} | ${item.cityRegion}) • Cierra: ${formatDeadline(item.deadline)}`
    );
  });

  lines.push(
    '',
    `¿Quieres el link directo de postulación y los requisitos completos?`,
    `Comenta "${keyword.toUpperCase()}" y te enviamos el enlace al toque por DM.`,
    '',
    'Guarda este post para revisar las fechas límite y compártelo con ese pata que está buscando prácticas.',
    '',
    'Sigue a @chambapre.pe para convocatorias verificadas cada semana.',
    '',
    '#ChambaPre #PracticasPeru #PracticasPreprofesionales #PracticasProfesionales #EmpleoJovenPeru #UniversitariosPeru #LimaPeru #TrabajoPeru'
  );

  return lines.join('\n');
}
