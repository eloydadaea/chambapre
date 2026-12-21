import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { AlertTriangle, ArrowLeft, KeyRound, Lock, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePageMeta } from '../hooks/usePageMeta';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { Mascot } from './Mascot';

const SESSION_STORAGE_KEY = 'chambapre_admin_auth';

interface AdminAuthGateProps {
  children: (helpers: { onLogout: () => Promise<void> }) => ReactNode;
}

export function AdminAuthGate({ children }: AdminAuthGateProps) {
  usePageMeta({
    title: 'Panel Privado | ChambaPre',
    description: 'Acceso administrativo restringido de ChambaPre.',
    canonicalPath: '/admin',
    robots: 'noindex, nofollow',
  });

  const envAdminPass = (import.meta.env.VITE_ADMIN_PASS as string | undefined)?.trim() || '';
  const hasEnvPass = envAdminPass.length > 0;

  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [authMode, setAuthMode] = useState<'supabase' | 'passkey'>(
    isSupabaseConfigured ? 'supabase' : 'passkey'
  );

  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passkey, setPasskey] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      const stored = sessionStorage.getItem(SESSION_STORAGE_KEY);

      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getSession();
        if (active && data.session) {
          sessionStorage.setItem(SESSION_STORAGE_KEY, 'supabase');
          setAuthenticated(true);
          setChecking(false);
          return;
        }
      }

      if (active && stored === 'env_pass' && hasEnvPass) {
        setAuthenticated(true);
      }

      if (active) {
        setChecking(false);
      }
    }

    checkSession();
    return () => {
      active = false;
    };
  }, [hasEnvPass]);

  const handleLogout = async () => {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    setAuthenticated(false);
    setPassword('');
    setPasskey('');
    setError(null);
  };

  const handleSupabaseLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!supabase) return;

    if (!email.trim() || !password) {
      setError('Ingresa tu correo y contraseña de administrador.');
      return;
    }

    setSubmitting(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) {
        setError('Credenciales incorrectas o usuario no autorizado en Supabase Auth.');
        return;
      }
      sessionStorage.setItem(SESSION_STORAGE_KEY, 'supabase');
      setAuthenticated(true);
    } catch {
      setError('No se pudo iniciar sesión con Supabase. Intenta nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasskeyLogin = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!hasEnvPass) {
      setError('Define VITE_ADMIN_PASS en tus variables de entorno para habilitar el acceso.');
      return;
    }

    if (passkey === envAdminPass) {
      sessionStorage.setItem(SESSION_STORAGE_KEY, 'env_pass');
      setAuthenticated(true);
    } else {
      setError('Clave de acceso incorrecta.');
    }
  };

  if (checking) {
    return (
      <main className="max-w-md mx-auto px-4 py-16">
        <div className="h-72 rounded-3xl bg-white/70 border border-[#E7DFD1] animate-pulse" />
      </main>
    );
  }

  if (authenticated) {
    return <>{children({ onLogout: handleLogout })}</>;
  }

  return (
    <main className="max-w-md mx-auto px-4 pt-10 sm:pt-16">
      <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-5 bg-[#FFFDF8]">
        <div className="flex flex-col items-center text-center">
          <Mascot size="md" className="mb-3" />
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FAF6EE] border border-[#E7DFD1] text-[11px] font-bold text-[#57534E]">
            <Lock className="w-3 h-3 text-[#C2590A]" />
            Acceso restringido
          </div>
          <h1 className="font-display font-extrabold text-2xl text-[#1C1917] mt-2.5">
            Panel de ChambaPre
          </h1>
          <p className="text-xs sm:text-sm text-[#57534E] mt-1">
            Inicia sesión para gestionar convocatorias y generar carruseles de Instagram.
          </p>
        </div>

        {/* Toggle when both Supabase and VITE_ADMIN_PASS exist */}
        {isSupabaseConfigured && hasEnvPass && (
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#FAF6EE] border border-[#E7DFD1]">
            <button
              type="button"
              onClick={() => {
                setAuthMode('supabase');
                setError(null);
              }}
              className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-colors ${
                authMode === 'supabase'
                  ? 'bg-[#1C1917] text-white'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Supabase Auth
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('passkey');
                setError(null);
              }}
              className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-colors ${
                authMode === 'passkey'
                  ? 'bg-[#1C1917] text-white'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Clave de acceso
            </button>
          </div>
        )}

        {authMode === 'supabase' && isSupabaseConfigured ? (
          <form onSubmit={handleSupabaseLogin} className="space-y-3.5" noValidate>
            <div>
              <label htmlFor="admin-email" className="block text-xs font-bold text-[#1C1917] mb-1">
                Correo de administrador
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@chambapre.pe"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-[#D6C7B2] text-sm text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-bold text-[#1C1917] mb-1"
              >
                Contraseña
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-[#D6C7B2] text-sm text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3 py-2">
                {error}
              </p>
            )}

            <button
              id="btn-admin-login"
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#C2590A] hover:bg-[#A54907] disabled:opacity-60 text-white text-sm font-bold transition-colors"
            >
              {submitting ? 'Verificando...' : 'Ingresar al panel'}
            </button>
          </form>
        ) : !hasEnvPass ? (
          <div className="rounded-2xl bg-[#FEF3C7] border border-[#FCD34D] p-4 space-y-2 text-left">
            <div className="flex items-start gap-2 text-[#92400E]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="text-xs font-bold">Configuración pendiente de acceso</p>
            </div>
            <p className="text-xs text-[#78350F] leading-relaxed">
              Para proteger <code className="font-mono font-bold">/admin</code> sin exponer claves en el código, define la variable de entorno{' '}
              <code className="font-mono font-bold">VITE_ADMIN_PASS</code> en tu archivo{' '}
              <code className="font-mono">.env</code> local (o en Vercel → Settings → Environment Variables) y reinicia el servidor.
            </p>
          </div>
        ) : (
          <form onSubmit={handlePasskeyLogin} className="space-y-3.5" noValidate>
            <div>
              <label
                htmlFor="admin-passkey"
                className="block text-xs font-bold text-[#1C1917] mb-1"
              >
                Clave de administrador
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-passkey"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={passkey}
                  onChange={(e) => setPasskey(e.target.value)}
                  placeholder="Ingresa tu clave de acceso"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-[#D6C7B2] text-sm text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3 py-2">
                {error}
              </p>
            )}

            <button
              id="btn-admin-login"
              type="submit"
              className="w-full py-3 rounded-xl bg-[#C2590A] hover:bg-[#A54907] text-white text-sm font-bold transition-colors"
            >
              Ingresar al panel
            </button>
          </form>
        )}

        <div className="pt-2 border-t border-[#F3ECE0] text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57534E] hover:text-[#1C1917]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver a convocatorias
          </Link>
        </div>
      </div>
    </main>
  );
}
