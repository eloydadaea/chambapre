import { useEffect, useMemo, useState } from 'react';

export type CompanyLogoSize = 'sm' | 'md' | 'lg' | 'ig';

export interface CompanyLogoProps {
  companyName: string;
  applyUrl?: string;
  logoUrl?: string;
  initials?: string;
  accentColor?: string;
  size?: CompanyLogoSize;
  className?: string;
}

/**
 * Logos locales prioritarios en `public/logos/`.
 * Coloca archivos PNG/SVG con estos nombres exactos dentro de `public/logos/`.
 * Si un archivo aún no existe, el componente pasa automáticamente al siguiente
 * candidato (`logoUrl` -> `unavatar.io` -> cuadro con iniciales).
 */
export const LOCAL_COMPANY_LOGOS: Array<[string, string]> = [
  ['kpmg', '/logos/kpmg.png'],
  ['compartamos banco', '/logos/compartamos-banco.png'],
  ['compartamos', '/logos/compartamos-banco.png'],
  ['diners club', '/logos/diners-club.png'],
  ['protecta security', '/logos/protecta-security.png'],
  ['protecta', '/logos/protecta-security.png'],
  ['bitel', '/logos/bitel.png'],
  ['gilat networks', '/logos/gilat-networks.png'],
  ['gilat', '/logos/gilat-networks.png'],
  ['ajinomoto', '/logos/ajinomoto.png'],
  ['aenza', '/logos/aenza.png'],
  ['unna', '/logos/aenza.png'],
  ['cumbra', '/logos/aenza.png'],
  ['khana consultores', '/logos/khana-consultores.png'],
  ['khana', '/logos/khana-consultores.png'],
  ['banco de credito', '/logos/bcp.png'],
  ['bcp', '/logos/bcp.png'],
  ['yape', '/logos/yape.png'],
  ['interbank', '/logos/interbank.png'],
  ['bbva', '/logos/bbva.png'],
  ['scotiabank', '/logos/scotiabank.png'],
  ['alicorp', '/logos/alicorp.png'],
  ['backus', '/logos/backus.png'],
  ['gloria', '/logos/gloria.png'],
  ['entel', '/logos/entel.png'],
  ['claro', '/logos/claro.png'],
  ['movistar', '/logos/movistar.png'],
  ['falabella', '/logos/falabella.png'],
  ['ripley', '/logos/ripley.png'],
];

/**
 * Diccionario de dominios oficiales de empresas y entidades que reclutan practicantes en Perú.
 * Las claves deben ir en minúsculas y sin tildes.
 */
