import { Bell, LayoutGrid, Search } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { InstagramIcon } from './InstagramIcon';
import { Mascot } from './Mascot';

export function Navbar() {
  const { pathname } = useLocation();

  const navItems = [
    { to: '/', label: 'Convocatorias', icon: Search, match: pathname === '/' || pathname.startsWith('/practica') },
    { to: '/alertas', label: 'Alertas', icon: Bell, match: pathname === '/alertas' },
    { to: '/admin', label: 'Admin & IG', icon: LayoutGrid, match: pathname === '/admin' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#FAF6EE]/95 backdrop-blur-md border-b border-[#E7DFD1]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <Mascot size="sm" className="rounded-xl shadow-xs group-hover:scale-105 transition-transform" />
          <div className="leading-tight">
            <span className="font-display font-extrabold text-lg tracking-tight text-[#1C1917] block">
              Chamba<span className="text-[#C2590A]">Pre</span>
            </span>
            <span className="text-[11px] font-medium text-[#78716C] block -mt-0.5">
              @chambapre.pe
            </span>
          </div>
        </Link>

        <nav aria-label="Navegación principal" className="flex items-center gap-1 sm:gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                  item.match
                    ? 'bg-[#1C1917] text-[#FFFDF8]'
                    : 'text-[#57534E] hover:text-[#1C1917] hover:bg-[#F3ECE0]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <a
            href="https://instagram.com/chambapre.pe"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:inline-flex items-center gap-1.5 ml-1 px-3 py-2 rounded-xl text-xs font-semibold border border-[#E7DFD1] bg-[#FFFDF8] text-[#1C1917] hover:border-[#C2590A] hover:text-[#C2590A] transition-colors"
            title="Seguir a @chambapre.pe en Instagram"
          >
            <InstagramIcon className="w-3.5 h-3.5" />
            <span>Instagram</span>
          </a>
        </nav>
      </div>
    </header>
  );
}
