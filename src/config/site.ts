/**
 * Dominio público y canal de comunidad de ChambaPre.
 * Configura `VITE_SITE_URL` y `VITE_COMMUNITY_CHANNEL_URL` en `.env` o Vercel (Environment Variables).
 */
export const DEFAULT_SITE_URL = 'https://chambapre.vercel.app';

export const SITE_URL = (
  (import.meta.env.VITE_SITE_URL as string | undefined)?.trim() || DEFAULT_SITE_URL
).replace(/\/+$/, '');

export const SITE_NAME = 'ChambaPre (@chambapre.pe)';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/mascot-llama.png`;

export const COMMUNITY_CHANNEL_URL =
  (import.meta.env.VITE_COMMUNITY_CHANNEL_URL as string | undefined)?.trim() ||
  'https://whatsapp.com/channel/chambapre';
