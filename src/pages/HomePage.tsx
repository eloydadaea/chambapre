import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Bell,
  MapPin,
  MessageCircle,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { InternshipCard } from '../components/InternshipCard';
import { Mascot } from '../components/Mascot';
import { COMMUNITY_CHANNEL_URL } from '../config/site';
import { usePageMeta } from '../hooks/usePageMeta';
import { getInternships } from '../services/internshipService';
import {
  CAREER_AREAS,
  CITY_REGIONS,
  LIMA_ZONES,
  type CareerArea,
  type CityRegion,
  type Internship,
  type InternshipFilters,
  type LimaZone,
  type ModalityType,
  type SectorType,
} from '../types/internship';
import { getDaysRemaining } from '../utils/formatters';
import { trackAnalyticsEvent } from '../utils/tracking';

type SortOption = 'closing' | 'recent' | 'stipend';

const INITIAL_FILTERS: InternshipFilters = {
  query: '',
  type: 'all',
  sector: 'all',
  modality: 'all',
  area: 'all',
  cityRegion: 'all',
  zone: 'all',
};

function getStipendScore(stipend?: string): number {
  if (!stipend || !stipend.trim()) return 0;
  // Prioritize explicit monetary amounts (e.g. "S/ 1,250") over generic stipend text
  const match = stipend.match(/S\/\s*([\d,]+)/i);
  if (match) {
    const parsed = Number(match[1].replace(/,/g, ''));
    return Number.isFinite(parsed) ? 10000 + parsed : 5000;
  }
  return 1000;
}

