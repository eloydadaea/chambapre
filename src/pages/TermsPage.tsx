import { ArrowLeft, FileText, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  BRAND_NAME,
  CONTACT_EMAIL,
  INSTAGRAM_HANDLE,
  LAST_UPDATED,
  buildContactMailto,
} from '../config/legal';
import { usePageMeta } from '../hooks/usePageMeta';

export function TermsPage() {
  usePageMeta({
    title: `Términos y Condiciones | ${BRAND_NAME}`,
    description: `Conoce los términos de uso de ${BRAND_NAME} (${INSTAGRAM_HANDLE}), plataforma informativa independiente de curación de convocatorias de prácticas en Perú.`,
    canonicalPath: '/terminos',
    robots: 'index, follow',
  });

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#57534E] hover:text-[#1C1917] transition-colors mb-5"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver a convocatorias
      </Link>

      <article className="surface-card rounded-3xl p-6 sm:p-10 space-y-7 bg-[#FFFDF8]">
        <header className="space-y-2.5 pb-6 border-b border-[#E7DFD1]">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#FAF6EE] border border-[#E7DFD1] text-xs font-bold text-[#57534E]">
            <FileText className="w-3.5 h-3.5 text-[#C2590A]" />
            Última actualización: {LAST_UPDATED}
          </div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1917] tracking-tight">
            Términos y Condiciones
          </h1>
          <p className="text-sm text-[#57534E] leading-relaxed">
            Al acceder y utilizar <strong>{BRAND_NAME}</strong> ({INSTAGRAM_HANDLE}), aceptas las
            siguientes condiciones de uso de nuestra plataforma web.
          </p>
        </header>

        <section className="space-y-2.5">
          <h2 className="font-display font-bold text-lg text-[#1C1917]">
            1. Naturaleza del servicio
          </h2>
          <p className="text-sm sm:text-[15px] text-[#44403C] leading-relaxed">
            <strong>{BRAND_NAME}</strong> ({INSTAGRAM_HANDLE}) es un directorio y curador
            informativo independiente orientado a recopilar convocatorias públicas de prácticas
            preprofesionales y profesionales en Perú.{' '}
            <strong>
              No somos una agencia de empleos, bolsa de trabajo oficial ni reclutador
            </strong>{' '}
            de las empresas privadas ni de las entidades públicas mencionadas en la plataforma.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display font-bold text-lg text-[#1C1917]">
            2. Marcas comerciales, siglas y referencias
          </h2>
          <p className="text-sm sm:text-[15px] text-[#44403C] leading-relaxed">
            Todos los nombres comerciales, razones sociales, siglas, logotipos y referencias a
            empresas privadas o entidades del Estado pertenecen exclusivamente a sus respectivos
            titulares. Su mención en {BRAND_NAME} tiene un carácter estrictamente informativo y
            referencial para identificar la fuente original de cada convocatoria, sin implicar
            patrocinio, representación ni afiliación oficial.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display font-bold text-lg text-[#1C1917]">
            3. Enlaces externos y ausencia de garantía sobre terceros
          </h2>
          <p className="text-sm sm:text-[15px] text-[#44403C] leading-relaxed">
            Aunque verificamos las fuentes al momento de publicar, no garantizamos la vigencia
            continua, disponibilidad, condiciones económicas, veracidad de cambios posteriores ni el
            resultado de ningún proceso de selección. Toda postulación se realiza directamente en
            los portales o correos externos de cada organización, bajo sus propios términos y
            políticas.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display font-bold text-lg text-[#1C1917]">
            4. Uso adecuado de la plataforma
          </h2>
          <p className="text-sm sm:text-[15px] text-[#44403C] leading-relaxed">
            El sitio está destinado al uso personal e informativo de estudiantes y egresados. Queda
            prohibido realizar <em>scraping</em> abusivo, extracción automatizada masiva, intentos
            de acceso no autorizado al panel administrativo o cualquier uso fraudulento que afecte
            la disponibilidad o integridad del servicio.
          </p>
        </section>

        <section className="space-y-3 pt-4 border-t border-[#E7DFD1]">
          <h2 className="font-display font-bold text-lg text-[#1C1917]">
            5. Canal de rectificación o retiro de publicaciones
          </h2>
          <p className="text-sm sm:text-[15px] text-[#44403C] leading-relaxed">
            Si representas a una empresa o entidad pública y deseas solicitar la actualización,
            corrección de enlace o retiro inmediato de una convocatoria publicada, escríbenos a
            nuestro correo oficial y atenderemos tu solicitud a la brevedad:
          </p>
          <a
            href={buildContactMailto('Solicitud de rectificación o retiro de convocatoria - ChambaPre')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#D6C7B2] hover:border-[#C2590A] text-sm font-bold text-[#1C1917] transition-colors"
          >
            <Mail className="w-4 h-4 text-[#C2590A]" />
            {CONTACT_EMAIL}
          </a>
        </section>
      </article>
    </main>
  );
}
