import {useState, useEffect, useMemo, useCallback} from 'react';
import {APIProvider} from '@vis.gl/react-google-maps';
import {
  Compass,
  Clock,
  CheckCircle2,
  CircleDot,
  SlidersHorizontal,
  Search,
  RotateCcw,
  ArrowUpDown,
  Sun,
  Moon,
  Monitor,
} from 'lucide-react';
import type {
  FilterState,
  HeritagePlace,
  OpeningStatus,
  SortOption,
} from './types/heritage';
import {
  ALL_HERITAGE_PLACES,
  STOCKHOLM_STADSDELAR_ORDER,
} from './data/kulturarvCatalog';
import {evaluateSwedishTextOpeningHours} from './utils/openingHours';
import {useVisitedPlaces} from './hooks/useVisitedPlaces';
import {useGoogleLiveHours, type CachedLiveInfo} from './hooks/useGoogleLiveHours';
import {
  useThemePreference,
  type ThemePreference,
} from './hooks/useThemePreference';
import {PlaceCard} from './components/PlaceCard';
import {PlaceDetailSheet} from './components/PlaceDetailSheet';
import {
  FilterControls,
  MobileFilterSheet,
  type FilterOptionCount,
} from './components/FilterSheet';

const INITIAL_FILTERS: FilterState = {
  searchQuery: '',
  category: 'Alla',
  district: 'Alla',
  visitedFilter: 'all',
  onlyOpenNow: false,
  sortBy: 'city-asc',
};

const THEME_OPTIONS: {
  value: ThemePreference;
  label: string;
  Icon: typeof Sun;
}[] = [
  {value: 'light', label: 'Ljust', Icon: Sun},
  {value: 'dark', label: 'Mörkt', Icon: Moon},
  {value: 'system', label: 'System', Icon: Monitor},
];

interface WorkspaceProps {
  liveInfoById: Record<string, CachedLiveInfo>;
  loadingLiveId: string | null;
  liveError: string | null;
  canFetchLive: boolean;
  onFetchLiveHours: (placeId: string, name: string, city: string) => void;
}

