import { useState } from 'react';
import {
  Bell,
  Bookmark,
  Crown,
  FileCheck2,
  Menu,
  MessageSquare,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { usePlan } from '../context/PlanContext';
import { Mascot } from './Mascot';

export function Navbar() {
  const { pathname } = useLocation();
  const { isPro, applications } = usePlan();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
            <span className="text-[11px] font-medium text-[#78716C] block -mt-0.5 truncate">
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
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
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
            className={`inline-flex items-center gap-1.5 ml-1 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-colors ${
              pathname === '/planes'
                ? 'bg-[#C2590A] text-white border-[#C2590A]'
                : isPro
                  ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                  : 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D] hover:bg-[#FDE68A]'
            }`}
          >
            <Crown className="w-3.5 h-3.5 shrink-0" />
            <span>{isPro ? 'Pro Activo' : 'Pase Pro'}</span>
          </Link>
        </nav>

        {/* Mobile / Tablet compact controls (zero overflow on 360px) */}
        <div className="flex lg:hidden items-center gap-1.5 shrink-0">
          <Link
            to="/analizador-cv"
            onClick={() => setMobileMenuOpen(false)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap ${
              pathname === '/analizador-cv'
                ? 'bg-[#1C1917] text-white'
                : 'bg-white border border-[#E7DFD1] text-[#1C1917]'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5 text-[#C2590A]" />
            <span>CV</span>
          </Link>

          <Link
            to="/planes"
            onClick={() => setMobileMenuOpen(false)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border ${
              isPro
                ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                : 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            <span>{isPro ? 'Pro' : 'Planes'}</span>
          </Link>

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
        </nav>
      )}
    </header>
  );
}
