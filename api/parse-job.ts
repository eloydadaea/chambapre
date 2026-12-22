/**
 * Vercel Serverless Function: POST /api/parse-job
 * Extrae y normaliza una oferta de prácticas desde texto pegado (ej. post de LinkedIn
 * que lleva a Microsoft/Google Forms) y/o una URL oficial pública, usando Gemini API
 * en modo JSON estricto. NUNCA publica automáticamente; solo precarga el formulario en /admin.
 *
 * Usa GEMINI_API_KEY únicamente en el servidor (NUNCA prefijo VITE_).
 */

interface ApiRequest {
  method?: string;
  body?: {
    rawText?: string;
    applyUrl?: string;
    referenceUrl?: string;
  };
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

const CLOSED_OR_GATED_HOSTS = [
  'forms.office.com',
  'forms.gle',
  'docs.google.com',
  'typeform.com',
  'linkedin.com',
  'www.linkedin.com',
  'instagram.com',
  'facebook.com',
];

function isPubliclyFetchableUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return !CLOSED_OR_GATED_HOSTS.some((blocked) => host === blocked || host.endsWith(`.${blocked}`));
  } catch {
    return false;
  }
}

function stripHtmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

async function tryFetchPublicHtmlText(url: string): Promise<string> {
  if (!isPubliclyFetchableUrl(url)) return '';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'ChambaPreIngestBot/1.0 (+https://chambapre.vercel.app)',
        Accept: 'text/html,application/xhtml+xml',
      },
    });
    clearTimeout(timer);
    if (!res.ok) return '';
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('text/html') && !contentType.includes('text/plain')) return '';
    const html = await res.text();
    return stripHtmlToText(html).slice(0, 12000);
  } catch {
    return '';
  }
}

const SYSTEM_PROMPT = `Eres un curador senior de prácticas preprofesionales y profesionales en Perú para ChambaPre (@chambapre.pe).
Recibirás el texto de un post (ej. LinkedIn con enlace a Microsoft Forms/Google Forms) y/o texto extraído de un portal oficial.

REGLAS ESTRICTAS:
1. Devuelve EXCLUSIVAMENTE JSON válido (sin markdown ni texto extra).
2. Reescribe de forma limpia, concisa y estructurada SIN copiar párrafos textuales largos ni inventar datos faltantes.
3. Si algún dato opcional no aparece (stipend, applyEmail), déjalo en "".
4. Evalúa "es_valida": pon false si la oferta pide más de 1 año de experiencia obligatoria, es venta solo por comisión, no es en Perú o su fecha límite ya venció; de lo contrario true.
5. Respeta exactamente los valores permitidos:
   - "type": "pre" (preprofesional / estudiante) o "pro" (profesional / egresado o bachiller)
   - "sector": "privado" o "publico"
   - "modality": "presencial", "hibrido" o "remoto"
   - "area": exactamente una de: "Ingeniería / TI", "Administración / Finanzas", "Marketing / Comercial", "Derecho", "Diseño / UX", "Impuestos / Pricing"
   - "cityRegion": exactamente una de: "Lima", "Remoto", "Provincias"
   - "zone": si cityRegion es "Lima" y se deduce el distrito, una de: "Lima Moderna", "Lima Centro", "Lima Norte", "Lima Este", "Lima Sur", "Callao", o "" si no se sabe.
   - "deadline": "YYYY-MM-DD" (si no hay fecha explícita, devuelve "" para que el editor la revise).
   - "companyAccent": hex sobrio sin morado ("#047857", "#C2590A", "#0F4C81", "#B91C1C", "#0D9488", "#1C1917").

ESQUEMA JSON EXACTO:
{
  "title": "string",
  "company": "string",
  "shortName": "string",
  "companyInitials": "string (2-3 letras)",
  "companyAccent": "#047857",
  "type": "pre",
  "sector": "privado",
  "modality": "hibrido",
  "area": "Ingeniería / TI",
  "cityRegion": "Lima",
  "zone": "",
  "locationDetail": "string (ej. 'San Isidro, Lima' o '100% Remoto (Perú)')",
  "deadline": "YYYY-MM-DD o ''",
  "stipend": "string o ''",
  "summary": "string (1-2 oraciones claras y originales)",
  "responsibilities": ["3-4 bullets cortos"],
  "requirements": ["3-5 bullets cortos incluyendo ciclo y carreras"],
  "benefits": ["2-4 bullets cortos"],
  "applyUrl": "string",
  "applyEmail": "string",
  "sourceReferenceUrl": "string",
  "es_valida": true,
  "motivo_descarte": ""
}`;

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const rawText = (req.body?.rawText || '').trim();
  const applyUrl = (req.body?.applyUrl || '').trim();
  const referenceUrl = (req.body?.referenceUrl || '').trim();

  if (!rawText && !applyUrl) {
    return res
      .status(400)
      .json({ error: 'Pega el texto del post o proporciona una URL oficial para analizar.' });
  }

  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!geminiKey) {
    return res.status(501).json({
      fallback: true,
      error: 'GEMINI_API_KEY no está configurada en el servidor.',
    });
  }

  // Intentar leer HTML público solo si se envió una URL oficial abierta (no Forms cerrados ni LinkedIn)
  let fetchedUrlText = '';
  if (applyUrl && rawText.length < 300) {
    fetchedUrlText = await tryFetchPublicHtmlText(applyUrl);
  }

  const combinedInput = [
    rawText ? `--- TEXTO PEGADO DEL POST / OFERTA ---\n${rawText.slice(0, 14000)}` : '',
    fetchedUrlText ? `--- TEXTO EXTRAÍDO DE LA URL OFICIAL ---\n${fetchedUrlText}` : '',
    applyUrl ? `URL de postulación directa proporcionada: ${applyUrl}` : '',
    referenceUrl ? `URL de referencia interna (post original): ${referenceUrl}` : '',
    `Fecha actual de referencia (Perú): ${new Date().toISOString().split('T')[0]}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  if (combinedInput.trim().length < 25) {
    return res.status(422).json({
      error:
        'No se pudo leer contenido público de esa URL (puede ser un formulario cerrado). Pega el texto del post para extraer los campos.',
    });
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: combinedInput }] }],
          generationConfig: {
            temperature: 0.15,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!response.ok) {
      return res.status(502).json({ fallback: true, error: 'Error al consultar Gemini API.' });
    }

    const data = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawJsonText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawJsonText) as Record<string, unknown>;

    // Asegurar que las URLs proporcionadas por el editor se conserven si Gemini las dejó vacías
    if (applyUrl && !parsed.applyUrl) parsed.applyUrl = applyUrl;
    if (referenceUrl && !parsed.sourceReferenceUrl) parsed.sourceReferenceUrl = referenceUrl;

    return res.status(200).json({ ...parsed, engine: 'ai', fetchedFromUrl: Boolean(fetchedUrlText) });
  } catch {
    return res.status(500).json({ fallback: true, error: 'No se pudo parsear la respuesta de IA.' });
  }
}
