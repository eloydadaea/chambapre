/**
 * Vercel Serverless Function: GET / POST /api/send-alerts
 * Protegido con CRON_SECRET (Authorization: Bearer <CRON_SECRET>).
 * Envía un resumen por correo vía Resend (RESEND_API_KEY + RESEND_FROM_EMAIL)
 * a los suscriptores registrados en `subscribers` con las convocatorias activas recientes.
 *
 * Para automatizarlo en Vercel Cron, agrega en vercel.json:
 * "crons": [{ "path": "/api/send-alerts", "schedule": "0 13 * * 1" }]
 * (Lunes 8:00 AM hora Perú — UTC-5).
 */

interface ApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

interface SubscriberRow {
  id: string;
  full_name: string;
  contact_channel: string;
  contact_value: string;
  career: string;
  internship_type: 'pre' | 'pro' | 'ambas';
}

interface InternshipSummaryRow {
  slug: string;
  title: string;
  company: string;
  short_name?: string | null;
  type: 'pre' | 'pro';
  area: string;
  modality: string;
  location_detail: string;
  deadline: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildDigestHtml(
  subscriberName: string,
  career: string,
  items: InternshipSummaryRow[],
  siteUrl: string
): string {
  const firstName = escapeHtml(subscriberName.split(' ')[0] || 'Hola');
  const cardsHtml = items
    .slice(0, 6)
    .map(
      (item) => `
      <div style="background:#FFFFFF;border:1px solid #E7DFD1;border-radius:14px;padding:16px;margin-bottom:12px;">
        <div style="font-size:12px;font-weight:700;color:#047857;margin-bottom:4px;">
          ${escapeHtml(item.short_name || item.company)} • ${item.type === 'pre' ? 'Preprofesional' : 'Profesional'}
        </div>
        <div style="font-size:16px;font-weight:700;color:#1C1917;margin-bottom:6px;">
          ${escapeHtml(item.title)}
        </div>
        <div style="font-size:13px;color:#57534E;margin-bottom:10px;">
          ${escapeHtml(item.modality)} • ${escapeHtml(item.location_detail)} • Cierra: ${escapeHtml(item.deadline)}
        </div>
        <a href="${siteUrl}/practica/${encodeURIComponent(item.slug)}" style="display:inline-block;background:#C2590A;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:700;padding:8px 14px;border-radius:10px;">
          Ver convocatoria y postular →
        </a>
      </div>`
    )
    .join('');

  return `
  <div style="background:#FAF6EE;padding:24px;font-family:Inter,Arial,sans-serif;color:#1C1917;">
    <div style="max-width:560px;margin:0 auto;">
      <h1 style="font-size:22px;margin:0 0 8px 0;">Chamba<span style="color:#C2590A;">Pre</span> | Alertas de la semana</h1>
      <p style="font-size:14px;color:#57534E;margin:0 0 20px 0;">
        Hola ${firstName}, seleccionamos las mejores convocatorias activas para <strong>${escapeHtml(career)}</strong> en Perú:
      </p>
      ${cardsHtml}
      <p style="font-size:12px;color:#78716C;margin-top:20px;">
        Explora todas las convocatorias activas en <a href="${siteUrl}" style="color:#C2590A;">${siteUrl}</a>.<br/>
        Para darte de baja, responde a este correo indicando "Baja de alertas".
      </p>
    </div>
  </div>`;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const cronSecret = (process.env.CRON_SECRET || '').trim();
  const rawAuth = req.headers.authorization || req.headers.Authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ error: 'Unauthorized: CRON_SECRET inválido o no configurado.' });
  }

  const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
  const fromEmail = (process.env.RESEND_FROM_EMAIL || 'ChambaPre <alertas@chambapre.pe>').trim();
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const siteUrl = (process.env.VITE_SITE_URL || 'https://chambapre.vercel.app')
    .trim()
    .replace(/\/+$/, '');

  if (!resendApiKey || !supabaseUrl || !serviceRoleKey) {
    return res.status(501).json({
      error:
        'Configura RESEND_API_KEY, SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en Vercel para activar el envío.',
    });
  }

  try {
    const today = new Date().toISOString().split('T')[0];

    // 1. Obtener convocatorias publicadas activas
    const intRes = await fetch(
      `${supabaseUrl}/rest/v1/internships?select=slug,title,company,short_name,type,area,modality,location_detail,deadline&status=eq.published&deadline=gte.${today}&order=published_at.desc&limit=30`,
      {
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
      }
    );

    if (!intRes.ok) {
      return res.status(502).json({ error: 'No se pudieron leer las convocatorias de Supabase.' });
    }
    const internships = (await intRes.json()) as InternshipSummaryRow[];

    if (internships.length === 0) {
      return res.status(200).json({ sent: 0, skipped: 0, message: 'No hay convocatorias activas.' });
    }

    // 2. Obtener suscriptores con canal de correo
    const subRes = await fetch(
      `${supabaseUrl}/rest/v1/subscribers?select=id,full_name,contact_channel,contact_value,career,internship_type&contact_channel=eq.email&limit=200`,
      {
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
      }
    );

    if (!subRes.ok) {
      return res.status(502).json({ error: 'No se pudieron leer los suscriptores de Supabase.' });
    }
    const subscribers = (await subRes.json()) as SubscriberRow[];

    let sent = 0;
    let skipped = 0;

    for (const sub of subscribers) {
      if (!sub.contact_value || !sub.contact_value.includes('@')) {
        skipped++;
        continue;
      }

      const matched = internships.filter((item) => {
        const typeOk = sub.internship_type === 'ambas' || item.type === sub.internship_type;
        const areaOk = !sub.career || item.area === sub.career;
        return typeOk && areaOk;
      });

      const listToSend = matched.length > 0 ? matched : internships.slice(0, 4);

      const emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${resendApiKey}`,
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [sub.contact_value],
          subject: `ChambaPre: ${listToSend.length} prácticas activas en Perú esta semana`,
          html: buildDigestHtml(sub.full_name, sub.career, listToSend, siteUrl),
        }),
      });

      if (emailRes.ok) {
        sent++;
      } else {
        skipped++;
      }
    }

    return res.status(200).json({
      sent,
      skipped,
      totalSubscribers: subscribers.length,
      activeInternships: internships.length,
    });
  } catch {
    return res.status(500).json({ error: 'Error interno al enviar alertas.' });
  }
}
