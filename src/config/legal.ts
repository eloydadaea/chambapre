export const BRAND_NAME = 'ChambaPre';
export const INSTAGRAM_HANDLE = '@chambapre.pe';
export const LAST_UPDATED = 'Diciembre 2026';

/**
 * Correo de contacto oficial para rectificaciones, retiro de convocatorias y derechos ARCO.
 * Configura `VITE_CONTACT_EMAIL` en `.env` o Vercel (Environment Variables) para cambiarlo sin tocar código.
 */
export const CONTACT_EMAIL =
  (import.meta.env.VITE_CONTACT_EMAIL as string | undefined)?.trim() || 'contacto@chambapre.pe';

export function buildContactMailto(subject?: string): string {
  if (!subject) return `mailto:${CONTACT_EMAIL}`;
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`;
}
