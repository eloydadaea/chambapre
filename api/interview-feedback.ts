/**
 * Vercel Serverless Function: POST /api/interview-feedback
 * Evalúa respuestas del simulador de entrevistas usando GEMINI_API_KEY o OPENAI_API_KEY.
 * Si no hay API key, responde 501 para usar el evaluador rápido local.
 */

interface ApiRequest {
  method?: string;
  body?: {
    question?: string;
    answer?: string;
    jobTitle?: string;
    company?: string;
    requirements?: string[];
  };
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

const SYSTEM_PROMPT = `Eres un entrevistador de RR. HH. y líder técnico senior en Perú para ChambaPre (@chambapre.pe).
Evalúa la respuesta escrita de un estudiante/egresado a una pregunta de entrevista de prácticas y devuelve EXCLUSIVAMENTE JSON válido (sin markdown):
{
  "score": 0-100,
  "whatWentWell": ["2 a 3 puntos concretos que estuvieron bien"],
  "whatToImprove": ["2 a 3 mejoras accionables usando método STAR o métricas"],
  "betterExample": "Un ejemplo conciso y natural de mejor respuesta (máximo 5 líneas) basado en lo que respondió el candidato sin inventar logros irreales."
}`;

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (!geminiKey && !openaiKey) {
    return res.status(501).json({ fallback: true, reason: 'NO_API_KEY' });
  }

  const { question = '', answer = '', jobTitle = '', company = '', requirements = [] } =
    req.body || {};

  if (!question.trim() || answer.trim().length < 20) {
    return res.status(400).json({ error: 'Escribe una respuesta más completa para evaluarla.' });
  }

  const userPrompt = `Puesto: ${jobTitle || 'Practicante en Perú'}${company ? ` en ${company}` : ''}
Requisitos clave: ${requirements.slice(0, 4).join(' | ') || 'Prácticas pre/pro en Perú'}
Pregunta de entrevista: ${question}

Respuesta del candidato:
${answer.slice(0, 4000)}`;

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
            generationConfig: { temperature: 0.3, responseMimeType: 'application/json' },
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
          temperature: 0.3,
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