function KulturarvWorkspace({
  liveInfoById,
  loadingLiveId,
  liveError,
  canFetchLive,
  onFetchLiveHours,
}: WorkspaceProps) {
  const places = ALL_HERITAGE_PLACES;
  const {theme, setTheme} = useThemePreference();
  const {
    visitedCount,
    isVisited,
    getVisitedRecord,
    toggleVisited,
    updateNote,
  } = useVisitedPlaces();

  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [timeTick, setTimeTick] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTimeTick((t) => t + 1);
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
  }, []);

  const openingStatusById = useMemo(() => {
    void timeTick;
    const map: Record<string, OpeningStatus> = {};
    for (const p of places) {
      map[p.id] =
        liveInfoById[p.id]?.openingStatus ??
        evaluateSwedishTextOpeningHours(p.openingHoursText);
    }
    return map;
  }, [places, liveInfoById, timeTick]);

  // Samla alla 21 kategorier från Svenskt Kulturarv med antal besöksmål
  const categoryOptions: FilterOptionCount[] = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of places) {
      for (const cat of p.categories) {
        counts[cat] = (counts[cat] ?? 0) + 1;
      }
    }
    return Object.entries(counts)
      .map(([name, count]) => ({name, count}))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'sv'));
  }, [places]);

  // Samla Stockholms stadsdelar först och sedan Sveriges landskap
  const districtOptions: FilterOptionCount[] = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of places) {
      counts[p.district] = (counts[p.district] ?? 0) + 1;
    }
    return Object.entries(counts)
      .map(([name, count]) => ({name, count}))
      .sort((a, b) => {
        const idxA = STOCKHOLM_STADSDELAR_ORDER.indexOf(a.name);
        const idxB = STOCKHOLM_STADSDELAR_ORDER.indexOf(b.name);
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
        return b.count - a.count || a.name.localeCompare(b.name, 'sv');
      });
  }, [places]);

  const quickMobileCategories = useMemo(
    () => ['Alla', ...categoryOptions.slice(0, 5).map((c) => c.name)],
    [categoryOptions]
  );

  const filteredAndSortedPlaces = useMemo(() => {
    const q = filters.searchQuery.trim().toLowerCase();
    const filtered = places.filter((place) => {
      if (
        filters.category !== 'Alla' &&
        !place.categories.includes(filters.category)
      ) {
        return false;
      }
      if (filters.district !== 'Alla' && place.district !== filters.district) {
        return false;
      }
      const visited = isVisited(place.id);
      if (filters.visitedFilter === 'visited' && !visited) return false;
      if (filters.visitedFilter === 'unvisited' && visited) return false;

      if (filters.onlyOpenNow) {
        if (openingStatusById[place.id]?.isOpen !== true) return false;
      }
      if (q) {
        const haystack =
          `${place.name} ${place.summary} ${place.district} ${place.province} ${place.city} ${place.categories.join(' ')} ${place.address}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (filters.sortBy === 'city-asc') {
        const c = a.city.localeCompare(b.city, 'sv');
        return c !== 0 ? c : a.name.localeCompare(b.name, 'sv');
      }
      if (filters.sortBy === 'city-desc') {
        const c = b.city.localeCompare(a.city, 'sv');
        return c !== 0 ? c : a.name.localeCompare(b.name, 'sv');
      }
      if (filters.sortBy === 'open-first') {
        const openA = openingStatusById[a.id]?.isOpen === true ? 0 : 1;
        const openB = openingStatusById[b.id]?.isOpen === true ? 0 : 1;
        if (openA !== openB) return openA - openB;
        const c = a.city.localeCompare(b.city, 'sv');
        return c !== 0 ? c : a.name.localeCompare(b.name, 'sv');
      }
      return a.name.localeCompare(b.name, 'sv');
    });
  }, [places, filters, isVisited, openingStatusById]);

  const isCityGrouped =
    filters.sortBy === 'city-asc' || filters.sortBy === 'city-desc';

  const cityGroups = useMemo(() => {
    if (!isCityGrouped) return [];
    const groups: {city: string; items: HeritagePlace[]}[] = [];
    const byCity: Record<string, HeritagePlace[]> = {};
    for (const place of filteredAndSortedPlaces) {
      const key = place.city || 'Sverige';
      if (!byCity[key]) {
        byCity[key] = [];
        groups.push({city: key, items: byCity[key]});
      }
      byCity[key].push(place);
    }
    return groups;
  }, [filteredAndSortedPlaces, isCityGrouped]);

  const uniqueCitiesCount = useMemo(() => {
    const set = new Set(filteredAndSortedPlaces.map((p) => p.city));
    return set.size;
  }, [filteredAndSortedPlaces]);

  const selectedPlace = useMemo(
    () => places.find((p) => p.id === selectedPlaceId) ?? null,
    [places, selectedPlaceId]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.category !== 'Alla') count++;
    if (filters.district !== 'Alla') count++;
    if (filters.visitedFilter !== 'all') count++;
    if (filters.onlyOpenNow) count++;
    return count;
  }, [filters]);

  const visitedPercent =
    places.length > 0 ? Math.round((visitedCount / places.length) * 100) : 0;

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F8F6F1] dark:bg-[#12110F] text-[#1C1917] dark:text-[#F4EFE6]">
      {/* Kompakt toppnavigering med de 4 flikarna */}
      <header className="sticky top-0 h-13 lg:h-15 px-4 lg:px-8 bg-white/95 dark:bg-[#1A1815]/95 backdrop-blur-md border-b border-[#E2DDD4] dark:border-[#2E2A25] flex items-center justify-between gap-8 z-30">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({top: 0, behavior: 'smooth'});
          }}
          className="font-serif text-lg lg:text-xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F4EFE6] whitespace-nowrap shrink-0"
        >
          Kulturarvskartan
        </a>

        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#57534E] dark:text-[#B8B0A4]">
          <button
            type="button"
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                visitedFilter: 'all',
                onlyOpenNow: false,
              }))
            }
            className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              filters.visitedFilter === 'all' && !filters.onlyOpenNow
                ? 'border-[#1E3A8A] dark:border-[#93C5FD] text-[#1C1917] dark:text-[#F4EFE6]'
                : 'border-transparent hover:text-[#1C1917] dark:hover:text-[#F4EFE6]'
            }`}
          >
            Alla besöksmål
          </button>
          <button
            type="button"
            onClick={() =>
              setFilters((prev) => ({...prev, visitedFilter: 'unvisited'}))
            }
            className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              filters.visitedFilter === 'unvisited'
                ? 'border-[#1E3A8A] dark:border-[#93C5FD] text-[#1C1917] dark:text-[#F4EFE6]'
                : 'border-transparent hover:text-[#1C1917] dark:hover:text-[#F4EFE6]'
            }`}
          >
            Kvar att besöka
          </button>
          <button
            type="button"
            onClick={() =>
              setFilters((prev) => ({...prev, visitedFilter: 'visited'}))
            }
            className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              filters.visitedFilter === 'visited'
                ? 'border-[#15803D] dark:border-[#4ADE80] text-[#15803D] dark:text-[#4ADE80]'
                : 'border-transparent hover:text-[#1C1917] dark:hover:text-[#F4EFE6]'
            }`}
          >
            Besökta platser
          </button>
          <button
            type="button"
            onClick={() =>
              setFilters((prev) => ({...prev, onlyOpenNow: !prev.onlyOpenNow}))
            }
            className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              filters.onlyOpenNow
                ? 'border-[#15803D] dark:border-[#4ADE80] text-[#15803D] dark:text-[#4ADE80]'
                : 'border-transparent hover:text-[#1C1917] dark:hover:text-[#F4EFE6]'
            }`}
          >
            Öppet nu
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-2 text-xs text-[#57534E] dark:text-[#B8B0A4] tabular-nums whitespace-nowrap">
            <span>
              <strong className="text-[#1C1917] dark:text-[#F4EFE6] font-semibold">
                {visitedCount}
              </strong>{' '}
              av {places.length} besökta
            </span>
          </div>
          <button
            type="button"
            onClick={() => setFilterSheetOpen(true)}
            className="lg:hidden min-h-[38px] px-3 rounded-lg bg-[#1E3A8A] dark:bg-[#2563EB] text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 tabular-nums"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
          </button>
        </div>
      </header>

      {/* Huvudlayout: Sidofält med filter (Desktop) + Fullständig besökslista */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 lg:px-8 py-5 lg:py-7 pb-24 lg:pb-10 flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
        {/* Vänster filterpanel på Desktop */}
        <aside className="hidden lg:block w-[330px] xl:w-[360px] shrink-0 sticky top-22 bg-white dark:bg-[#1B1917] border border-[#E2DDD4] dark:border-[#2E2A25] rounded-2xl p-5 space-y-5 max-h-[calc(100vh-110px)] overflow-y-auto">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#1C1917] dark:text-[#F4EFE6]">
                Din avbockning
              </span>
              <span className="text-[#57534E] dark:text-[#A39B8E] tabular-nums">
                {visitedCount} / {places.length} ({visitedPercent} %)
              </span>
            </div>
            <div className="h-1.5 w-full bg-[#EFECE6] dark:bg-[#2A2622] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#15803D] dark:bg-[#22C55E] transition-all duration-300"
                style={{width: `${visitedPercent}%`}}
              />
            </div>
          </div>

          <FilterControls
            filters={filters}
            categoryOptions={categoryOptions}
            districtOptions={districtOptions}
            onChange={setFilters}
            onReset={handleResetFilters}
            totalMatching={filteredAndSortedPlaces.length}
          />
        </aside>

        {/* Höger huvudkolumn: Sök, temaväljare, stadssortering och lista */}
        <section className="flex-1 min-w-0 w-full space-y-5">
          {/* Intro + temaväljare + sökfält + sortering */}
          <div className="bg-white dark:bg-[#1B1917] border border-[#E2DDD4] dark:border-[#2E2A25] rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
              <div>
                <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] dark:text-[#F4EFE6] leading-tight">
                  Kulturarvskortets besöksmål
                </h1>
                <p className="mt-1 text-sm text-[#57534E] dark:text-[#B8B0A4] tabular-nums">
                  Visar {filteredAndSortedPlaces.length} av {places.length} besöksmål i{' '}
                  {uniqueCitiesCount} {uniqueCitiesCount === 1 ? 'stad' : 'städer'} i hela
                  Sverige.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5 shrink-0">
                <div className="sm:hidden text-xs text-[#57534E] dark:text-[#B8B0A4] tabular-nums">
                  Avbockat:{' '}
                  <strong className="text-[#1C1917] dark:text-[#F4EFE6]">
                    {visitedCount}
                  </strong>{' '}
                  av {places.length}
                </div>

                {/* Väljare för ljust, mörkt eller systemets tema */}
                <div
                  role="group"
                  aria-label="Färgtema"
                  className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EFECE6] dark:bg-[#25221E]"
                >
                  {THEME_OPTIONS.map(({value, label, Icon}) => {
                    const active = theme === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setTheme(value)}
                        className={`min-h-[38px] sm:min-h-[36px] px-2.5 sm:px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-white dark:bg-[#1B1917] text-[#1C1917] dark:text-[#F4EFE6] shadow-sm'
                            : 'text-[#57534E] dark:text-[#A39B8E] hover:text-[#1C1917] dark:hover:text-[#F4EFE6]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#78716C] dark:text-[#968E82] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={filters.searchQuery}
                  onChange={(e) =>
                    setFilters((prev) => ({...prev, searchQuery: e.target.value}))
                  }
                  placeholder="Sök stad, stadsdel, landskap, slott eller museum..."
                  className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-[#DDD6C9] dark:border-[#36312B] bg-[#FAF8F4] dark:bg-[#141210] text-sm text-[#1C1917] dark:text-[#F4EFE6] placeholder:text-[#8C857B] dark:placeholder:text-[#8C8378] focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#60A5FA]"
                />
              </div>

              {/* Snabbväljare för sortering (inkl. Stad A–Ö) */}
              <div className="flex items-center gap-2 shrink-0">
                <ArrowUpDown className="w-4 h-4 text-[#645E56] dark:text-[#A39B8E] shrink-0" />
                <label htmlFor="sort-select" className="sr-only">
                  Sortera lista
                </label>
                <select
                  id="sort-select"
                  value={filters.sortBy}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      sortBy: e.target.value as SortOption,
                    }))
                  }
                  className="min-h-[44px] px-3 rounded-xl border border-[#DDD6C9] dark:border-[#36312B] bg-[#FAF8F4] dark:bg-[#141210] text-sm font-medium text-[#1C1917] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#60A5FA]"
                >
                  <option value="city-asc">Sortera: Stad (A–Ö)</option>
                  <option value="city-desc">Sortera: Stad (Ö–A)</option>
                  <option value="name-asc">Sortera: Namn (A–Ö)</option>
                  <option value="open-first">Sortera: Öppet nu först</option>
                </select>
              </div>
            </div>

            {/* Snabb-rad för populära kategorier på mobil */}
            <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
              {quickMobileCategories.map((cat) => {
                const active = filters.category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilters((prev) => ({...prev, category: cat}))}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-[#1E3A8A] dark:bg-[#2563EB] border-[#1E3A8A] dark:border-[#2563EB] text-white'
                        : 'bg-[#FAF8F4] dark:bg-[#23201C] border-[#DDD6C9] dark:border-[#36312B] text-[#44403C] dark:text-[#D6CFC5]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {activeFilterCount > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#F3EFE7] dark:border-[#292520] text-xs text-[#57534E] dark:text-[#A39B8E]">
                <span>
                  Aktiva filter:
                  {filters.category !== 'Alla' ? ` ${filters.category}` : ''}
                  {filters.district !== 'Alla' ? ` · ${filters.district}` : ''}
                  {filters.visitedFilter === 'unvisited' ? ' · Kvar att besöka' : ''}
                  {filters.visitedFilter === 'visited' ? ' · Besökta' : ''}
                  {filters.onlyOpenNow ? ' · Öppet nu' : ''}
                </span>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-[#1E3A8A] dark:text-[#93C5FD] font-medium inline-flex items-center gap-1 hover:underline"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Rensa filter</span>
                </button>
              </div>
            )}
          </div>

          {/* Lista med besöksmål */}
          {filteredAndSortedPlaces.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#1B1917] border border-[#E5E0D6] dark:border-[#2E2A25] p-8 text-center space-y-3">
              <p className="font-serif text-lg font-semibold text-[#1C1917] dark:text-[#F4EFE6]">
                Inga besöksmål matchade ditt urval
              </p>
              <p className="text-sm text-[#645E56] dark:text-[#A39B8E]">
                Prova att ändra kategori, stadsdel/landskap eller rensa sökningen.
              </p>
              {(activeFilterCount > 0 || filters.searchQuery.trim() !== '') && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="min-h-[44px] px-4 rounded-xl border border-[#DDD6C9] dark:border-[#36312B] bg-[#FAF8F4] dark:bg-[#23201C] text-xs font-medium text-[#1C1917] dark:text-[#F4EFE6]"
                  >
                    Visa alla {places.length} besöksmål
                  </button>
                </div>
              )}
            </div>
          ) : isCityGrouped ? (
            <div className="space-y-7">
              {cityGroups.map((group) => (
                <div key={group.city} className="space-y-3">
                  <div className="flex items-baseline justify-between border-b border-[#E2DDD4] dark:border-[#2E2A25] pb-1.5 px-1">
                    <h2 className="font-serif text-xl font-semibold text-[#1C1917] dark:text-[#F4EFE6]">
                      {group.city}
                    </h2>
                    <span className="text-xs text-[#645E56] dark:text-[#A39B8E] tabular-nums">
                      {group.items.length} besöksmål
                    </span>
                  </div>
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                    {group.items.map((place) => (
                      <PlaceCard
                        key={place.id}
                        place={place}
                        openingStatus={openingStatusById[place.id]}
                        isSelected={selectedPlaceId === place.id}
                        isVisited={isVisited(place.id)}
                        onSelect={setSelectedPlaceId}
                        onToggleVisited={toggleVisited}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              {filteredAndSortedPlaces.map((place) => (
                <PlaceCard
                  key={place.id}
                  place={place}
                  openingStatus={openingStatusById[place.id]}
                  isSelected={selectedPlaceId === place.id}
                  isVisited={isVisited(place.id)}
                  onSelect={setSelectedPlaceId}
                  onToggleVisited={toggleVisited}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Mobil bottennavigering med de 4 flikarna i tumzonen */}
      <nav
        aria-label="Huvudnavigering"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-[#1A1815]/95 backdrop-blur-md border-t border-[#E2DDD4] dark:border-[#2E2A25] pb-safe"
      >
        <div className="grid grid-cols-4 h-14 items-center">
          <button
            type="button"
            aria-label="Alla besöksmål"
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                visitedFilter: 'all',
                onlyOpenNow: false,
              }))
            }
            className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              filters.visitedFilter === 'all' && !filters.onlyOpenNow
                ? 'text-[#1E3A8A] dark:text-[#93C5FD]'
                : 'text-[#645E56] dark:text-[#A39B8E]'
            }`}
          >
            <Compass className="w-5 h-5" />
            <span className="truncate max-w-full px-1">Alla</span>
          </button>

          <button
            type="button"
            aria-label="Kvar att besöka"
            onClick={() =>
              setFilters((prev) => ({...prev, visitedFilter: 'unvisited'}))
            }
            className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              filters.visitedFilter === 'unvisited'
                ? 'text-[#1E3A8A] dark:text-[#93C5FD]'
                : 'text-[#645E56] dark:text-[#A39B8E]'
            }`}
          >
            <CircleDot className="w-5 h-5" />
            <span className="truncate max-w-full px-1">Kvar</span>
          </button>

          <button
            type="button"
            aria-label="Besökta platser"
            onClick={() =>
              setFilters((prev) => ({...prev, visitedFilter: 'visited'}))
            }
            className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              filters.visitedFilter === 'visited'
                ? 'text-[#15803D] dark:text-[#4ADE80]'
                : 'text-[#645E56] dark:text-[#A39B8E]'
            }`}
          >
            <CheckCircle2 className="w-5 h-5" />
            <span className="tabular-nums truncate max-w-full px-1">
              Besökta ({visitedCount})
            </span>
          </button>

          <button
            type="button"
            aria-label="Öppet nu"
            onClick={() =>
              setFilters((prev) => ({...prev, onlyOpenNow: !prev.onlyOpenNow}))
            }
            className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              filters.onlyOpenNow
                ? 'text-[#15803D] dark:text-[#4ADE80]'
                : 'text-[#645E56] dark:text-[#A39B8E]'
            }`}
          >
            <Clock className="w-5 h-5" />
            <span className="truncate max-w-full px-1">Öppet nu</span>
          </button>
        </div>
      </nav>

      {/* Detaljvy för vald plats */}
      <PlaceDetailSheet
        place={selectedPlace}
        visitedRecord={selectedPlace ? getVisitedRecord(selectedPlace.id) : null}
        liveInfo={selectedPlace ? liveInfoById[selectedPlace.id] : undefined}
        isLoadingLive={
          Boolean(selectedPlace) && loadingLiveId === selectedPlace?.id
        }
        liveError={liveError}
        canFetchLive={canFetchLive}
        onFetchLiveHours={onFetchLiveHours}
        onClose={() => setSelectedPlaceId(null)}
        onToggleVisited={toggleVisited}
        onUpdateNote={updateNote}
      />

      {/* Mobil filter- & sorteringspanel */}
      <MobileFilterSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        filters={filters}
        categoryOptions={categoryOptions}
        districtOptions={districtOptions}
        onChange={setFilters}
        onReset={handleResetFilters}
        totalMatching={filteredAndSortedPlaces.length}
      />
    </div>
  );
}

function WorkspaceWithGoogleLiveHours() {
  const {liveInfoById, loadingId, errorMsg, canFetch, fetchLiveHours} =
    useGoogleLiveHours();
  return (
    <KulturarvWorkspace
      liveInfoById={liveInfoById}
      loadingLiveId={loadingId}
      liveError={errorMsg}
      canFetchLive={canFetch}
      onFetchLiveHours={fetchLiveHours}
    />
  );
}

export default function App() {
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '';

  useEffect(() => {
    const handleQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    };
  }, []);

  return (
    <div className="min-h-[100dvh] flex flex-col">
      {quotaExceeded && (
        <div className="bg-amber-50 dark:bg-amber-950/90 border-b border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-100 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 dark:text-amber-200 hover:text-amber-800 dark:hover:text-white"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {apiKey ? (
        <APIProvider
          apiKey={apiKey}
          libraries={['places']}
          language="sv"
          region="SE"
        >
          <WorkspaceWithGoogleLiveHours />
        </APIProvider>
      ) : (
        <KulturarvWorkspace
          liveInfoById={{}}
          loadingLiveId={null}
          liveError={null}
          canFetchLive={false}
          onFetchLiveHours={() => {}}
        />
      )}
    </div>
  );
}
