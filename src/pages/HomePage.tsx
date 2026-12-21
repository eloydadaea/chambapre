import { useEffect, useMemo, useState } from 'react';
import { Bell, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { InternshipCard } from '../components/InternshipCard';
import { Mascot } from '../components/Mascot';
import { getInternships } from '../services/internshipService';
import {
  CAREER_AREAS,
  CITY_REGIONS,
  type CareerArea,
  type CityRegion,
  type Internship,
  type InternshipFilters,
  type ModalityType,
  type SectorType,
} from '../types/internship';

const INITIAL_FILTERS: InternshipFilters = {
  query: '',
  type: 'all',
  sector: 'all',
  modality: 'all',
  area: 'all',
  cityRegion: 'all',
};

export function HomePage() {
  const [internships, setInternships] = useState<Internship[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<InternshipFilters>(INITIAL_FILTERS);

  useEffect(() => {
    document.title = 'ChambaPre | Prácticas Preprofesionales y Profesionales en Perú (@chambapre.pe)';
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

  const filteredInternships = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    return internships
      .filter((item) => {
        if (filters.type !== 'all' && item.type !== filters.type) return false;
        if (filters.sector !== 'all' && item.sector !== filters.sector) return false;
        if (filters.modality !== 'all' && item.modality !== filters.modality) return false;
        if (filters.area !== 'all' && item.area !== filters.area) return false;
        if (filters.cityRegion !== 'all' && item.cityRegion !== filters.cityRegion) return false;

        if (q) {
          const haystack = [
            item.title,
            item.company,
            item.area,
            item.locationDetail,
            item.summary,
            item.requirements.join(' '),
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [internships, filters]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.query.trim()) count++;
    if (filters.type !== 'all') count++;
    if (filters.sector !== 'all') count++;
    if (filters.modality !== 'all') count++;
    if (filters.area !== 'all') count++;
    if (filters.cityRegion !== 'all') count++;
    return count;
  }, [filters]);

  const resetFilters = () => setFilters(INITIAL_FILTERS);

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10">
      {/* Compact Hero */}
      <section className="surface-card rounded-3xl p-6 sm:p-8 lg:p-10 bg-[#FFFDF8]">
        <div className="flex flex-col-reverse md:flex-row items-center justify-between gap-6 lg:gap-10">
          <div className="w-full md:max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#047857] mb-2">
              Curado diariamente por @chambapre.pe
            </p>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-[42px] text-[#1C1917] tracking-tight leading-[1.12]">
              Tu próxima práctica en Perú, sin perder horas buscando
            </h1>
            <p className="text-sm sm:text-base text-[#57534E] mt-3 max-w-xl leading-relaxed">
              Convocatorias verificadas de prácticas preprofesionales y profesionales en empresas privadas líderes y entidades del Estado. Postula directo al enlace oficial.
            </p>

            {/* Live search bar */}
            <div className="mt-5 relative">
              <Search className="w-5 h-5 text-[#78716C] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="search-internships"
                type="search"
                value={filters.query}
                onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
                placeholder="Busca por empresa, puesto o carrera (ej. BCP, SUNAT, Datos, Marketing...)"
                className="w-full pl-11 pr-10 py-3.5 rounded-2xl bg-white border border-[#D6C7B2] text-sm sm:text-base text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#C2590A] focus:ring-2 focus:ring-[#C2590A]/15 transition-all"
              />
              {filters.query && (
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, query: '' }))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#78716C] hover:text-[#1C1917] hover:bg-[#FAF6EE]"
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
              {internships.length} convocatorias activas hoy
            </span>
          </div>
        </div>
      </section>

      {/* Filters Section */}
      <section aria-label="Filtros de convocatorias" className="mt-6 space-y-3">
        {/* Type quick chips */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {[
            { value: 'all', label: 'Todas' },
            { value: 'pre', label: 'Prácticas Preprofesionales' },
            { value: 'pro', label: 'Prácticas Profesionales' },
          ].map((chip) => {
            const active = filters.type === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    type: chip.value as InternshipFilters['type'],
                  }))
                }
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors border ${
                  active
                    ? 'bg-[#C2590A] text-white border-[#C2590A] shadow-xs'
                    : 'bg-white text-[#57534E] border-[#E7DFD1] hover:border-[#C2590A]/50 hover:text-[#1C1917]'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* Dropdown filters */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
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
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E7DFD1] text-xs sm:text-sm font-medium text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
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
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E7DFD1] text-xs sm:text-sm font-medium text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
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
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E7DFD1] text-xs sm:text-sm font-medium text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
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
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                cityRegion: e.target.value as 'all' | CityRegion,
              }))
            }
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E7DFD1] text-xs sm:text-sm font-medium text-[#1C1917] focus:outline-none focus:border-[#C2590A]"
          >
            <option value="all">Ciudad: Todo Perú</option>
            {CITY_REGIONS.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>

        {/* Results meta bar */}
        <div className="flex items-center justify-between pt-1 text-xs sm:text-sm text-[#57534E]">
          <div className="flex items-center gap-1.5">
            <SlidersHorizontal className="w-4 h-4 text-[#C2590A]" />
            <span>
              Mostrando <strong className="text-[#1C1917]">{filteredInternships.length}</strong>{' '}
              {filteredInternships.length === 1 ? 'convocatoria' : 'convocatorias'}
            </span>
          </div>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2590A] hover:text-[#A54907]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Limpiar filtros ({activeFilterCount})
            </button>
          )}
        </div>
      </section>

      {/* Cards Grid */}
      <section aria-label="Listado de convocatorias" className="mt-5">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-64 rounded-2xl bg-white/70 border border-[#E7DFD1] animate-pulse"
              />
            ))}
          </div>
        ) : filteredInternships.length === 0 ? (
          <div className="surface-card rounded-3xl p-8 sm:p-12 text-center max-w-xl mx-auto my-8">
            <Mascot size="lg" className="mx-auto mb-4" />
            <h2 className="font-display font-bold text-xl text-[#1C1917]">
              No encontramos convocatorias con esos filtros
            </h2>
            <p className="text-sm text-[#57534E] mt-2">
              Prueba limpiando algún filtro o activa nuestras alertas para enterarte apenas salga una práctica en tu carrera.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2.5 rounded-xl bg-[#1C1917] text-white text-sm font-semibold hover:bg-[#292524] transition-colors"
              >
                Ver todas las convocatorias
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
        <Link
          to="/alertas"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C2590A] hover:bg-[#A54907] text-white font-semibold text-sm shrink-0 transition-colors"
        >
          <Bell className="w-4 h-4" />
          Activar alertas gratis
        </Link>
      </section>
    </main>
  );
}
