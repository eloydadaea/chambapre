/**
 * Vercel Serverless Function: POST /api/optimize-linkedin
 * Genera 3 titulares optimizados, Acerca de (ES/EN) y habilidades clave con GEMINI_API_KEY o OPENAI_API_KEY.
 */

interface ApiRequest {
  method?: string;
  body?: {
    profileText?: string;
    targetRole?: string;
    language?: 'es' | 'en';
  };
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

const SYSTEM_PROMPT = `Eres un especialista en marca personal y LinkedIn para estudiantes y egresados en Perú (ChambaPre @chambapre.pe).
A partir del perfil o CV del usuario, devuelve EXCLUSIVAMENTE JSON válido (sin markdown):
{
  "headlines": ["Opción 1 de titular optimizado (<200 chars)", "Opción 2 enfocada en rol y herramientas", "Opción 3 enfocada en propuesta de valor"],
  "about": "Texto profesional y cercano para la sección Acerca de (2-3 párrafos cortos, sin inventar experiencia falsa)",
  "recommendedSkills": ["8 a 12 habilidades clave para agregar en la sección Aptitudes de LinkedIn"]
}`;

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (!geminiKey && !openaiKey) {
    return res.status(501).json({ fallback: true, reason: 'NO_API_KEY' });
  }

  const { profileText = '', targetRole = '', language = 'es' } = req.body || {};

  if (profileText.trim().length < 30) {
    return res.status(400).json({ error: 'Pega al menos un resumen de tu perfil o CV.' });
  }

  const langLabel = language === 'en' ? 'English (US/International)' : 'Español (Perú)';
  const userPrompt = `Idioma de salida requerido: ${langLabel}
Puesto o área objetivo: ${targetRole || 'Prácticas preprofesionales / profesionales en Perú'}

Perfil / CV del usuario:
${profileText.slice(0, 12000)}`;

  try {
    let rawText = '';

    if (geminiKey) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: { temperature: 0.35, responseMimeType: 'application/json' },
          }),
        }
      );
      if (!response.ok) return res.status(502).json({ fallback: true });
      const data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else if (openaiKey) {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.35,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (!response.ok) return res.status(502).json({ fallback: true });
      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      rawText = data.choices?.[0]?.message?.content || '';
    }

    const parsed = JSON.parse(rawText);
    return res.status(200).json({ ...parsed, engine: 'ai' });
  } catch {
    return res.status(500).json({ fallback: true });
  }
}
