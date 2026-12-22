import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Bookmark,
  Crown,
  FileCheck2,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePlan } from '../context/PlanContext';
import { useTheme } from '../context/ThemeContext';
import { Mascot } from './Mascot';

export function Navbar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, profile, isAdmin, signOut, updateProfile } = useAuth();
  const { isPro, applications } = usePlan();
  const { resolvedTheme, toggleQuickTheme } = useTheme();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const navItems = [
    {
      to: '/',
      label: 'Convocatorias',
      icon: Search,
      match: pathname === '/' || pathname.startsWith('/practica'),
    },
    {
      to: '/analizador-cv',
      label: 'Analizar CV',
      icon: FileCheck2,
      match: pathname === '/analizador-cv',
    },
    {
      to: '/entrevistas',
      label: 'Entrevistas',
      icon: MessageSquare,
      match: pathname === '/entrevistas',
    },
    {
      to: '/linkedin',
      label: 'LinkedIn',
      icon: UserCheck,
      match: pathname === '/linkedin',
    },
    {
      to: '/mi-chamba',
      label: 'Mi Chamba',
      icon: Bookmark,
      badge: applications.length > 0 ? applications.length : undefined,
      match: pathname === '/mi-chamba',
    },
    {
      to: '/alertas',
      label: 'Alertas',
      icon: Bell,
      match: pathname === '/alertas',
    },
  ];

  const userInitials = (profile?.fullName || user?.email || 'U')
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleQuickThemeToggle = () => {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    toggleQuickTheme();
    if (user) {
      updateProfile({ themePreference: next }).catch(() => {});
    }
  };

  const handleLogout = async () => {
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
    await signOut();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF6EE]/95 backdrop-blur-md border-b border-[#E7DFD1]">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 min-w-0">
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2 sm:gap-2.5 group shrink-0 min-w-0"
        >
          <Mascot
            size="sm"
            className="rounded-xl shadow-xs group-hover:scale-105 transition-transform shrink-0"
          />
          <div className="leading-tight min-w-0">
            <span className="font-display font-extrabold text-base sm:text-lg tracking-tight text-[#1C1917] block">
              Chamba<span className="text-[#C2590A]">Pre</span>
            </span>
            <span className="hidden min-[380px]:block text-[11px] font-medium text-[#78716C] -mt-0.5 truncate">
              @chambapre.pe
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Navegación principal" className="hidden lg:flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                  item.match
                    ? 'bg-[#1C1917] text-[#FFFDF8]'
                    : 'text-[#57534E] hover:text-[#1C1917] hover:bg-[#F3ECE0]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                      item.match ? 'bg-[#C2590A] text-white' : 'bg-[#F3ECE0] text-[#1C1917]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}

          <Link
            to="/planes"
            className={`inline-flex items-center gap-1 ml-1 px-2.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-colors ${
              pathname === '/planes'
                ? 'bg-[#C2590A] text-white border-[#C2590A]'
                : isPro
                  ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                  : 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D] hover:bg-[#FDE68A]'
            }`}
          >
            <Crown className="w-3.5 h-3.5 shrink-0" />
            <span>{isPro ? 'Pro' : 'Planes'}</span>
          </Link>

          {/* Theme Toggle */}
          <button
            id="btn-theme-toggle"
            type="button"
            onClick={handleQuickThemeToggle}
            aria-label={resolvedTheme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            title={resolvedTheme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
            className="ml-1 p-2 rounded-xl border border-[#E7DFD1] bg-white text-[#57534E] hover:text-[#C2590A] transition-colors"
          >
            {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Auth Button or User Dropdown */}
          {user ? (
            <div ref={userMenuRef} className="relative ml-1">
              <button
                id="btn-user-menu"
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-expanded={userMenuOpen}
                className="inline-flex items-center gap-1.5 p-1 pr-2.5 rounded-xl border border-[#E7DFD1] bg-white hover:border-[#C2590A] transition-colors"
              >
                {profile?.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.fullName}
                    className="w-7 h-7 rounded-lg object-cover"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-lg bg-[#C2590A] text-white font-display font-extrabold text-xs flex items-center justify-center">
                    {userInitials}
                  </span>
                )}
                <span className="text-xs font-bold text-[#1C1917] max-w-[90px] truncate">
                  {profile?.fullName.split(' ')[0] || 'Cuenta'}
                </span>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 surface-card rounded-2xl p-1.5 shadow-lg z-50 bg-[#FFFDF8]">
                  <Link
                    to="/perfil"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#1C1917] hover:bg-[#FAF6EE]"
                  >
                    <User className="w-3.5 h-3.5 text-[#C2590A]" />
                    Mi Perfil
                  </Link>
                  <Link
                    to="/mi-chamba"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#1C1917] hover:bg-[#FAF6EE]"
                  >
                    <Bookmark className="w-3.5 h-3.5 text-[#047857]" />
                    Mi Chamba
                  </Link>
                  <Link
                    to="/planes"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#1C1917] hover:bg-[#FAF6EE]"
                  >
                    <Crown className="w-3.5 h-3.5 text-[#D97706]" />
                    Planes
                  </Link>
                  {isAdmin && (
                    <Link
                      id="nav-user-admin-link"
                      to="/admin"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-[#92400E] bg-[#FEF3C7]/60 hover:bg-[#FEF3C7] mt-0.5"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-[#C2590A]" />
                      Panel Admin
                    </Link>
                  )}
                  <div className="my-1 border-t border-[#E7DFD1]" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              id="btn-nav-login"
              to="/ingresar"
              className="inline-flex items-center gap-1.5 ml-1 px-3 py-2 rounded-xl bg-[#1C1917] hover:bg-[#292524] text-white text-xs font-bold whitespace-nowrap transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Ingresar</span>
            </Link>
          )}
        </nav>

        {/* Mobile / Tablet compact controls (zero overflow on 360px) */}
        <div className="flex lg:hidden items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleQuickThemeToggle}
            aria-label={resolvedTheme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            className="p-2 rounded-xl bg-white border border-[#E7DFD1] text-[#57534E]"
          >
            {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {user ? (
            <Link
              to="/perfil"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center gap-1.5 p-1 pr-2 rounded-xl bg-white border border-[#E7DFD1]"
              aria-label="Mi Perfil"
            >
              {profile?.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.fullName}
                  className="w-6 h-6 rounded-lg object-cover"
                />
              ) : (
                <span className="w-6 h-6 rounded-lg bg-[#C2590A] text-white font-display font-extrabold text-[10px] flex items-center justify-center">
                  {userInitials}
                </span>
              )}
              <span className="text-xs font-bold text-[#1C1917] hidden min-[390px]:inline max-w-[60px] truncate">
                {profile?.fullName.split(' ')[0]}
              </span>
            </Link>
          ) : (
            <Link
              to="/ingresar"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#1C1917] text-white text-xs font-bold whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Ingresar</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={mobileMenuOpen}
            className="p-2 rounded-xl bg-white border border-[#E7DFD1] text-[#1C1917]"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <nav
          aria-label="Menú móvil"
          className="lg:hidden border-t border-[#E7DFD1] bg-[#FFFDF8] px-4 py-3 space-y-1.5 shadow-md"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  item.match
                    ? 'bg-[#1C1917] text-white'
                    : 'text-[#44403C] hover:bg-[#FAF6EE]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[#FEF3C7] text-[#92400E]">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}

          <Link
            to="/planes"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-bold bg-[#FEF3C7] text-[#92400E]"
          >
            <Crown className="w-4 h-4 shrink-0" />
            {isPro ? 'Pase Postulante Activo' : 'Pase Postulante (Pro)'}
          </Link>

          {isAdmin && (
            <Link
              id="nav-mobile-admin-link"
              to="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-bold border transition-colors ${
                pathname === '/admin'
                  ? 'bg-[#1C1917] text-white border-[#1C1917]'
                  : 'bg-[#FFF7ED] text-[#9A3412] border-[#FED7AA] hover:bg-[#FFEDD5]'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0 text-[#C2590A]" />
              Panel Admin
            </Link>
          )}

          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              Cerrar sesión
            </button>
          )}
        </nav>
      )}
    </header>
  );
}
