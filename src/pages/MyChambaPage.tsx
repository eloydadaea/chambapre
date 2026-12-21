import { useState, type FormEvent } from 'react';
import {
  Bookmark,
  Calendar,
  Clock,
  Crown,
  ExternalLink,
  FileText,
  Lock,
  Plus,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Mascot } from '../components/Mascot';
import { useAuth } from '../context/AuthContext';
import { usePlan } from '../context/PlanContext';
import { usePageMeta } from '../hooks/usePageMeta';
import {
  createCustomApplication,
  deleteApplication,
  updateApplication,
} from '../services/applicationsService';
import {
  APPLICATION_STATUS_META,
  FREE_SAVED_APPLICATIONS_LIMIT,
  type ApplicationItem,
  type ApplicationStatus,
} from '../types/freemium';
import { formatDeadline, getDaysRemaining } from '../utils/formatters';

const KANBAN_COLUMNS: ApplicationStatus[] = ['saved', 'applied', 'interview', 'offer'];

function DeadlineUrgencyBadge({ deadline }: { deadline?: string }) {
  if (!deadline) return null;
  const days = getDaysRemaining(deadline);
  if (days < 0) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F3ECE0] text-[#78716C] text-[10px] font-bold">
        Cerró {formatDeadline(deadline)}
      </span>
    );
  }
  if (days <= 3) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-[10px] font-extrabold">
        <Clock className="w-3 h-3" />
        {days === 0 ? 'Cierra hoy' : days === 1 ? 'Cierra mañana' : `Cierra en ${days} días`}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-[#78716C]">
      <Calendar className="w-3 h-3" />
      {formatDeadline(deadline)}
    </span>
  );
}

