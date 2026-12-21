import { Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import { InstagramIcon } from './InstagramIcon';
import { Mascot } from './Mascot';

export function Footer() {
  return (
    <footer className="border-t border-[#E7DFD1] bg-[#FFFDF8] mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <Mascot size="sm" className="rounded-xl" />
          <div>
            <p className="font-display font-bold text-[#1C1917] text-sm">
              ChambaPre | Prácticas Pre y Pro Perú
            </p>
            <p className="text-xs text-[#78716C] mt-0.5">
              Curamos convocatorias verificadas del sector privado y público para estudiantes y egresados en Perú.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
          <Link
            to="/alertas"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FEF3C7] text-[#92400E] hover:bg-[#FDE68A] transition-colors"
          >
            <Bell className="w-3.5 h-3.5" />
            Recibir alertas gratis
          </Link>
          <a
            href="https://instagram.com/chambapre.pe"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E7DFD1] text-[#1C1917] hover:border-[#C2590A] hover:text-[#C2590A] transition-colors"
          >
            <InstagramIcon className="w-3.5 h-3.5" />
            @chambapre.pe
          </a>
        </div>
      </div>
    </footer>
  );
}