export function HomePage() {
  const [internships, setInternships] = useState<Internship[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<InternshipFilters>(INITIAL_FILTERS);
  const [sortBy, setSortBy] = useState<SortOption>('closing');
  const [showClosed, setShowClosed] = useState(false);
  const lastTrackedZeroQueryRef = useRef<string>('');

  usePageMeta({
    title: 'ChambaPre | Prácticas Preprofesionales y Profesionales en Perú',
    description:
      'Encuentra convocatorias verificadas de prácticas preprofesionales y profesionales en Perú (sector privado y público). Curado diariamente por @chambapre.pe.',
    canonicalPath: '/',
    robots: 'index, follow',
  });

  useEffect(() => {
    let mounted = true;
    getInternships().then((data) => {
      if (mounted) {
        setInternships(data);
        setLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const { activeInternships, expiredInternships } = useMemo(() => {
    const active: Internship[] = [];
    const expired: Internship[] = [];
    for (const item of internships) {
      if (getDaysRemaining(item.deadline) < 0) {
        expired.push(item);
      } else {
        active.push(item);
      }
    }
    return { activeInternships: active, expiredInternships: expired };
  }, [internships]);

  // If expired list becomes empty, ensure we return to active view
  useEffect(() => {
    if (showClosed && expiredInternships.length === 0) {
      setShowClosed(false);
    }
  }, [showClosed, expiredInternships.length]);

  const filteredInternships = useMemo(() => {
    const source = showClosed ? expiredInternships : activeInternships;
    const q = filters.query.trim().toLowerCase();

    return source
      .filter((item) => {
        if (filters.type !== 'all' && item.type !== filters.type) return false;
        if (filters.sector !== 'all' && item.sector !== filters.sector) return false;
        if (filters.modality !== 'all' && item.modality !== filters.modality) return false;
        if (filters.area !== 'all' && item.area !== filters.area) return false;
        if (filters.cityRegion !== 'all' && item.cityRegion !== filters.cityRegion) return false;
        if (filters.cityRegion === 'Lima' && filters.zone !== 'all' && item.zone !== filters.zone) {
          return false;
        }

        if (q) {
          const haystack = [
            item.title,
            item.company,
            item.shortName || '',
            item.area,
            item.locationDetail,
            item.zone || '',
            item.summary,
            item.requirements.join(' '),
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        // Pin B2B featured internships at the top of active feed
        if (!showClosed) {
          const featDiff = Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
          if (featDiff !== 0) return featDiff;
        }
        if (sortBy === 'recent') {
          const pubDiff = b.publishedAt.localeCompare(a.publishedAt);
          return pubDiff !== 0 ? pubDiff : b.id.localeCompare(a.id);
        }
        if (sortBy === 'stipend') {
          const scoreDiff = getStipendScore(b.stipend) - getStipendScore(a.stipend);
          return scoreDiff !== 0 ? scoreDiff : a.deadline.localeCompare(b.deadline);
        }
        // Default: closing soonest first (or most recently closed when viewing expired)
        return showClosed
          ? b.deadline.localeCompare(a.deadline)
          : a.deadline.localeCompare(b.deadline);
      });
  }, [activeInternships, expiredInternships, showClosed, filters, sortBy]);

  // Debounced tracking for zero-result searches so admin knows which vacancies to curate next
  useEffect(() => {
    const q = filters.query.trim();
    if (loading || q.length < 3 || filteredInternships.length > 0) return;
    if (lastTrackedZeroQueryRef.current === q.toLowerCase()) return;

    const timer = window.setTimeout(() => {
      lastTrackedZeroQueryRef.current = q.toLowerCase();
      trackAnalyticsEvent({
        eventType: 'zero_result_search',
        searchQuery: q,
      });
    }, 850);

    return () => window.clearTimeout(timer);
  }, [filters.query, filteredInternships.length, loading]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.query.trim()) count++;
    if (filters.type !== 'all') count++;
    if (filters.sector !== 'all') count++;
    if (filters.modality !== 'all') count++;
    if (filters.area !== 'all') count++;
    if (filters.cityRegion !== 'all') count++;
    if (filters.cityRegion === 'Lima' && filters.zone !== 'all') count++;
    return count;
  }, [filters]);

  const resetFilters = () => setFilters(INITIAL_FILTERS);

  return (
    <main className="max-w-6xl mx-auto px-3 sm:px-6 pt-5 sm:pt-10 overflow-x-clip">
      {/* Compact Hero */}
      <section className="surface-card rounded-3xl p-5 sm:p-8 lg:p-10 bg-[#FFFDF8]">
        <div className="flex flex-col-reverse md:flex-row items-center justify-between gap-6 lg:gap-10">
          <div className="w-full md:max-w-2xl min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-[#047857] mb-2">
              Curado diariamente por @chambapre.pe
            </p>
            <h1 className="font-display font-extrabold text-2xl sm:text-4xl lg:text-[42px] text-[#1C1917] tracking-tight leading-[1.12]">
              Tu próxima práctica en Perú, sin perder horas buscando
            </h1>
            <p className="text-sm sm:text-base text-[#57534E] mt-3 max-w-xl leading-relaxed">
              Convocatorias verificadas de prácticas preprofesionales y profesionales en empresas privadas líderes y entidades del Estado. Postula directo al enlace oficial.
            </p>

            {/* Live search bar */}
            <div className="mt-5 relative w-full min-w-0">
              <Search className="w-4 h-4 sm:w-5 sm:h-5 text-[#78716C] absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="search-internships"
                type="search"
                value={filters.query}
                onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
                placeholder="Busca empresa, puesto o carrera (BCP, SUNAT...)"
                className="w-full min-w-0 pl-10 sm:pl-11 pr-10 py-3 sm:py-3.5 rounded-2xl bg-white border border-[#D6C7B2] text-sm sm:text-base text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#C2590A] focus:ring-2 focus:ring-[#C2590A]/15 transition-all"
              />
              {filters.query && (
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, query: '' }))}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#78716C] hover:text-[#1C1917] hover:bg-[#FAF6EE]"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Mascot space */}
          <div className="shrink-0 flex flex-col items-center">
            <div className="p-2 rounded-3xl bg-[#FAF6EE] border border-[#E7DFD1] shadow-xs">
              <Mascot size="xl" className="border-0 rounded-2xl" />
            </div>
            <span className="mt-2 text-xs font-semibold text-[#78716C]">
              {activeInternships.length}{' '}
              {activeInternships.length === 1 ? 'convocatoria activa' : 'convocatorias activas'} hoy
            </span>
          </div>
        </div>
      </section>

      {/* Filters Section */}
      <section aria-label="Filtros de convocatorias" className="mt-6 space-y-3">
        {/* Type quick chips + discreet Closed tab (only when expired exist) */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 min-w-0">
            {[
              { value: 'all', label: 'Todas' },
              { value: 'pre', label: 'Prácticas Preprofesionales' },
              { value: 'pro', label: 'Prácticas Profesionales' },
            ].map((chip) => {
              const active = !showClosed && filters.type === chip.value;
              return (
                <button
                  key={chip.value}
                  type="button"
                  onClick={() => {
                    setShowClosed(false);
                    setFilters((prev) => ({
                      ...prev,
                      type: chip.value as InternshipFilters['type'],
                    }));
                  }}
                  className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors border shrink-0 ${
                    active
                      ? 'bg-[#C2590A] text-white border-[#C2590A] shadow-xs'
                      : 'bg-white text-[#57534E] border-[#E7DFD1] hover:border-[#C2590A]/50 hover:text-[#1C1917]'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}

            {expiredInternships.length > 0 && (
              <button
                id="tab-closed-internships"
                type="button"
                onClick={() => setShowClosed((prev) => !prev)}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors border shrink-0 ${
                  showClosed
                    ? 'bg-[#1C1917] text-white border-[#1C1917]'
                    : 'bg-[#FAF6EE] text-[#78716C] border-[#E7DFD1] hover:text-[#1C1917]'
                }`}
              >
                Cerradas ({expiredInternships.length})
              </button>
            )}
          </div>
        </div>

        {/* Dropdown filters — mobile-safe on 360px-430px */}
        <div className="grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <select
            id="filter-sector"
            aria-label="Filtrar por sector"
            value={filters.sector}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                sector: e.target.value as 'all' | SectorType,
              }))
            }
            className="w-full min-w-0 px-3 py-2.5 rounded-xl bg-white border border-[#E7DFD1] text-xs sm:text-sm font-medium text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
          >
            <option value="all">Sector: Todos</option>
            <option value="privado">Sector Privado</option>
            <option value="publico">Sector Público (Estado)</option>
          </select>

          <select
            id="filter-modality"
            aria-label="Filtrar por modalidad"
            value={filters.modality}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                modality: e.target.value as 'all' | ModalityType,
              }))
            }
            className="w-full min-w-0 px-3 py-2.5 rounded-xl bg-white border border-[#E7DFD1] text-xs sm:text-sm font-medium text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
          >
            <option value="all">Modalidad: Todas</option>
            <option value="presencial">Presencial</option>
            <option value="hibrido">Híbrido</option>
            <option value="remoto">Remoto</option>
          </select>

          <select
            id="filter-area"
            aria-label="Filtrar por carrera o área"
            value={filters.area}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                area: e.target.value as 'all' | CareerArea,
              }))
            }
            className="w-full min-w-0 px-3 py-2.5 rounded-xl bg-white border border-[#E7DFD1] text-xs sm:text-sm font-medium text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
          >
            <option value="all">Carrera / Área: Todas</option>
            {CAREER_AREAS.map((area) => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </select>

          <select
            id="filter-city"
            aria-label="Filtrar por ciudad o región"
            value={filters.cityRegion}
            onChange={(e) => {
              const nextCity = e.target.value as 'all' | CityRegion;
              setFilters((prev) => ({
                ...prev,
                cityRegion: nextCity,
                zone: nextCity === 'Lima' ? prev.zone : 'all',
              }));
            }}
            className="w-full min-w-0 px-3 py-2.5 rounded-xl bg-white border border-[#E7DFD1] text-xs sm:text-sm font-medium text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
          >
            <option value="all">Ciudad: Todo Perú</option>
            {CITY_REGIONS.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>

        {/* Optional Secondary Lima Zone Filter */}
        {filters.cityRegion === 'Lima' && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-0.5">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#57534E] shrink-0">
              <MapPin className="w-3.5 h-3.5 text-[#C2590A]" />
              Zona de Lima:
            </span>
            {(['all', ...LIMA_ZONES] as const).map((zoneOpt) => {
              const active = filters.zone === zoneOpt;
              return (
                <button
                  key={zoneOpt}
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      zone: zoneOpt as 'all' | LimaZone,
                    }))
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors shrink-0 ${
                    active
                      ? 'bg-[#1C1917] text-white border-[#1C1917]'
                      : 'bg-white text-[#57534E] border-[#E7DFD1] hover:border-[#C2590A]/60'
                  }`}
                >
                  {zoneOpt === 'all' ? 'Todas' : zoneOpt}
                </button>
              );
            })}
          </div>
        )}

        {/* Results meta bar + compact sort selector */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 text-xs sm:text-sm text-[#57534E]">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <SlidersHorizontal className="w-4 h-4 text-[#C2590A] shrink-0" />
              <span>
                Mostrando <strong className="text-[#1C1917]">{filteredInternships.length}</strong>{' '}
                {showClosed
                  ? filteredInternships.length === 1
                    ? 'convocatoria cerrada'
                    : 'convocatorias cerradas'
                  : filteredInternships.length === 1
                    ? 'convocatoria'
                    : 'convocatorias'}
              </span>
            </div>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2590A] hover:text-[#A54907]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Limpiar ({activeFilterCount})
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#78716C] shrink-0" />
            <label htmlFor="sort-internships" className="sr-only">
              Ordenar convocatorias
            </label>
            <select
              id="sort-internships"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="px-2.5 py-1.5 rounded-xl bg-white border border-[#E7DFD1] text-xs font-semibold text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
            >
              <option value="closing">Ordenar: Cierran pronto</option>
              <option value="recent">Ordenar: Más recientes</option>
              <option value="stipend">Ordenar: Con subvención</option>
            </select>
          </div>
        </div>
      </section>

      {/* Cards Grid */}
      <section aria-label="Listado de convocatorias" className="mt-5">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-64 rounded-2xl bg-white/70 border border-[#E7DFD1] animate-pulse"
              />
            ))}
          </div>
        ) : filteredInternships.length === 0 ? (
          <div className="surface-card rounded-3xl p-8 sm:p-12 text-center max-w-xl mx-auto my-8">
            <Mascot size="lg" loading="lazy" className="mx-auto mb-4" />
            <h2 className="font-display font-bold text-xl text-[#1C1917]">
              No encontramos convocatorias con esos filtros
            </h2>
            <p className="text-sm text-[#57534E] mt-2">
              Prueba limpiando algún filtro o activa nuestras alertas para enterarte apenas salga una práctica en tu carrera.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowClosed(false);
                  resetFilters();
                }}
                className="px-4 py-2.5 rounded-xl bg-[#1C1917] text-white text-sm font-semibold hover:bg-[#292524] transition-colors"
              >
                Ver convocatorias activas
              </button>
              <Link
                to="/alertas"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FEF3C7] text-[#92400E] text-sm font-semibold hover:bg-[#FDE68A] transition-colors"
              >
                <Bell className="w-4 h-4" />
                Activar alertas
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
            {filteredInternships.map((internship) => (
              <InternshipCard key={internship.id} internship={internship} />
            ))}
          </div>
        )}
      </section>

      {/* Funnel Banner */}
      <section className="mt-12 rounded-3xl bg-[#1C1917] text-[#FFFDF8] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#FBBF24]">
            Alertas personalizadas ChambaPre
          </p>
          <h2 className="font-display font-bold text-xl sm:text-2xl mt-1">
            ¿Quieres que te avisemos cuando salga tu práctica ideal?
          </h2>
          <p className="text-sm text-[#D6D3D1] mt-1.5 max-w-xl">
            Déjanos tu carrera y ciclo. Te avisamos por correo o WhatsApp antes de que cierren las convocatorias más pedidas en Perú.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/alertas"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C2590A] hover:bg-[#A54907] text-white font-semibold text-sm transition-colors"
          >
            <Bell className="w-4 h-4" />
            Activar alertas gratis
          </Link>
          <a
            href={COMMUNITY_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white font-semibold text-sm transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            Canal WhatsApp / Telegram
          </a>
        </div>
      </section>
    </main>
  );
}
