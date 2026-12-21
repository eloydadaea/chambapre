import type { Internship } from '../types/internship';
import { formatDeadline, getModalityLabel } from './formatters';

function parseNumericStipendPen(stipend?: string): number | null {
  if (!stipend) return null;
  // Matches formats like "S/ 1,250", "S/. 1130", "1,200 soles", "1250 PEN"
  const match = stipend.match(/(?:S\/\.?\s*)?(\d{3,5}(?:[.,]\d{3})*(?:[.,]\d{1,2})?)/i);
  if (!match) return null;

  const raw = match[1];
  // Handle Peru comma thousands separator (e.g. 1,250 or 1,250.50)
  const normalized = raw.includes(',') && raw.indexOf(',') < raw.length - 3
    ? raw.replace(/,/g, '')
    : raw.replace(/,/g, '');

  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 300 || value > 20000) {
    return null;
  }
  return value;
}

export function buildInternshipMetaDescription(internship: Internship): string {
  const modality = getModalityLabel(internship.modality);
  const deadline = formatDeadline(internship.deadline);
  const cleanSummary = internship.summary.trim().replace(/\s+/g, ' ');
  const prefix = `${modality} • ${internship.locationDetail} • Cierra: ${deadline}. `;
  const maxSummaryLen = Math.max(60, 158 - prefix.length);
  const truncatedSummary =
    cleanSummary.length > maxSummaryLen
      ? `${cleanSummary.slice(0, maxSummaryLen - 1).trimEnd()}…`
      : cleanSummary;

  return `${prefix}${truncatedSummary}`;
}

export function buildJobPostingJsonLd(
  internship: Internship,
  canonicalUrl: string
): Record<string, unknown> {
  const descriptionParts: string[] = [internship.summary];

  if (internship.responsibilities.length > 0) {
    descriptionParts.push(`Funciones: ${internship.responsibilities.join(' ')}`);
  }
  if (internship.requirements.length > 0) {
    descriptionParts.push(`Requisitos: ${internship.requirements.join(' ')}`);
  }
  if (internship.benefits.length > 0) {
    descriptionParts.push(`Beneficios: ${internship.benefits.join(', ')}.`);
  }

  const locality =
    internship.modality === 'remoto'
      ? 'Lima'
      : internship.locationDetail.split(',')[0]?.trim() || internship.cityRegion;

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: internship.title,
    description: descriptionParts.join('\n\n'),
    employmentType: 'INTERN',
    validThrough: `${internship.deadline}T23:59:59-05:00`,
    hiringOrganization: {
      '@type': 'Organization',
      name: internship.company,
      ...(internship.applyUrl ? { sameAs: internship.applyUrl } : {}),
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: locality,
        addressRegion: internship.cityRegion === 'Remoto' ? 'Perú' : internship.cityRegion,
        addressCountry: 'PE',
      },
    },
    url: canonicalUrl,
    directApply: Boolean(internship.applyUrl),
  };

  if (internship.publishedAt) {
    jsonLd.datePosted = internship.publishedAt;
  }

  if (internship.modality === 'remoto') {
    jsonLd.jobLocationType = 'TELECOMMUTE';
    jsonLd.applicantLocationRequirements = {
      '@type': 'Country',
      name: 'Peru',
    };
  }

  const numericSalary = parseNumericStipendPen(internship.stipend);
  if (numericSalary !== null) {
    jsonLd.baseSalary = {
      '@type': 'MonetaryAmount',
      currency: 'PEN',
      value: {
        '@type': 'QuantitativeValue',
        value: numericSalary,
        unitText: 'MONTH',
      },
    };
  }

  return jsonLd;
}
