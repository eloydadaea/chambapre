import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, Mail, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Mascot } from '../components/Mascot';
import { useAuth } from '../context/AuthContext';
import { usePageMeta } from '../hooks/usePageMeta';

interface AuthPageProps {
  initialMode: 'login' | 'register';
}

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function AuthPage({ initialMode }: AuthPageProps) {
  const navigate = useNavigate();
  const {
    user,
    loading,
    isSupabaseConfigured,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    resetPassword,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedLegal, setAcceptedLegal] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setError(null);
    setInfoMsg(null);
  }, [initialMode]);

  useEffect(() => {
    if (!loading && user) {
      navigate('/perfil', { replace: true });
    }
  }, [user, loading, navigate]);

  usePageMeta({
    title:
      mode === 'register'
        ? 'Crear cuenta | ChambaPre'
        : mode === 'reset'
          ? 'Recuperar contraseña | ChambaPre'
          : 'Ingresar | ChambaPre',
    description:
      'Inicia sesión o crea tu cuenta en ChambaPre para guardar prácticas, sincronizar tu perfil y activar tu Pase Postulante.',
    canonicalPath: mode === 'register' ? '/registro' : '/ingresar',
    robots: 'noindex, nofollow',
  });

  const handleGoogle = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      if (!isSupabaseConfigured) {
        navigate('/perfil');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al iniciar sesión con Google.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);

    if (!email.trim() || !email.includes('@')) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }

    if (mode === 'reset') {
      setSubmitting(true);
      try {
        await resetPassword(email);
        setInfoMsg(
          isSupabaseConfigured
            ? 'Te enviamos un enlace a tu correo para restablecer tu contraseña.'
            : 'Modo local: en producción con Supabase enviaremos el enlace de recuperación a tu correo.'
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No se pudo enviar el correo.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (mode === 'register') {
      if (fullName.trim().length < 2) {
        setError('Ingresa tu nombre completo.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Las contraseñas no coinciden.');
        return;
      }
      if (!acceptedLegal) {
        setError('Debes aceptar los Términos y Condiciones y la Política de Privacidad.');
        return;
      }

      setSubmitting(true);
      try {
        const res = await signUpWithEmail({ fullName, email, password });
        if (res.requiresEmailConfirmation) {
          setInfoMsg(
            '¡Cuenta creada! Revisa tu bandeja de entrada para confirmar tu correo e ingresar.'
          );
        } else {
          navigate('/perfil');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No pudimos crear tu cuenta.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Login
    setSubmitting(true);
    try {
      await signInWithEmail(email, password);
      navigate('/perfil');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Correo o contraseña incorrectos.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 pt-8 sm:pt-14 pb-10">
      <div className="surface-card rounded-3xl p-6 sm:p-8 bg-[#FFFDF8] space-y-5">
        <div className="flex flex-col items-center text-center">
          <Mascot size="md" className="mb-3" />
          <h1 className="font-display font-extrabold text-2xl text-[#1C1917]">
            {mode === 'register'
              ? 'Crea tu cuenta en ChambaPre'
              : mode === 'reset'
                ? 'Recuperar contraseña'
                : 'Bienvenido de vuelta'}
          </h1>
          <p className="text-xs sm:text-sm text-[#57534E] mt-1">
            {mode === 'register'
              ? 'Guarda prácticas, configura alertas y sincroniza tu CV.'
              : mode === 'reset'
                ? 'Te enviaremos un enlace para crear una nueva contraseña.'
                : 'Ingresa para ver tu perfil, Mi Chamba y tu Pase Postulante.'}
          </p>

          {!isSupabaseConfigured && (
            <span className="mt-2.5 inline-flex items-center px-2.5 py-1 rounded-full bg-[#FEF3C7] border border-[#FCD34D] text-[11px] font-bold text-[#92400E]">
              Modo local (demo sin Supabase)
            </span>
          )}
        </div>

        {/* Mode Tabs */}
        {mode !== 'reset' && (
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#FAF6EE] border border-[#E7DFD1]">
            <Link
              to="/ingresar"
              className={`py-2 text-center rounded-lg text-xs font-bold transition-colors ${
                mode === 'login' ? 'bg-[#1C1917] text-white' : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Ingresar
            </Link>
            <Link
              to="/registro"
              className={`py-2 text-center rounded-lg text-xs font-bold transition-colors ${
                mode === 'register'
                  ? 'bg-[#1C1917] text-white'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Crear cuenta
            </Link>
          </div>
        )}

        {/* Google OAuth Button */}
        {mode !== 'reset' && (
          <>
            <button
              id="btn-auth-google"
              type="button"
              disabled={submitting}
              onClick={handleGoogle}
              className="w-full inline-flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl bg-white border border-[#D6C7B2] hover:border-[#1C1917] text-sm font-bold text-[#1C1917] shadow-2xs transition-colors"
            >
              <GoogleIcon />
              <span>Continuar con Google</span>
            </button>

            <div className="relative flex items-center justify-center">
              <div className="border-t border-[#E7DFD1] w-full" />
              <span className="bg-[#FFFDF8] px-3 text-[11px] font-semibold text-[#78716C] whitespace-nowrap">
                o con tu correo
              </span>
              <div className="border-t border-[#E7DFD1] w-full" />
            </div>
          </>
        )}

        {/* Email Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-bold text-[#1C1917] mb-1">
                Nombre completo
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ej. Valeria Quispe"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-[#D6C7B2] text-sm text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-bold text-[#1C1917] mb-1">
              Correo electrónico
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu-correo@universidad.edu.pe"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-[#D6C7B2] text-sm text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
              />
            </div>
          </div>

          {mode !== 'reset' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="auth-password" className="text-xs font-bold text-[#1C1917]">
                  Contraseña
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('reset');
                      setError(null);
                      setInfoMsg(null);
                    }}
                    className="text-[11px] font-semibold text-[#C2590A] hover:underline"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                )}
              </div>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-white border border-[#D6C7B2] text-sm text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#78716C] hover:text-[#1C1917]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {mode === 'register' && (
            <>
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-xs font-bold text-[#1C1917] mb-1"
                >
                  Confirmar contraseña
                </label>
                <input
                  id="auth-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repite tu contraseña"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D6C7B2] text-sm text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
                />
              </div>

              <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
                <input
                  id="auth-accept-legal"
                  type="checkbox"
                  checked={acceptedLegal}
                  onChange={(e) => setAcceptedLegal(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#C2590A] shrink-0"
                  required
                />
                <span className="text-xs text-[#57534E] leading-relaxed">
                  Acepto los{' '}
                  <Link to="/terminos" className="font-semibold text-[#1C1917] underline">
                    Términos y Condiciones
                  </Link>{' '}
                  y la{' '}
                  <Link to="/privacidad" className="font-semibold text-[#1C1917] underline">
                    Política de Privacidad
                  </Link>
                  .
                </span>
              </label>
            </>
          )}

          {error && (
            <p className="text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          {infoMsg && (
            <p className="text-xs font-semibold text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl px-3.5 py-2.5 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </p>
          )}

          <button
            id="btn-auth-submit"
            type="submit"
            disabled={submitting || (mode === 'register' && !acceptedLegal)}
            className="w-full py-3 rounded-xl bg-[#C2590A] hover:bg-[#A54907] disabled:opacity-50 text-white text-sm font-bold transition-colors"
          >
            {submitting
              ? 'Procesando...'
              : mode === 'register'
                ? 'Crear mi cuenta'
                : mode === 'reset'
                  ? 'Enviar enlace de recuperación'
                  : 'Ingresar'}
          </button>

          {mode === 'reset' && (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setInfoMsg(null);
              }}
              className="w-full text-center text-xs font-bold text-[#57534E] hover:text-[#1C1917] pt-1"
            >
              Volver a iniciar sesión
            </button>
          )}
        </form>
      </div>
    </main>
  );
}

export default AuthPage;