const KNOWN_PERU_COMPANY_DOMAINS: Array<[string, string]> = [
  // Banca, finanzas y seguros
  ['banco de credito', 'viabcp.com'],
  ['bcp', 'viabcp.com'],
  ['yape', 'yape.com.pe'],
  ['interbank', 'interbank.pe'],
  ['bbva', 'bbva.pe'],
  ['scotiabank', 'scotiabank.com.pe'],
  ['compartamos banco', 'compartamos.com.pe'],
  ['compartamos', 'compartamos.com.pe'],
  ['diners club', 'dinersclub.pe'],
  ['protecta security', 'protectasecurity.pe'],
  ['protecta', 'protectasecurity.pe'],
  ['rimac', 'rimac.com'],
  ['pacifico seguros', 'pacifico.com.pe'],
  ['pacifico', 'pacifico.com.pe'],
  ['banbif', 'banbif.com.pe'],
  ['pichincha', 'pichincha.pe'],
  ['mibanco', 'mibanco.com.pe'],
  ['caja arequipa', 'cajaarequipa.pe'],
  ['credicorp', 'credicorpcapital.com'],
  ['prima afp', 'prima.com.pe'],
  ['afp integra', 'afpintegra.pe'],
  ['niubiz', 'niubiz.com.pe'],
  ['culqi', 'culqi.com'],
  ['bcrp', 'bcrp.gob.pe'],
  ['banco central de reserva', 'bcrp.gob.pe'],

  // Consultoría y auditoría
  ['kpmg', 'kpmg.com'],
  ['deloitte', 'deloitte.com'],
  ['pwc', 'pwc.pe'],
  ['ernst & young', 'ey.com'],
  ['ey peru', 'ey.com'],
  ['ey ', 'ey.com'],
  ['bdo', 'bdo.com.pe'],
  ['khana consultores', 'khanaconsultores.com'],
  ['khana', 'khanaconsultores.com'],

  // Telecomunicaciones y tecnología
  ['bitel', 'bitel.com.pe'],
  ['gilat networks', 'gilat.com'],
  ['gilat', 'gilat.com'],
  ['entel', 'entel.pe'],
  ['claro', 'claro.com.pe'],
  ['movistar', 'movistar.com.pe'],
  ['telefonica', 'telefonica.com.pe'],
  ['crehana', 'crehana.com'],
  ['globant', 'globant.com'],
  ['ntt data', 'nttdata.com'],
  ['indra', 'indracompany.com'],
  ['ibm', 'ibm.com'],

  // Consumo masivo, retail e industria
  ['alicorp', 'alicorp.com.pe'],
  ['backus', 'backus.pe'],
  ['gloria', 'gloria.com.pe'],
  ['ajinomoto', 'ajinomoto.com.pe'],
  ['nestle', 'nestle.com.pe'],
  ['unilever', 'unilever.com'],
  ['procter & gamble', 'pg.com'],
  ['p&g', 'pg.com'],
  ['mondelez', 'mondelezinternational.com'],
  ['belcorp', 'belcorp.biz'],
  ['yanbal', 'yanbal.com'],
  ['natura', 'natura.com.pe'],
  ['falabella', 'falabella.com.pe'],
  ['tottus', 'tottus.com.pe'],
  ['sodimac', 'sodimac.com.pe'],
  ['ripley', 'ripley.com.pe'],
  ['plaza vea', 'plazavea.com.pe'],
  ['supermercados peruanos', 'supermercadosperuanos.com.pe'],
  ['intercorp', 'intercorp.com.pe'],
  ['inkafarma', 'inkafarma.pe'],
  ['mifarma', 'mifarma.com.pe'],
  ['cencosud', 'cencosud.com'],
  ['wong', 'wong.pe'],
  ['metro', 'metro.pe'],

  // Infraestructura, energía, minería y salud
  ['aenza', 'aenza.com.pe'],
  ['unna', 'unna.com.pe'],
  ['cumbra', 'cumbra.com.pe'],
  ['ferreyros', 'ferreyros.com.pe'],
  ['ferreycorp', 'ferreycorp.com.pe'],
  ['antamina', 'antamina.com'],
  ['buenaventura', 'buenaventura.com'],
  ['minera poderosa', 'poderosa.com.pe'],
  ['southern peru', 'southernperu.com'],
  ['cerro verde', 'cerroverde.pe'],
  ['engie', 'engie-energia.pe'],
  ['enel', 'enel.pe'],
  ['luz del sur', 'luzdelsur.com.pe'],
  ['calidda', 'calidda.com.pe'],
  ['auna', 'auna.pe'],
  ['clinica internacional', 'clinicainternacional.com.pe'],

  // Sector público Perú
  ['sunat', 'sunat.gob.pe'],
  ['osinergmin', 'osinergmin.gob.pe'],
  ['indecopi', 'indecopi.gob.pe'],
  ['osiptel', 'osiptel.gob.pe'],
  ['sbs', 'sbs.gob.pe'],
  ['servir', 'servir.gob.pe'],
  ['mef', 'mef.gob.pe'],
  ['minsa', 'minsa.gob.pe'],
  ['minedu', 'minedu.gob.pe'],
  ['contraloria', 'contraloria.gob.pe'],
];

/**
 * Dominios genéricos de ATS, formularios o portales de empleo que NO representan
 * el dominio propio de la empresa.
 */
const GENERIC_ATS_DOMAINS = [
  'hiringroom.com',
  'avature.net',
  'workday.com',
  'myworkdayjobs.com',
  'myworkdaysite.com',
  'airavirtual.com',
  'bumeran.com.pe',
  'computrabajo.com.pe',
  'linkedin.com',
  'lnkd.in',
  'forms.office.com',
  'forms.gle',
  'docs.google.com',
  'typeform.com',
  'successfactors.com',
  'successfactors.eu',
  'taleo.net',
  'practicas.pe',
  'linktr.ee',
  'bit.ly',
];

