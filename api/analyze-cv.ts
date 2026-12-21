/**
 * Vercel Serverless Function: POST /api/analyze-cv
 * Usa GEMINI_API_KEY o OPENAI_API_KEY desde variables de entorno del servidor (NUNCA VITE_*).
 * Si no hay API key configurada, responde 501 para que el frontend active el análisis rápido local.
 */

interface ApiRequest {
  method?: string;
  body?: {
    cvText?: string;
    jobTitle?: string;
    jobCompany?: string;
    jobDescription?: string;
    internshipType?: 'pre' | 'pro';
  };
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

const SYSTEM_PROMPT = `Eres un experto senior en empleabilidad universitaria en Perú, filtros ATS y Formato Harvard para ChambaPre (@chambapre.pe).
Analiza el CV del estudiante/egresado frente al puesto objetivo y devuelve EXCLUSIVAMENTE un objeto JSON válido con esta estructura exacta (sin markdown ni texto extra):

{
  "scores": { "ats": 0-100, "harvard": 0-100, "match": 0-100, "overall": 0-100 },
  "summary": "Resumen claro en español (2 oraciones)",
  "strengths": ["3 a 4 fortalezas concretas"],
  "criticalAlerts": ["2 a 4 alertas críticas de ATS o formato"],
  "keywords": {
    "matched": ["keywords del puesto presentes en el CV"],
    "missing": ["keywords del puesto ausentes en el CV"],
    "integrationTips": ["2 a 3 consejos honestos de dónde incluir las faltantes SIN inventar experiencia"]
  },
  "harvardChecklist": [
    { "id": "one-page", "label": "Extensión concisa (1 página recomendada)", "status": "pass|warn|fail", "detail": "..." },
    { "id": "edu-order", "label": "Orden correcto (Educación primero en Preprofesional)", "status": "pass|warn|fail", "detail": "..." },
    { "id": "action-metrics", "label": "Viñetas orientadas a logros (verbo + impacto)", "status": "pass|warn|fail", "detail": "..." },
    { "id": "clean-format", "label": "Sin foto, tablas ni símbolos raros", "status": "pass|warn|fail", "detail": "..." },
    { "id": "headings", "label": "Encabezados estándar en mayúsculas", "status": "pass|warn|fail", "detail": "..." }
  ],
  "recommendations": [
    {
      "priority": "alta|media|baja",
      "title": "Acción concreta",
      "detail": "Explicación breve",
      "before": "Ejemplo de viñeta actual o genérica (opcional)",
      "after": "Versión mejorada en formato Harvard con verbo de acción (opcional)"
    }
  ],
  "rewrittenBullets": [
    { "original": "Viñeta original del CV", "improved": "Verbo de acción + tarea + impacto/métrica (sin inventar cifras falsas)" }
  ],
  "coverLetter": {
    "emailLetter": "Carta de presentación breve y profesional dirigida al equipo de selección",
    "linkedinShortMessage": "Mensaje corto (<300 caracteres) para escribir a un reclutador en LinkedIn"
  },
  "harvardResume": {
    "fullName": "Nombre del candidato",
    "contactLine": "Ciudad, Perú | correo | teléfono | LinkedIn",
    "summary": "Resumen breve opcional (1-2 líneas)",
    "education": [{ "institution": "...", "degree": "...", "period": "...", "details": ["..."] }],
    "experience": [{ "organization": "...", "role": "...", "period": "...", "bullets": ["..."] }],
    "projects": [{ "organization": "...", "role": "...", "period": "...", "bullets": ["..."] }],
    "skills": ["..."],
    "languages": ["..."],
    "plainText": ""
  }
}

Regla estricta: NO inventes experiencias, títulos ni métricas falsas; reestructura y mejora únicamente lo que el candidato proporcionó.`;

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (!geminiKey && !openaiKey) {
    return res.status(501).json({
      fallback: true,
      reason: 'NO_API_KEY',
      message: 'No hay GEMINI_API_KEY ni OPENAI_API_KEY configurada en el servidor.',
    });
  }

  const { cvText = '', jobTitle = '', jobCompany = '', jobDescription = '', internshipType = 'pre' } =
    req.body || {};

  if (!cvText.trim() || cvText.trim().length < 40) {
    return res.status(400).json({ error: 'El texto del CV es demasiado corto para analizar.' });
  }

  const safeCv = cvText.slice(0, 20000);
  const safeJob = jobDescription.slice(0, 8000);

  const userPrompt = `Tipo de práctica objetivo: ${internshipType === 'pre' ? 'Práctica Preprofesional' : 'Práctica Profesional'}
Puesto objetivo: ${jobTitle || 'Prácticas en Perú'}${jobCompany ? ` en ${jobCompany}` : ''}
Descripción / Requisitos del puesto:
${safeJob || 'No especificada (evaluar ATS y Formato Harvard general para prácticas en Perú).'}

--- CV DEL CANDIDATO ---
${safeCv}`;

  try {
    let rawJsonText = '';

    if (geminiKey) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: {
              temperature: 0.25,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      if (!response.ok) {
        return res.status(502).json({ fallback: true, reason: 'GEMINI_UPSTREAM_ERROR' });
      }

      const data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      rawJsonText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else if (openaiKey) {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.25,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: userPrompt },
          ],
        }),
      });

      if (!response.ok) {
        return res.status(502).json({ fallback: true, reason: 'OPENAI_UPSTREAM_ERROR' });
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      rawJsonText = data.choices?.[0]?.message?.content || '';
    }

    const parsed = JSON.parse(rawJsonText);
    return res.status(200).json({ ...parsed, engine: 'ai' });
  } catch {
    return res.status(500).json({ fallback: true, reason: 'PARSE_OR_NETWORK_ERROR' });
  }
}
