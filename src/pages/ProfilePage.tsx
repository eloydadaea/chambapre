import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Gift,
  KeyRound,
  LogOut,
  Monitor,
  Moon,
  Palette,
  Shield,
  Sun,
  Trash2,
  User,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { SITE_URL } from '../config/site';
import { useAuth } from '../context/AuthContext';
import { usePlan } from '../context/PlanContext';
import { useTheme } from '../context/ThemeContext';
import { usePageMeta } from '../hooks/usePageMeta';
import type { AlertsChannel, TargetPracticeType, ThemePreference } from '../types/auth';
import { ACADEMIC_CYCLES, CAREER_AREAS } from '../types/internship';

function validatePeruPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s-]/g, '');
  if (!cleaned) return true; // optional
  return /^(\+51)?9\d{8}$/.test(cleaned);
}

export function ProfilePage() {
  const navigate = useNavigate();
  const {
    user,
    profile,
    loading,
    isSupabaseConfigured,
    updateProfile,
    updatePassword,
    signOut,
    deleteAccount,
  } = useAuth();
  const { isPro, cvAnalysesUsed, cvAnalysesLimit, referralCode, referralsCount } = usePlan();
  const { theme, setTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<'personal' | 'preferences' | 'security' | 'summary'>(
    'personal'
  );

  // Form fields synced from profile
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [university, setUniversity] = useState('');
  const [career, setCareer] = useState<string>(CAREER_AREAS[0]);
  const [cycle, setCycle] = useState<string>('7mo ciclo');
  const [targetType, setTargetType] = useState<TargetPracticeType>('ambas');
  const [linkedinUrl, setLinkedinUrl] = useState('');

  // Preferences
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const [alertsChannel, setAlertsChannel] = useState<AlertsChannel>('email');

  // Security
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Feedback
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  usePageMeta({
    title: 'Mi Perfil | ChambaPre',
    description: 'Gestiona tus datos académicos, preferencias de alertas, tema y seguridad de cuenta.',
    canonicalPath: '/perfil',
    robots: 'noindex, nofollow',
  });

  useEffect(() => {
    if (!loading && !user) {
      navigate('/ingresar', { replace: true });
    }
  }, [loading, user, navigate]);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.fullName);
    setUsername(profile.username);
    setPhone(profile.phone);
    setUniversity(profile.university);
    setCareer(profile.career || CAREER_AREAS[0]);
    setCycle(profile.cycle || '7mo ciclo');
    setTargetType(profile.targetType || 'ambas');
    setLinkedinUrl(profile.linkedinUrl);
    setAlertsEnabled(profile.alertsEnabled);
    setAlertsChannel(profile.alertsChannel || 'email');
  }, [profile]);

  if (loading || !user || !profile) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-12">
        <div className="h-80 rounded-3xl bg-white/70 border border-[#E7DFD1] animate-pulse" />
      </main>
    );
  }

  const initials = (profile.fullName || profile.email)
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const referralUrl = `${SITE_URL}/?ref=${referralCode}`;

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3200);
  };

  const handleSavePersonal = async (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      showToast('err', 'Tu nombre completo es obligatorio.');
      return;
    }
    if (!validatePeruPhone(phone)) {
      showToast('err', 'Ingresa un celular peruano válido (ej. +51 987 654 321 o 9 dígitos).');
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        fullName: fullName.trim(),
        username: username.trim().replace(/^@+/, ''),
        phone: phone.trim(),
        university: university.trim(),
        career,
        cycle,
        targetType,
        linkedinUrl: linkedinUrl.trim(),
      });
      showToast('ok', 'Perfil actualizado');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
    }
  };

  const handleThemeSelect = async (nextTheme: ThemePreference) => {
    setTheme(nextTheme);
    try {
      await updateProfile({ themePreference: nextTheme });
      showToast('ok', 'Preferencia de tema guardada');
    } catch {
      // Theme still applied locally
    }
  };

  const handleSavePreferences = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        themePreference: theme,
        alertsEnabled,
        alertsChannel,
      });
      showToast('ok', 'Perfil actualizado');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error al guardar preferencias.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('err', 'La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      showToast('err', 'Las contraseñas no coinciden.');
      return;
    }

    setSaving(true);
    try {
      await updatePassword(newPassword);
      setNewPassword('');
      setConfirmNewPassword('');
      showToast('ok', 'Contraseña actualizada correctamente');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'No se pudo cambiar la contraseña.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyRef = async () => {
    try {
      await navigator.clipboard.writeText(referralUrl);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const handleDeleteAccount = async () => {
    await deleteAccount();
    navigate('/');
  };

  return (
    <main className="max-w-5xl mx-auto px-3 sm:px-6 pt-6 sm:pt-10 space-y-6">
      {/* Header Profile Card */}
      <section className="surface-card rounded-3xl p-5 sm:p-7 bg-[#FFFDF8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={profile.fullName}
              className="w-16 h-16 rounded-2xl object-cover border border-[#E7DFD1] shrink-0"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-[#C2590A] text-white font-display font-extrabold text-xl flex items-center justify-center shrink-0">
              {initials}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display font-extrabold text-xl sm:text-2xl text-[#1C1917] truncate">
                {profile.fullName}
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  isPro
                    ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                    : 'bg-[#FAF6EE] text-[#57534E] border-[#E7DFD1]'
                }`}
              >
                {isPro ? 'Pase Postulante Pro' : 'Plan Gratis'}
              </span>
              {!isSupabaseConfigured && (
                <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-[10px] font-bold">
                  Modo local
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[#57534E] truncate mt-0.5">
              {profile.username ? `@${profile.username} • ` : ''}
              {profile.email}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E7DFD1] bg-white hover:border-[#B91C1C] hover:text-[#B91C1C] text-xs font-bold text-[#57534E] shrink-0 self-start sm:self-center transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Cerrar sesión
        </button>
      </section>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold border flex items-center gap-2 ${
            toast.type === 'ok'
              ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
              : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast.text}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="inline-flex flex-wrap p-1 rounded-2xl bg-[#F3ECE0] border border-[#E7DFD1]">
        {[
          { id: 'personal', label: 'Datos personales', icon: User },
          { id: 'preferences', label: 'Apariencia y alertas', icon: Palette },
          { id: 'security', label: 'Seguridad', icon: Shield },
          { id: 'summary', label: 'Resumen y referidos', icon: Crown },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                active ? 'bg-[#1C1917] text-white' : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Personal & Academic Data */}
      {activeTab === 'personal' && (
        <form
          onSubmit={handleSavePersonal}
          className="surface-card rounded-3xl p-6 sm:p-8 bg-white space-y-5"
        >
          <h2 className="font-display font-bold text-lg text-[#1C1917]">
            Datos personales y académicos
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#1C1917] mb-1">
                Nombre completo *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1C1917] mb-1">
                Usuario (@username)
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="valeria.quispe"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1C1917] mb-1">
                Celular / WhatsApp (Perú)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+51 987 654 321"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1C1917] mb-1">Universidad</label>
              <input
                type="text"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder="Ej. PUCP, UNMSM, UNI, UP, UPC..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1C1917] mb-1">
                Carrera / Área de interés
              </label>
              <select
                value={career}
                onChange={(e) => setCareer(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
              >
                {CAREER_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1C1917] mb-1">Ciclo actual</label>
              <select
                value={cycle}
                onChange={(e) => setCycle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
              >
                {ACADEMIC_CYCLES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1C1917] mb-1">
                Tipo de práctica que buscas
              </label>
              <select
                value={targetType}
                onChange={(e) => setTargetType(e.target.value as TargetPracticeType)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
              >
                <option value="pre">Prácticas Preprofesionales</option>
                <option value="pro">Prácticas Profesionales</option>
                <option value="ambas">Ambas (Pre y Pro)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1C1917] mb-1">
                Perfil de LinkedIn (opcional)
              </label>
              <input
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/tu-usuario"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-xl bg-[#C2590A] hover:bg-[#A54907] disabled:opacity-60 text-white text-sm font-bold transition-colors"
          >
            {saving ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </form>
      )}

      {/* TAB 2: Appearance & Alerts Preferences */}
      {activeTab === 'preferences' && (
        <form
          onSubmit={handleSavePreferences}
          className="surface-card rounded-3xl p-6 sm:p-8 bg-white space-y-6"
        >
          <div className="space-y-3">
            <h2 className="font-display font-bold text-lg text-[#1C1917]">Tema de la interfaz</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  id: 'light' as ThemePreference,
                  label: 'Claro (Crema)',
                  desc: 'Fondo cálido ChambaPre',
                  icon: Sun,
                },
                {
                  id: 'dark' as ThemePreference,
                  label: 'Oscuro',
                  desc: 'Carbón cálido descansado',
                  icon: Moon,
                },
                {
                  id: 'system' as ThemePreference,
                  label: 'Sistema',
                  desc: 'Según tu dispositivo',
                  icon: Monitor,
                },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleThemeSelect(opt.id)}
                    className={`p-4 rounded-2xl border text-left transition-colors ${
                      active
                        ? 'bg-[#FEF3C7] border-[#C2590A] ring-2 ring-[#C2590A]/20'
                        : 'bg-[#FFFDF8] border-[#E7DFD1] hover:border-[#D6C7B2]'
                    }`}
                  >
                    <Icon className="w-5 h-5 text-[#C2590A] mb-2" />
                    <p className="font-display font-bold text-sm text-[#1C1917]">{opt.label}</p>
                    <p className="text-xs text-[#57534E] mt-0.5">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-5 border-t border-[#F3ECE0] space-y-4">
            <h2 className="font-display font-bold text-lg text-[#1C1917] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#C2590A]" />
              Preferencias de alertas
            </h2>

            <label className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[#FAF6EE] border border-[#E7DFD1] cursor-pointer">
              <div>
                <p className="text-sm font-bold text-[#1C1917]">Recibir alertas de convocatorias</p>
                <p className="text-xs text-[#57534E]">
                  Te avisaremos según tu carrera ({career}) y ciclo ({cycle}).
                </p>
              </div>
              <input
                type="checkbox"
                checked={alertsEnabled}
                onChange={(e) => setAlertsEnabled(e.target.checked)}
                className="w-5 h-5 accent-[#047857]"
              />
            </label>

            <div>
              <span className="block text-xs font-bold text-[#1C1917] mb-1.5">
                Canal preferido
              </span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'email' as AlertsChannel, label: 'Correo' },
                  { id: 'whatsapp' as AlertsChannel, label: 'WhatsApp' },
                  { id: 'both' as AlertsChannel, label: 'Ambos' },
                ].map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setAlertsChannel(ch.id)}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition-colors ${
                      alertsChannel === ch.id
                        ? 'bg-[#1C1917] text-white border-[#1C1917]'
                        : 'bg-[#FAF6EE] text-[#57534E] border-[#E7DFD1]'
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 rounded-xl bg-[#C2590A] hover:bg-[#A54907] disabled:opacity-60 text-white text-sm font-bold transition-colors"
            >
              {saving ? 'Guardando...' : 'Guardar preferencias'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 3: Security & Account */}
      {activeTab === 'security' && (
        <div className="space-y-5">
          <div className="surface-card rounded-3xl p-6 sm:p-8 bg-white space-y-4">
            <h2 className="font-display font-bold text-lg text-[#1C1917] flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#C2590A]" />
              Contraseña
            </h2>

            {user.provider === 'google' && (
              <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-4 text-xs sm:text-sm text-[#065F46]">
                Iniciaste sesión con <strong>Google</strong>, por lo que tu contraseña principal se
                gestiona desde tu cuenta de Google. Si deseas, también puedes establecer una
                contraseña adicional para ingresar con correo:
              </div>
            )}

            <form onSubmit={handleChangePassword} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#1C1917] mb-1">
                  Nueva contraseña
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1C1917] mb-1">
                  Confirmar nueva contraseña
                </label>
                <input
                  type="password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Repite la contraseña"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={saving || !newPassword}
                  className="px-5 py-2.5 rounded-xl bg-[#1C1917] hover:bg-[#292524] disabled:opacity-50 text-white text-xs sm:text-sm font-bold"
                >
                  Actualizar contraseña
                </button>
              </div>
            </form>
          </div>

          {/* Delete Account */}
          <div className="surface-card rounded-3xl p-6 bg-white space-y-3 border-[#FECACA]">
            <h2 className="font-display font-bold text-base text-[#B91C1C] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Zona de cuenta
            </h2>
            <p className="text-xs sm:text-sm text-[#57534E]">
              Si deseas eliminar tus datos de perfil de ChambaPre, puedes hacerlo aquí de forma
              inmediata.
            </p>
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-bold text-[#B91C1C] hover:bg-[#FEE2E2]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Eliminar mi cuenta
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleDeleteAccount}
                  className="px-4 py-2 rounded-xl bg-[#B91C1C] text-white text-xs font-bold"
                >
                  Sí, eliminar definitivamente
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-4 py-2 rounded-xl border border-[#E7DFD1] text-xs font-bold text-[#57534E]"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: Account Summary & Referrals */}
      {activeTab === 'summary' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="surface-card rounded-3xl p-6 bg-white space-y-4">
            <h2 className="font-display font-bold text-lg text-[#1C1917] flex items-center gap-2">
              <Crown className="w-4 h-4 text-[#C2590A]" />
              Tu plan actual
            </h2>
            <p className="font-display font-extrabold text-2xl text-[#1C1917]">
              {isPro ? 'Pase Postulante (Pro)' : 'Plan Gratis'}
            </p>
            <p className="text-xs sm:text-sm text-[#57534E]">
              Análisis de CV usados este mes:{' '}
              <strong className="text-[#1C1917]">
                {cvAnalysesUsed} / {isPro ? 'Ilimitados' : cvAnalysesLimit}
              </strong>
            </p>
            <Link
              to="/planes"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#C2590A] hover:bg-[#A54907] text-white text-xs sm:text-sm font-bold"
            >
              {isPro ? 'Gestionar mi plan' : 'Pasar a Pase Postulante'}
            </Link>
          </div>

          <div className="surface-card rounded-3xl p-6 bg-white space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-[#1C1917] flex items-center gap-2">
                <Gift className="w-4 h-4 text-[#047857]" />
                Tu enlace de referido
              </h2>
              <span className="px-2.5 py-1 rounded-xl bg-[#ECFDF5] text-xs font-extrabold text-[#065F46]">
                {referralsCount} / 3
              </span>
            </div>
            <p className="text-xs text-[#57534E]">
              Invita a 3 amigos y desbloquea 7 días gratis de Pase Postulante.
            </p>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={referralUrl}
                className="flex-1 px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D6C7B2] font-mono text-xs"
              />
              <button
                type="button"
                onClick={handleCopyRef}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#1C1917] text-white text-xs font-bold shrink-0"
              >
                {copiedRef ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#34D399]" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copiar
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default ProfilePage;
