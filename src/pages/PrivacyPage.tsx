import { ArrowLeft, Mail, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  BRAND_NAME,
  CONTACT_EMAIL,
  INSTAGRAM_HANDLE,
  LAST_UPDATED,
  buildContactMailto,
} from '../config/legal';
import { usePageMeta } from '../hooks/usePageMeta';

export function PrivacyPage() {
  usePageMeta({
    title: `Política de Privacidad | ${BRAND_NAME}`,
    description: `Política de privacidad y protección de datos personales de ${BRAND_NAME} (${INSTAGRAM_HANDLE}) conforme a la Ley N° 29733 del Perú.`,
    canonicalPath: '/privacidad',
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
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-bold text-[#065F46]">
            <Shield className="w-3.5 h-3.5 text-[#047857]" />
            Última actualización: {LAST_UPDATED}
          </div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1917] tracking-tight">
            Política de Privacidad y Protección de Datos
          </h1>
          <p className="text-sm text-[#57534E] leading-relaxed">
            En <strong>{BRAND_NAME}</strong> ({INSTAGRAM_HANDLE}) cuidamos tu información personal
            de manera transparente y conforme a la normativa peruana vigente.
          </p>
        </header>

        <section className="space-y-2.5">
          <h2 className="font-display font-bold text-lg text-[#1C1917]">
            1. Marco normativo aplicable
          </h2>
          <p className="text-sm sm:text-[15px] text-[#44403C] leading-relaxed">
            El tratamiento de los datos personales recopilados a través de esta plataforma se rige
            por la <strong>Ley N° 29733 — Ley de Protección de Datos Personales del Perú</strong> y
            su Reglamento (Decreto Supremo N° 003-2013-JUS), así como sus normas complementarias.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display font-bold text-lg text-[#1C1917]">
            2. Datos que recopilamos en Alertas
          </h2>
          <p className="text-sm sm:text-[15px] text-[#44403C] leading-relaxed">
            Puedes explorar las convocatorias de {BRAND_NAME} sin crear cuenta ni entregar datos
            personales. Únicamente cuando te registras voluntariamente en{' '}
            <Link to="/alertas" className="font-semibold text-[#C2590A] hover:underline">
              /alertas
            </Link>{' '}
            recopilamos:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-[15px] text-[#44403C]">
            <li>Nombre.</li>
            <li>Correo electrónico y/o número de WhatsApp (según el canal que elijas).</li>
            <li>Carrera o área de interés.</li>
            <li>Ciclo académico actual o condición de egresado/bachiller.</li>
            <li>Tipo de práctica que buscas (preprofesional, profesional o ambas).</li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display font-bold text-lg text-[#1C1917]">
            3. Finalidad y compromiso de confidencialidad
          </h2>
          <p className="text-sm sm:text-[15px] text-[#44403C] leading-relaxed">
            Tus datos se utilizan <strong>exclusivamente</strong> para enviarte alertas y resúmenes
            informativos de convocatorias de prácticas acordes a tu perfil.{' '}
            <strong>No vendemos, alquilamos ni cedemos tus datos personales a terceros</strong> ni a
            empresas reclutadoras.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display font-bold text-lg text-[#1C1917]">
            4. Derechos ARCO y solicitud de baja
          </h2>
          <p className="text-sm sm:text-[15px] text-[#44403C] leading-relaxed">
            Como titular de tus datos personales, puedes ejercer en cualquier momento tus derechos
            de <strong>Acceso, Rectificación, Cancelación (eliminación) y Oposición (ARCO)</strong>,
            así como solicitar tu baja definitiva de las alertas, enviándonos un correo con el
            asunto <em>&ldquo;Derechos ARCO / Baja de alertas&rdquo;</em> indicando el correo o
            número con el que te registraste:
          </p>
          <a
            href={buildContactMailto('Derechos ARCO / Baja de alertas - ChambaPre')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#D6C7B2] hover:border-[#047857] text-sm font-bold text-[#1C1917] transition-colors"
          >
            <Mail className="w-4 h-4 text-[#047857]" />
            {CONTACT_EMAIL}
          </a>
        </section>

        <section className="space-y-2.5 pt-4 border-t border-[#E7DFD1]">
          <h2 className="font-display font-bold text-lg text-[#1C1917]">
            5. Uso de almacenamiento local del navegador
          </h2>
          <p className="text-sm sm:text-[15px] text-[#44403C] leading-relaxed">
            Esta plataforma utiliza almacenamiento técnico del propio navegador (
            <code className="font-mono text-xs bg-[#FAF6EE] px-1.5 py-0.5 rounded border border-[#E7DFD1]">
              localStorage
            </code>{' '}
            y{' '}
            <code className="font-mono text-xs bg-[#FAF6EE] px-1.5 py-0.5 rounded border border-[#E7DFD1]">
              sessionStorage
            </code>
            ) para guardar preferencias locales de funcionamiento y mantener la sesión de
            administración interna. No utilizamos cookies de seguimiento publicitario de terceros.
          </p>
        </section>
      </article>
    </main>
  );
}
