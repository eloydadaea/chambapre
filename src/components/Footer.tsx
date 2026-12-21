import { Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BRAND_NAME, INSTAGRAM_HANDLE, buildContactMailto } from '../config/legal';
import { InstagramIcon } from './InstagramIcon';
import { Mascot } from './Mascot';

export function Footer() {
  return (
    <footer className="border-t border-[#E7DFD1] bg-[#FFFDF8] mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <Mascot size="sm" loading="lazy" className="rounded-xl" />
            <div>
              <p className="font-display font-bold text-[#1C1917] text-sm">
                {BRAND_NAME} | Prácticas Pre y Pro Perú
              </p>
              <p className="text-xs text-[#78716C] mt-0.5">
                Curamos convocatorias verificadas del sector privado y público para estudiantes y
                egresados en Perú.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
            <Link
              to="/publicar"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D6C7B2] text-[#1C1917] hover:border-[#047857] hover:text-[#047857] transition-colors"
            >
              Publicar vacante (Empresas)
            </Link>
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
              {INSTAGRAM_HANDLE}
            </a>
          </div>
        </div>

        {/* SEO Resources & Tools Row */}
        <div className="pt-5 border-t border-[#F3ECE0] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-[#57534E]">
          <Link to="/guia-practicante" className="hover:text-[#C2590A] transition-colors">
            Guía y Calculadora D.L. 1401
          </Link>
          <Link to="/recursos" className="hover:text-[#C2590A] transition-colors">
            Plantillas y Recursos
          </Link>
          <Link to="/pruebas" className="hover:text-[#C2590A] transition-colors">
            Mini-Pruebas (Excel / SQL)
          </Link>
          <Link to="/analizador-cv" className="hover:text-[#C2590A] transition-colors">
            Analizador de CV
          </Link>
          <Link to="/links" className="hover:text-[#C2590A] transition-colors">
            Links (@chambapre.pe)
          </Link>
        </div>

        {/* Discreet Legal Row */}
        <div className="pt-4 border-t border-[#F3ECE0] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#78716C]">
          <p>
            © {new Date().getFullYear()} {BRAND_NAME}. Directorio informativo independiente.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-medium">
            <Link to="/terminos" className="hover:text-[#1C1917] transition-colors">
              Términos y Condiciones
            </Link>
            <Link to="/privacidad" className="hover:text-[#1C1917] transition-colors">
              Política de Privacidad
            </Link>
            <a
              href={buildContactMailto('Contacto / Retirar convocatoria - ChambaPre')}
              className="hover:text-[#1C1917] transition-colors"
            >
              Contacto / Retirar convocatoria
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
