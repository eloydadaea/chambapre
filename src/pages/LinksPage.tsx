import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  BookOpen,
  FileCheck2,
  FolderDown,
  MessageCircle,
  Search,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { InstagramIcon } from '../components/InstagramIcon';
import { Mascot } from '../components/Mascot';
import { COMMUNITY_CHANNEL_URL } from '../config/site';
import { usePageMeta } from '../hooks/usePageMeta';
import { getInternships } from '../services/internshipService';
import { getDaysRemaining } from '../utils/formatters';

export function LinksPage() {
  const [activeCount, setActiveCount] = useState<number | null>(null);

  usePageMeta({
    title: 'Enlaces oficiales | ChambaPre (@chambapre.pe)',
    description:
      'Accede en un toque a las convocatorias de prácticas activas hoy en Perú, analizador de CV ATS, guía D.L. 1401, recursos gratis y canal de comunidad de @chambapre.pe.',
    canonicalPath: '/links',
    robots: 'index, follow',
  });

  useEffect(() => {
    getInternships().then((list) => {
      const active = list.filter((i) => getDaysRemaining(i.deadline) >= 0).length;
      setActiveCount(active);
    });
  }, []);

  const internalLinks = [
    {
      to: '/',
      title: 'Convocatorias de hoy',
      subtitle:
        activeCount !== null
          ? `${activeCount} prácticas activas verificadas en Perú`
          : 'Sector privado y público con link directo',
      icon: Search,
      highlight: true,
    },
    {
      to: '/analizador-cv',
      title: 'Analizador de CV (ATS + Harvard)',
      subtitle: 'Revisa tu CV y descárgalo en Formato Harvard',
      icon: FileCheck2,
    },
    {
      to: '/alertas',
      title: 'Alertas gratis por carrera',
      subtitle: 'Te avisamos cuando salga tu práctica ideal',
      icon: Bell,
    },
    {
      to: '/guia-practicante',
      title: 'Guía y Calculadora D.L. 1401',
      subtitle: 'Tus derechos, media subvención y vacaciones',
      icon: BookOpen,
    },
    {
      to: '/recursos',
      title: 'Recursos y plantillas gratis',
      subtitle: 'CV Harvard .docx, correos en frío y checklist',
      icon: FolderDown,
    },
    {
      to: '/pruebas',
      title: 'Mini-pruebas técnicas (Excel, SQL, Power BI)',
      subtitle: 'Practica filtros frecuentes en Perú',
      icon: Sparkles,
    },
  ];

  return (
    <main className="max-w-md mx-auto px-4 pt-8 pb-12 space-y-6">
      <div className="flex flex-col items-center text-center space-y-3">
        <div className="p-2 rounded-3xl bg-[#FFFDF8] border border-[#E7DFD1] shadow-xs">
          <Mascot size="lg" className="border-0 rounded-2xl" />
        </div>
        <div>
          <h1 className="font-display font-extrabold text-2xl text-[#1C1917] tracking-tight">
            Chamba<span className="text-[#C2590A]">Pre</span>
          </h1>
          <p className="text-xs font-semibold text-[#78716C] mt-0.5">
            @chambapre.pe • Prácticas Pre y Pro en Perú
          </p>
        </div>

        {activeCount !== null && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-bold text-[#065F46]">
            <span className="w-2 h-2 rounded-full bg-[#047857]" />
            {activeCount} convocatorias activas hoy
          </span>
        )}
      </div>

      <div className="space-y-2.5">
        {internalLinks.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center justify-between gap-3 p-4 rounded-2xl border transition-all ${
                item.highlight
                  ? 'bg-[#C2590A] border-[#C2590A] text-white shadow-sm hover:bg-[#A54907]'
                  : 'bg-white border-[#E7DFD1] text-[#1C1917] hover:border-[#C2590A] shadow-2xs'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    item.highlight ? 'bg-white/15 text-white' : 'bg-[#FAF6EE] text-[#C2590A]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-display font-bold text-sm leading-tight truncate">
                    {item.title}
                  </p>
                  <p
                    className={`text-xs mt-0.5 truncate ${
                      item.highlight ? 'text-white/85' : 'text-[#57534E]'
                    }`}
                  >
                    {item.subtitle}
                  </p>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 shrink-0 opacity-80" />
            </Link>
          );
        })}

        {/* Community Channel External CTA */}
        <a
          href={COMMUNITY_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] hover:bg-[#D1FAE5] transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#047857] text-white flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-display font-bold text-sm leading-tight truncate">
                Canal de WhatsApp / Telegram
              </p>
              <p className="text-xs text-[#047857] mt-0.5 truncate">
                Avisos diarios gratis directo en tu celular
              </p>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 shrink-0" />
        </a>
      </div>

      <div className="text-center pt-2">
        <a
          href="https://instagram.com/chambapre.pe"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#57534E] hover:text-[#1C1917]"
        >
          <InstagramIcon className="w-4 h-4" />
          Seguir a @chambapre.pe en Instagram
        </a>
      </div>
    </main>
  );
}

export default LinksPage;