export function MyChambaPage() {
  const { user } = useAuth();
  const { isPro, applications, refreshApplications } = usePlan();
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newDeadline, setNewDeadline] = useState('');
  const [newCvVersion, setNewCvVersion] = useState('');

  usePageMeta({
    title: 'Mi Chamba — Rastreador de Postulaciones | ChambaPre',
    description: 'Organiza tus prácticas guardadas y haz seguimiento de tus postulaciones en Perú.',
    canonicalPath: '/mi-chamba',
    robots: 'noindex, nofollow',
  });

  const handleAddCustom = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newCompany.trim()) return;
    if (!isPro && applications.length >= FREE_SAVED_APPLICATIONS_LIMIT) return;

    await createCustomApplication({
      title: newTitle,
      company: newCompany,
      url: newUrl,
      deadline: newDeadline,
      cvVersionNote: newCvVersion,
      status: 'saved',
    });
    await refreshApplications();
    setNewTitle('');
    setNewCompany('');
    setNewUrl('');
    setNewDeadline('');
    setNewCvVersion('');
    setShowAddForm(false);
  };

  const handleStatusChange = async (id: string, status: ApplicationStatus) => {
    await updateApplication(id, { status });
    await refreshApplications();
  };

  const handleCvNoteBlur = async (item: ApplicationItem, cvVersionNote: string) => {
    if (cvVersionNote === item.cvVersionNote) return;
    await updateApplication(item.id, { cvVersionNote });
    await refreshApplications();
  };

  const handleDelete = async (id: string) => {
    await deleteApplication(id);
    await refreshApplications();
  };

  const closingSoonCount = applications.filter((a) => {
    if (!a.deadline || a.status === 'rejected' || a.status === 'offer') return false;
    const d = getDaysRemaining(a.deadline);
    return d >= 0 && d <= 3;
  }).length;

  return (
    <main className="max-w-6xl mx-auto px-3 sm:px-6 pt-6 sm:pt-10 space-y-6">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E7DFD1]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1917] tracking-tight">
              Mi Chamba
            </h1>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                isPro
                  ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                  : 'bg-[#FAF6EE] text-[#57534E] border-[#E7DFD1]'
              }`}
            >
              {isPro
                ? 'Tablero Kanban ilimitado (Pro)'
                : `${applications.length} / ${FREE_SAVED_APPLICATIONS_LIMIT} guardadas (Gratis)`}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#57534E] mt-1">
            Guarda convocatorias, registra qué versión de CV enviaste y no pierdas ninguna fecha límite.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isPro || applications.length < FREE_SAVED_APPLICATIONS_LIMIT ? (
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1C1917] hover:bg-[#292524] text-white text-xs sm:text-sm font-bold transition-colors"
            >
              <Plus className="w-4 h-4" />
              Agregar postulación externa
            </button>
          ) : (
            <Link
              to="/planes"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C2590A] hover:bg-[#A54907] text-white text-xs sm:text-sm font-bold"
            >
              <Crown className="w-4 h-4" />
              Desbloquear ilimitadas (Pro)
            </Link>
          )}
        </div>
      </section>

      {/* Guest sync invite */}
      {!user && (
        <div className="rounded-2xl bg-[#FAF6EE] border border-[#E7DFD1] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-[#57534E]">
          <span>
            Estás usando <strong>Mi Chamba</strong> como visitante (guardado en este navegador).
            Crea tu cuenta gratis para sincronizar tus postulaciones en todos tus dispositivos.
          </span>
          <Link
            to="/registro"
            className="px-3.5 py-1.5 rounded-xl bg-[#1C1917] text-white font-bold shrink-0 self-start sm:self-auto"
          >
            Crear cuenta gratis
          </Link>
        </div>
      )}

      {/* Pro closing-soon alert strip */}
      {isPro && closingSoonCount > 0 && (
        <div className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#991B1B]">
          <Clock className="w-4 h-4 shrink-0" />
          <span>
            Tienes <strong>{closingSoonCount}</strong>{' '}
            {closingSoonCount === 1 ? 'convocatoria que cierra' : 'convocatorias que cierran'} en
            los próximos 3 días. ¡Prioriza tu envío hoy!
          </span>
        </div>
      )}

      {/* Optional Add Custom Application Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddCustom}
          className="surface-card rounded-3xl p-5 bg-[#FFFDF8] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-bold text-[#1C1917] mb-1">Puesto *</label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Ej. Practicante Pre Datos"
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#D6C7B2] text-xs sm:text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#1C1917] mb-1">Empresa *</label>
            <input
              type="text"
              required
              value={newCompany}
              onChange={(e) => setNewCompany(e.target.value)}
              placeholder="Ej. BCP"
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#D6C7B2] text-xs sm:text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#1C1917] mb-1">Fecha límite</label>
            <input
              type="date"
              value={newDeadline}
              onChange={(e) => setNewDeadline(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#D6C7B2] text-xs sm:text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#1C1917] mb-1">Versión de CV</label>
            <input
              type="text"
              value={newCvVersion}
              onChange={(e) => setNewCvVersion(e.target.value)}
              placeholder="Ej. CV Harvard Datos v2"
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#D6C7B2] text-xs sm:text-sm"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 py-2 px-4 rounded-xl bg-[#C2590A] hover:bg-[#A54907] text-white text-xs sm:text-sm font-bold"
            >
              Guardar
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="py-2 px-3 rounded-xl border border-[#E7DFD1] text-xs font-bold text-[#57534E]"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {/* Empty State */}
      {applications.length === 0 ? (
        <div className="surface-card rounded-3xl p-8 sm:p-12 text-center max-w-xl mx-auto">
          <Mascot size="lg" loading="lazy" className="mx-auto mb-4" />
          <h2 className="font-display font-bold text-xl text-[#1C1917]">
            Aún no has guardado convocatorias
          </h2>
          <p className="text-sm text-[#57534E] mt-2">
            Toca el ícono de guardar (<Bookmark className="w-3.5 h-3.5 inline" />) en cualquier
            práctica del buscador para organizar tus postulaciones aquí.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 mt-5 px-5 py-2.5 rounded-xl bg-[#C2590A] hover:bg-[#A54907] text-white text-sm font-bold"
          >
            Explorar convocatorias
          </Link>
        </div>
      ) : !isPro ? (
        /* FREE VIEW: Simple list (up to 5) + Kanban Pro upsell */
        <div className="space-y-6">
          <div className="surface-card rounded-3xl divide-y divide-[#F3ECE0]">
            {applications.map((item) => (
              <div
                key={item.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <p className="font-display font-bold text-base text-[#1C1917] truncate">
                    {item.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                    <span className="font-semibold">{item.company}</span>
                    {item.deadline && <DeadlineUrgencyBadge deadline={item.deadline} />}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {item.slug ? (
                    <Link
                      to={`/practica/${item.slug}`}
                      className="px-3 py-1.5 rounded-xl bg-[#FAF6EE] border border-[#E7DFD1] text-xs font-bold text-[#1C1917] hover:border-[#C2590A]"
                    >
                      Ver detalle
                    </Link>
                  ) : item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FAF6EE] border border-[#E7DFD1] text-xs font-bold text-[#1C1917]"
                    >
                      Abrir <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    aria-label="Eliminar de Mi Chamba"
                    className="p-2 rounded-xl text-[#78716C] hover:text-[#B91C1C] hover:bg-[#FEF2F2]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-3xl bg-[#1C1917] text-[#FFFDF8] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-[#FBBF24] shrink-0 mt-0.5" />
              <div>
                <p className="font-display font-bold text-base">
                  Desbloquea el Tablero Kanban ilimitado (Pro)
                </p>
                <p className="text-xs sm:text-sm text-[#D6D3D1] mt-0.5">
                  Organiza tus procesos en columnas (Guardada → Postulé → Entrevista → Oferta),
                  anota qué versión de CV enviaste y recibe alertas visuales de cierre próximo.
                </p>
              </div>
            </div>
            <Link
              to="/planes"
              className="px-4 py-2.5 rounded-xl bg-[#C2590A] hover:bg-[#A54907] text-white text-xs sm:text-sm font-bold shrink-0 text-center"
            >
              Activar Pase Postulante
            </Link>
          </div>
        </div>
      ) : (
        /* PRO VIEW: Full Kanban Board */
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {KANBAN_COLUMNS.map((colStatus) => {
            const colItems = applications.filter((item) => item.status === colStatus);
            const meta = APPLICATION_STATUS_META[colStatus];

            return (
              <div
                key={colStatus}
                className="rounded-3xl bg-[#FFFDF8] border border-[#E7DFD1] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F3ECE0]">
                  <span
                    className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${meta.badgeClass}`}
                  >
                    {meta.label}
                  </span>
                  <span className="text-xs font-bold text-[#78716C]">{colItems.length}</span>
                </div>

                {colItems.length === 0 ? (
                  <p className="text-xs text-[#A8A29E] py-4 text-center">Sin vacantes aquí</p>
                ) : (
                  <div className="space-y-3">
                    {colItems.map((item) => (
                      <article
                        key={item.id}
                        className="bg-white border border-[#E7DFD1] rounded-2xl p-3.5 space-y-2.5 shadow-2xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-[#78716C] truncate">
                              {item.company}
                            </p>
                            <h3 className="font-display font-bold text-sm text-[#1C1917] leading-snug">
                              {item.title}
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            aria-label="Eliminar"
                            className="p-1 text-[#A8A29E] hover:text-[#B91C1C]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <DeadlineUrgencyBadge deadline={item.deadline} />

                        {/* CV Version note */}
                        <div className="flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-[#78716C] shrink-0" />
                          <input
                            type="text"
                            defaultValue={item.cvVersionNote}
                            onBlur={(e) => handleCvNoteBlur(item, e.target.value)}
                            placeholder="Versión de CV enviada..."
                            className="w-full text-[11px] px-2 py-1 rounded-lg bg-[#FAF6EE] border border-[#E7DFD1] text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
                          />
                        </div>

                        {/* Status mover */}
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <select
                            aria-label="Cambiar estado"
                            value={item.status}
                            onChange={(e) =>
                              handleStatusChange(item.id, e.target.value as ApplicationStatus)
                            }
                            className="text-[11px] font-bold px-2 py-1 rounded-lg bg-[#FAF6EE] border border-[#D6C7B2] text-[#1C1917]"
                          >
                            {Object.entries(APPLICATION_STATUS_META).map(([key, val]) => (
                              <option key={key} value={key}>
                                {val.label}
                              </option>
                            ))}
                          </select>

                          {item.slug && (
                            <Link
                              to={`/practica/${item.slug}`}
                              className="text-[11px] font-bold text-[#C2590A] hover:underline"
                            >
                              Ver →
                            </Link>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}
    </main>
  );
}

export default MyChambaPage;
