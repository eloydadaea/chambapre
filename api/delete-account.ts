/**
 * Vercel Serverless Function: POST /api/delete-account
 * Verifica el JWT del usuario (Authorization: Bearer <token>) y elimina
 * definitivamente su cuenta de Supabase auth.users (borrando en cascada profiles,
 * user_plans y applications) usando SUPABASE_SERVICE_ROLE_KEY (solo servidor).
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

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST' && req.method !== 'DELETE') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(501).json({
      fallback: true,
      error: 'Falta configurar SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en el servidor.',
    });
  }

  const rawAuth = req.headers.authorization || req.headers.Authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    return res.status(401).json({ error: 'Token de sesión requerido.' });
  }

  try {
    // 1. Verificar identidad real del usuario con su access_token
    const verifyRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${token}`,
      },
    });

    if (!verifyRes.ok) {
      return res.status(401).json({ error: 'Sesión inválida o expirada.' });
    }

    const userData = (await verifyRes.json()) as { id?: string };
    if (!userData.id) {
      return res.status(401).json({ error: 'No se pudo identificar al usuario.' });
    }

    // 2. Eliminar usuario definitivamente de auth.users (ON DELETE CASCADE limpia profiles/user_plans/applications)
    const deleteRes = await fetch(
      `${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(userData.id)}`,
      {
        method: 'DELETE',
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
      }
    );

    if (!deleteRes.ok) {
      return res.status(500).json({ error: 'No se pudo eliminar la cuenta en Supabase Auth.' });
    }

    return res.status(200).json({ deleted: true });
  } catch {
    return res.status(500).json({ error: 'Error interno al eliminar la cuenta.' });
  }
}
