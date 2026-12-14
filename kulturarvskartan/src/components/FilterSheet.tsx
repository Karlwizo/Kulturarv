import {useState} from 'react';
import {X, RotateCcw} from 'lucide-react';
import type {FilterState, SortOption, VisitedFilter} from '../types/heritage';

export interface FilterOptionCount {
  name: string;
  count: number;
}

interface FilterControlsProps {
  filters: FilterState;
  categoryOptions: FilterOptionCount[];
  districtOptions: FilterOptionCount[];
  onChange: (updater: (prev: FilterState) => FilterState) => void;
  onReset: () => void;
  totalMatching: number;
}

const SORT_OPTIONS: {value: SortOption; label: string}[] = [
  {value: 'city-asc', label: 'Stad (A–Ö)'},
  {value: 'city-desc', label: 'Stad (Ö–A)'},
  {value: 'name-asc', label: 'Namn (A–Ö)'},
  {value: 'open-first', label: 'Öppet nu först'},
];

export function FilterControls({
  filters,
  categoryOptions,
  districtOptions,
  onChange,
  onReset,
  totalMatching,
}: FilterControlsProps) {
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [showAllDistricts, setShowAllDistricts] = useState(false);

  const visitedOptions: {value: VisitedFilter; label: string}[] = [
    {value: 'all', label: 'Alla'},
    {value: 'unvisited', label: 'Kvar'},
    {value: 'visited', label: 'Besökta'},
  ];

  const hasActiveFilters =
    filters.category !== 'Alla' ||
    filters.district !== 'Alla' ||
    filters.visitedFilter !== 'all' ||
    filters.onlyOpenNow ||
    filters.sortBy !== 'city-asc';

  const visibleCategories = showAllCategories
    ? categoryOptions
    : categoryOptions.slice(0, 10);

  const visibleDistricts = showAllDistricts
    ? districtOptions
    : districtOptions.slice(0, 12);

  return (
    <div className="space-y-4">
      {/* Sortering */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-[#57534E] dark:text-[#B8B0A4]">
            Sortera efter
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] dark:text-[#93C5FD] hover:underline min-h-[32px] px-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Återställ</span>
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {SORT_OPTIONS.map((opt) => {
            const active = filters.sortBy === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange((prev) => ({...prev, sortBy: opt.value}))}
                className={`min-h-[40px] px-3 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap truncate ${
                  active
                    ? 'bg-[#1E3A8A] dark:bg-[#2563EB] border-[#1E3A8A] dark:border-[#2563EB] text-white'
                    : 'bg-white dark:bg-[#23201C] border-[#DDD6C9] dark:border-[#36312B] text-[#44403C] dark:text-[#D6CFC5] hover:border-[#1E3A8A] dark:hover:border-[#60A5FA]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Besöksstatus */}
      <div>
        <span className="block text-xs font-semibold text-[#57534E] dark:text-[#B8B0A4] mb-2">
          Besöksstatus
        </span>
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#EFECE6] dark:bg-[#25221E] rounded-xl">
          {visitedOptions.map((opt) => {
            const active = filters.visitedFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() =>
                  onChange((prev) => ({...prev, visitedFilter: opt.value}))
                }
                className={`min-h-[40px] px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap truncate ${
                  active
                    ? 'bg-white dark:bg-[#1B1917] text-[#1C1917] dark:text-[#F4EFE6] shadow-sm'
                    : 'text-[#57534E] dark:text-[#A39B8E] hover:text-[#1C1917] dark:hover:text-[#F4EFE6]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Kategori */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-[#57534E] dark:text-[#B8B0A4]">
            Kategori
          </span>
          {categoryOptions.length > 10 && (
            <button
              type="button"
              onClick={() => setShowAllCategories((v) => !v)}
              className="text-xs font-medium text-[#1E3A8A] dark:text-[#93C5FD] hover:underline"
            >
              {showAllCategories
                ? 'Visa färre'
                : `Visa alla (${categoryOptions.length})`}
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onChange((prev) => ({...prev, category: 'Alla'}))}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              filters.category === 'Alla'
                ? 'bg-[#1E3A8A] dark:bg-[#2563EB] border-[#1E3A8A] dark:border-[#2563EB] text-white'
                : 'bg-white dark:bg-[#23201C] border-[#DDD6C9] dark:border-[#36312B] text-[#44403C] dark:text-[#D6CFC5] hover:border-[#1E3A8A] dark:hover:border-[#60A5FA]'
            }`}
          >
            Alla
          </button>
          {visibleCategories.map(({name, count}) => {
            const active = filters.category === name;
            return (
              <button
                key={name}
                type="button"
                onClick={() => onChange((prev) => ({...prev, category: name}))}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  active
                    ? 'bg-[#1E3A8A] dark:bg-[#2563EB] border-[#1E3A8A] dark:border-[#2563EB] text-white'
                    : 'bg-white dark:bg-[#23201C] border-[#DDD6C9] dark:border-[#36312B] text-[#44403C] dark:text-[#D6CFC5] hover:border-[#1E3A8A] dark:hover:border-[#60A5FA]'
                }`}
              >
                {name} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Stadsdel & Landskap */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-[#57534E] dark:text-[#B8B0A4]">
            Stadsdel & landskap
          </span>
          {districtOptions.length > 12 && (
            <button
              type="button"
              onClick={() => setShowAllDistricts((v) => !v)}
              className="text-xs font-medium text-[#1E3A8A] dark:text-[#93C5FD] hover:underline"
            >
              {showAllDistricts
                ? 'Visa färre'
                : `Visa alla (${districtOptions.length})`}
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onChange((prev) => ({...prev, district: 'Alla'}))}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              filters.district === 'Alla'
                ? 'bg-[#1E3A8A] dark:bg-[#2563EB] border-[#1E3A8A] dark:border-[#2563EB] text-white'
                : 'bg-white dark:bg-[#23201C] border-[#DDD6C9] dark:border-[#36312B] text-[#44403C] dark:text-[#D6CFC5] hover:border-[#1E3A8A] dark:hover:border-[#60A5FA]'
            }`}
          >
            Hela Sverige
          </button>
          {visibleDistricts.map(({name, count}) => {
            const active = filters.district === name;
            return (
              <button
                key={name}
                type="button"
                onClick={() => onChange((prev) => ({...prev, district: name}))}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  active
                    ? 'bg-[#1E3A8A] dark:bg-[#2563EB] border-[#1E3A8A] dark:border-[#2563EB] text-white'
                    : 'bg-white dark:bg-[#23201C] border-[#DDD6C9] dark:border-[#36312B] text-[#44403C] dark:text-[#D6CFC5] hover:border-[#1E3A8A] dark:hover:border-[#60A5FA]'
                }`}
              >
                {name} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Öppet nu-växel */}
      <div className="pt-1">
        <button
          type="button"
          role="switch"
          aria-checked={filters.onlyOpenNow}
          onClick={() =>
            onChange((prev) => ({...prev, onlyOpenNow: !prev.onlyOpenNow}))
          }
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E5E0D6] dark:border-[#332E28] bg-white dark:bg-[#23201C] flex items-center justify-between gap-3 text-left"
        >
          <span className="text-xs font-medium text-[#1C1917] dark:text-[#F4EFE6]">
            Visa endast öppna besöksmål just nu
          </span>
          <span
            className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
              filters.onlyOpenNow
                ? 'bg-[#15803D] dark:bg-[#16A34A]'
                : 'bg-[#D6D0C4] dark:bg-[#443E37]'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                filters.onlyOpenNow ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </span>
        </button>
      </div>

      <p className="text-xs text-[#78716C] dark:text-[#968E82] tabular-nums">
        Visar {totalMatching} besöksmål
      </p>
    </div>
  );
}

interface MobileFilterSheetProps extends FilterControlsProps {
  open: boolean;
  onClose: () => void;
}

export function MobileFilterSheet({
  open,
  onClose,
  ...controlsProps
}: MobileFilterSheetProps) {
  if (!open) return null;

  return (
    <div className="lg:hidden">
      <div
        className="fixed inset-0 z-40 bg-black/40 dark:bg-black/65 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <section
        role="dialog"
        aria-label="Filtrera och sortera besöksmål"
        className="fixed inset-x-0 bottom-0 z-50 bg-[#F8F6F1] dark:bg-[#161412] border-t border-[#E2DDD4] dark:border-[#2E2A25] rounded-t-3xl shadow-xl flex flex-col max-h-[84dvh]"
      >
        <div className="pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-[#D6D0C4] dark:bg-[#443E37]" />
        </div>
        <div className="px-5 py-2.5 border-b border-[#E5E0D6] dark:border-[#2E2A25] flex items-center justify-between">
          <h2 className="font-serif text-lg font-semibold text-[#1C1917] dark:text-[#F4EFE6]">
            Filter & sortering
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Stäng filter"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#57534E] dark:text-[#B8B0A4]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          <FilterControls {...controlsProps} />
        </div>

        <div className="px-5 py-3.5 pb-safe border-t border-[#E5E0D6] dark:border-[#2E2A25] bg-white dark:bg-[#1B1917]">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[48px] rounded-xl bg-[#1E3A8A] dark:bg-[#2563EB] text-white font-semibold text-sm flex items-center justify-center active:scale-[0.98] transition-transform tabular-nums"
          >
            Visa {controlsProps.totalMatching} besöksmål
          </button>
        </div>
      </section>
    </div>
  );
}
