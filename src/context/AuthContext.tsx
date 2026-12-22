import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  AlertsChannel,
  AuthProviderType,
  AuthUser,
  TargetPracticeType,
  ThemePreference,
  UserProfile,
  UserProfileUpdate,
} from '../types/auth';
import { clearStoredReferredBy, getStoredReferredBy } from '../utils/tracking';
import { useTheme } from './ThemeContext';

const LOCAL_SESSION_KEY = 'chambapre_local_auth_session_v1';
const LOCAL_USERS_KEY = 'chambapre_local_auth_users_v1';

interface LocalUserRecord {
  id: string;
  email: string;
  password: string;
  provider: AuthProviderType;
  profile: UserProfile;
}

interface AuthContextValue {
  user: AuthUser | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  loading: boolean;
  isSupabaseConfigured: boolean;
  signUpWithEmail: (input: {
    fullName: string;
    email: string;
    password: string;
  }) => Promise<{ requiresEmailConfirmation?: boolean }>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (patch: UserProfileUpdate) => Promise<UserProfile>;
  updatePassword: (newPassword: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function buildDefaultProfile(
  id: string,
  email: string,
  fullName?: string,
  avatarUrl?: string
): UserProfile {
  return {
    id,
    fullName: fullName?.trim() || email.split('@')[0] || 'Estudiante',
    username: '',
    email,
    phone: '',
    avatarUrl,
    career: 'Ingeniería / TI',
    cycle: '7mo ciclo',
    university: '',
    targetType: 'ambas',
    linkedinUrl: '',
    themePreference: 'light',
    alertsEnabled: false,
    alertsChannel: 'email',
    updatedAt: new Date().toISOString(),
  };
}

function readLocalUsers(): LocalUserRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LocalUserRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalUsers(users: LocalUserRecord[]): void {
  try {
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  } catch {
    // ignore
  }
}

interface ProfileRow {
  id: string;
  full_name: string;
  username?: string | null;
  email?: string | null;
  phone?: string | null;
  avatar_url?: string | null;
  career?: string | null;
  cycle?: string | null;
  university?: string | null;
  target_type?: TargetPracticeType | null;
  linkedin_url?: string | null;
  theme_preference?: ThemePreference | null;
  alerts_enabled?: boolean | null;
  alerts_channel?: AlertsChannel | null;
  updated_at?: string | null;
}

function mapRowToProfile(row: ProfileRow, fallbackEmail: string): UserProfile {
  return {
    id: row.id,
    fullName: row.full_name || fallbackEmail.split('@')[0] || 'Estudiante',
    username: row.username || '',
    email: row.email || fallbackEmail,
    phone: row.phone || '',
    avatarUrl: row.avatar_url || undefined,
    career: row.career || 'Ingeniería / TI',
    cycle: row.cycle || '7mo ciclo',
    university: row.university || '',
    targetType: row.target_type || 'ambas',
    linkedinUrl: row.linkedin_url || '',
    themePreference: row.theme_preference || 'light',
    alertsEnabled: Boolean(row.alerts_enabled),
    alertsChannel: row.alerts_channel || 'email',
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { setTheme } = useTheme();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadSupabaseProfile = useCallback(
    async (sbUser: {
      id: string;
      email?: string;
      app_metadata?: { provider?: string };
      user_metadata?: { full_name?: string; name?: string; avatar_url?: string; picture?: string };
    }) => {
      if (!supabase) return;
      const email = sbUser.email || '';
      const provider: AuthProviderType =
        sbUser.app_metadata?.provider === 'google' ? 'google' : 'email';

      setUser({ id: sbUser.id, email, provider });

      // Validar permiso de administrador directamente en Supabase vía RPC (sin hardcodear correos)
      try {
        const { data: adminFlag, error: adminErr } = await supabase.rpc('is_chambapre_admin');
        setIsAdmin(!adminErr && adminFlag === true);
      } catch {
        setIsAdmin(false);
      }

      // Acreditar referido automáticamente si el usuario llegó con ?ref=CODIGO
      const pendingRef = getStoredReferredBy();
      if (pendingRef) {
        try {
          const { data: refRes, error: refErr } = await supabase.rpc('claim_referral', {
            ref_code: pendingRef,
          });
          if (!refErr && refRes) {
            clearStoredReferredBy();
          }
        } catch {
          // Mantener silencioso si la RPC aún no fue ejecutada en Supabase
        }
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', sbUser.id)
        .maybeSingle();

      if (!error && data) {
        const mapped = mapRowToProfile(data as ProfileRow, email);
        setProfile(mapped);
        setTheme(mapped.themePreference);
        return;
      }

      // Create profile row if trigger hasn't created one yet
      const fallback = buildDefaultProfile(
        sbUser.id,
        email,
        sbUser.user_metadata?.full_name || sbUser.user_metadata?.name,
        sbUser.user_metadata?.avatar_url || sbUser.user_metadata?.picture
      );
      await supabase.from('profiles').upsert({
        id: fallback.id,
        full_name: fallback.fullName,
        email: fallback.email,
        avatar_url: fallback.avatarUrl ?? null,
        theme_preference: fallback.themePreference,
      });
      setProfile(fallback);
    },
    [setTheme]
  );

  useEffect(() => {
    let active = true;

    async function init() {
      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getSession();
        if (active && data.session?.user) {
          await loadSupabaseProfile(data.session.user);
        }
        if (active) setLoading(false);

        const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
          if (!active) return;
          if (session?.user) {
            await loadSupabaseProfile(session.user);
          } else {
            setUser(null);
            setProfile(null);
            setIsAdmin(false);
          }
        });

        return () => {
          sub.subscription.unsubscribe();
        };
      }

      // Local demo mode fallback
      try {
        const sessionUserId = localStorage.getItem(LOCAL_SESSION_KEY);
        if (sessionUserId) {
          const users = readLocalUsers();
          const found = users.find((u) => u.id === sessionUserId);
          if (found && active) {
            setUser({ id: found.id, email: found.email, provider: found.provider });
            setProfile(found.profile);
            setTheme(found.profile.themePreference);
          }
        }
      } catch {
        // ignore
      } finally {
        if (active) setLoading(false);
      }
      return undefined;
    }

    const cleanupPromise = init();
    return () => {
      active = false;
      cleanupPromise.then((fn) => fn?.());
    };
  }, [loadSupabaseProfile, setTheme]);

  const signUpWithEmail = useCallback(
    async ({ fullName, email, password }: { fullName: string; email: string; password: string }) => {
      const cleanEmail = email.trim().toLowerCase();

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: `${window.location.origin}/perfil`,
          },
        });
        if (error) {
          throw new Error(error.message || 'No se pudo completar el registro.');
        }
        if (data.user && data.session) {
          await loadSupabaseProfile(data.user);
          return { requiresEmailConfirmation: false };
        }
        return { requiresEmailConfirmation: true };
      }

      // Local demo mode
      const users = readLocalUsers();
      if (users.some((u) => u.email === cleanEmail)) {
        throw new Error('Ya existe una cuenta registrada con este correo.');
      }
      const id = `local-${Date.now()}`;
      const newProfile = buildDefaultProfile(id, cleanEmail, fullName);
      const record: LocalUserRecord = {
        id,
        email: cleanEmail,
        password,
        provider: 'email',
        profile: newProfile,
      };
      writeLocalUsers([record, ...users]);
      localStorage.setItem(LOCAL_SESSION_KEY, id);
      setUser({ id, email: cleanEmail, provider: 'email' });
      setProfile(newProfile);
      return { requiresEmailConfirmation: false };
    },
    [loadSupabaseProfile]
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const cleanEmail = email.trim().toLowerCase();

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) {
          throw new Error('Correo o contraseña incorrectos.');
        }
        if (data.user) {
          await loadSupabaseProfile(data.user);
        }
        return;
      }

      // Local demo mode
      const users = readLocalUsers();
      const found = users.find((u) => u.email === cleanEmail && u.password === password);
      if (!found) {
        throw new Error('Correo o contraseña incorrectos. Si es tu primera vez aquí, crea una cuenta.');
      }
      localStorage.setItem(LOCAL_SESSION_KEY, found.id);
      setUser({ id: found.id, email: found.email, provider: found.provider });
      setProfile(found.profile);
      setTheme(found.profile.themePreference);
    },
    [loadSupabaseProfile, setTheme]
  );

  const signInWithGoogle = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/perfil`,
        },
      });
      if (error) {
        throw new Error('No se pudo iniciar sesión con Google. Verifica la configuración OAuth.');
      }
      return;
    }

    // Local demo mode Google simulation so the UI flow can be tested without Supabase
    const users = readLocalUsers();
    const demoEmail = 'estudiante.google@chambapre.pe';
    let found = users.find((u) => u.email === demoEmail);
    if (!found) {
      const id = 'local-google-demo';
      found = {
        id,
        email: demoEmail,
        password: '',
        provider: 'google',
        profile: buildDefaultProfile(id, demoEmail, 'Valeria Quispe (Demo Google)'),
      };
      writeLocalUsers([found, ...users]);
    }
    localStorage.setItem(LOCAL_SESSION_KEY, found.id);
    setUser({ id: found.id, email: found.email, provider: 'google' });
    setProfile(found.profile);
    setTheme(found.profile.themePreference);
  }, [setTheme]);

  const resetPassword = useCallback(async (email: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw new Error('Ingresa un correo electrónico válido.');
    }

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/perfil`,
      });
      if (error) {
        throw new Error('No se pudo enviar el correo de recuperación.');
      }
    }
  }, []);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    try {
      localStorage.removeItem(LOCAL_SESSION_KEY);
    } catch {
      // ignore
    }
    setUser(null);
    setProfile(null);
    setIsAdmin(false);
  }, []);

  const updateProfile = useCallback(
    async (patch: UserProfileUpdate): Promise<UserProfile> => {
      if (!user || !profile) {
        throw new Error('Debes iniciar sesión para actualizar tu perfil.');
      }

      const nextProfile: UserProfile = {
        ...profile,
        ...patch,
        updatedAt: new Date().toISOString(),
      };

      if (patch.themePreference) {
        setTheme(patch.themePreference);
      }

      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('profiles').upsert({
          id: user.id,
          full_name: nextProfile.fullName,
          username: nextProfile.username.trim() || null,
          email: nextProfile.email,
          phone: nextProfile.phone,
          avatar_url: nextProfile.avatarUrl ?? null,
          career: nextProfile.career,
          cycle: nextProfile.cycle,
          university: nextProfile.university,
          target_type: nextProfile.targetType,
          linkedin_url: nextProfile.linkedinUrl,
          theme_preference: nextProfile.themePreference,
          alerts_enabled: nextProfile.alertsEnabled,
          alerts_channel: nextProfile.alertsChannel,
          updated_at: nextProfile.updatedAt,
        });
        if (error) {
          throw new Error(
            error.code === '23505'
              ? 'Ese nombre de usuario (@username) ya está en uso.'
              : `No se pudo guardar el perfil: ${error.message}`
          );
        }
        setProfile(nextProfile);
        return nextProfile;
      }

      // Local demo mode
      const users = readLocalUsers();
      if (
        nextProfile.username.trim() &&
        users.some(
          (u) =>
            u.id !== user.id &&
            u.profile.username.toLowerCase() === nextProfile.username.trim().toLowerCase()
        )
      ) {
        throw new Error('Ese nombre de usuario (@username) ya está en uso.');
      }
      const nextUsers = users.map((u) =>
        u.id === user.id ? { ...u, profile: nextProfile } : u
      );
      writeLocalUsers(nextUsers);
      setProfile(nextProfile);
      return nextProfile;
    },
    [user, profile, setTheme]
  );

  const updatePassword = useCallback(
    async (newPassword: string) => {
      if (!user) throw new Error('No hay sesión activa.');
      if (newPassword.length < 6) {
        throw new Error('La nueva contraseña debe tener al menos 6 caracteres.');
      }

      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) {
          throw new Error(error.message || 'No se pudo actualizar la contraseña.');
        }
        return;
      }

      const users = readLocalUsers();
      writeLocalUsers(
        users.map((u) => (u.id === user.id ? { ...u, password: newPassword } : u))
      );
    },
    [user]
  );

  const deleteAccount = useCallback(async () => {
    if (!user) return;

    if (isSupabaseConfigured && supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;

      let deletedViaServer = false;
      if (accessToken) {
        try {
          const res = await fetch('/api/delete-account', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          });
          if (res.ok) {
            deletedViaServer = true;
          }
        } catch {
          // Fallback below when running locally without serverless function
        }
      }

      if (!deletedViaServer) {
        await supabase.from('profiles').delete().eq('id', user.id);
      }
      await supabase.auth.signOut().catch(() => {});
    } else {
      const users = readLocalUsers();
      writeLocalUsers(users.filter((u) => u.id !== user.id));
      localStorage.removeItem(LOCAL_SESSION_KEY);
    }

    setUser(null);
    setProfile(null);
    setIsAdmin(false);
  }, [user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      isAdmin,
      loading,
      isSupabaseConfigured,
      signUpWithEmail,
      signInWithEmail,
      signInWithGoogle,
      resetPassword,
      signOut,
      updateProfile,
      updatePassword,
      deleteAccount,
    }),
    [
      user,
      profile,
      isAdmin,
      loading,
      signUpWithEmail,
      signInWithEmail,
      signInWithGoogle,
      resetPassword,
      signOut,
      updateProfile,
      updatePassword,
      deleteAccount,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