function normalizeForMatch(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function isGenericAtsHost(host: string): boolean {
  const clean = host.replace(/^www\./, '').toLowerCase();
  return GENERIC_ATS_DOMAINS.some(
    (generic) => clean === generic || clean.endsWith(`.${generic}`)
  );
}

function resolveCompanyDomain(companyName: string, applyUrl?: string): string | null {
  const normalizedName = normalizeForMatch(companyName);
  if (normalizedName) {
    for (const [keyword, domain] of KNOWN_PERU_COMPANY_DOMAINS) {
      if (normalizedName === keyword || normalizedName.includes(keyword)) {
        return domain;
      }
    }
  }

  const rawApply = (applyUrl || '').trim();
  if (rawApply) {
    try {
      const parsed = new URL(rawApply);
      const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
      if (host && host.includes('.') && !isGenericAtsHost(host)) {
        return host;
      }
    } catch {
      // URL inválida
    }
  }

  return null;
}

/**
 * Devuelve la lista ordenada de candidatos de logo:
 * 1) Logo local en `public/logos/`
 * 2) `logoUrl` explícito (desde Supabase)
 * 3) `https://unavatar.io/${domain}?fallback=false`
 */
export function resolveCompanyLogoCandidates(
  companyName: string,
  applyUrl?: string,
  logoUrl?: string
): string[] {
  const candidates: string[] = [];
  const normalizedName = normalizeForMatch(companyName);

  // 1. Logo local en public/logos/
  if (normalizedName) {
    for (const [keyword, localPath] of LOCAL_COMPANY_LOGOS) {
      if (normalizedName === keyword || normalizedName.includes(keyword)) {
        candidates.push(localPath);
        break;
      }
    }
  }

  // 2. logoUrl desde Supabase
  const explicit = (logoUrl || '').trim();
  if (explicit && (/^https?:\/\//i.test(explicit) || explicit.startsWith('/'))) {
    if (!candidates.includes(explicit)) {
      candidates.push(explicit);
    }
  }

  // 3. Unavatar.io por dominio oficial (sin fallback genérico para disparar onError limpio)
  const domain = resolveCompanyDomain(companyName, applyUrl);
  if (domain) {
    const unavatarUrl = `https://unavatar.io/${encodeURIComponent(domain)}?fallback=false`;
    if (!candidates.includes(unavatarUrl)) {
      candidates.push(unavatarUrl);
    }
  }

  return candidates;
}

function deriveInitials(companyName: string, initials?: string): string {
  if (initials && initials.trim()) {
    return initials.trim().slice(0, 3).toUpperCase();
  }
  const words = companyName.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'CP';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return words
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

const SIZE_CLASSES: Record<
  CompanyLogoSize,
  { container: string; imgPad: string; text: string }
> = {
  sm: {
    container: 'w-9 h-9 rounded-lg',
    imgPad: 'p-1.5',
    text: 'text-xs',
  },
  md: {
    container: 'w-11 h-11 rounded-xl',
    imgPad: 'p-1.5',
    text: 'text-sm',
  },
  lg: {
    container: 'w-14 h-14 rounded-2xl',
    imgPad: 'p-1.5',
    text: 'text-lg',
  },
  ig: {
    container: 'w-[104px] h-[104px] rounded-[28px]',
    imgPad: 'p-3.5',
    text: 'text-[36px]',
  },
};

export function CompanyLogo({
  companyName,
  applyUrl,
  logoUrl,
  initials,
  accentColor = '#047857',
  size = 'md',
  className = '',
}: CompanyLogoProps) {
  const candidates = useMemo(
    () => resolveCompanyLogoCandidates(companyName, applyUrl, logoUrl),
    [companyName, applyUrl, logoUrl]
  );
  const [candidateIdx, setCandidateIdx] = useState(0);

  useEffect(() => {
    setCandidateIdx(0);
  }, [candidates]);

  const currentSrc = candidates[candidateIdx] || null;
  const dims = SIZE_CLASSES[size];
  const fallbackText = deriveInitials(companyName, initials);

  if (!currentSrc) {
    return (
      <div
        className={`${dims.container} ${dims.text} flex items-center justify-center text-white font-display font-extrabold tracking-tight shrink-0 shadow-xs ${className}`}
        style={{ backgroundColor: accentColor || '#047857' }}
        aria-hidden="true"
      >
        {fallbackText}
      </div>
    );
  }

  return (
    <div
      className={`${dims.container} ${dims.imgPad} bg-white border border-[#E7DFD1] flex items-center justify-center shrink-0 overflow-hidden shadow-xs ${className}`}
      style={{ backgroundColor: '#FFFFFF' }}
    >
      <img
        src={currentSrc}
        alt={`Logo de ${companyName}`}
        loading={size === 'ig' ? 'eager' : 'lazy'}
        onError={() => setCandidateIdx((idx) => idx + 1)}
        className="w-full h-full object-contain"
      />
    </div>
  );
}
