import {Check, Clock, ExternalLink, MapPin} from 'lucide-react';
import type {HeritagePlace, OpeningStatus} from '../types/heritage';

interface PlaceCardProps {
  place: HeritagePlace;
  openingStatus: OpeningStatus;
  isSelected: boolean;
  isVisited: boolean;
  onSelect: (placeId: string) => void;
  onToggleVisited: (placeId: string) => void;
}

export function PlaceCard({
  place,
  openingStatus,
  isSelected,
  isVisited,
  onSelect,
  onToggleVisited,
}: PlaceCardProps) {
  const showDistinctDistrict =
    place.district &&
    place.district.toLowerCase() !== place.city.toLowerCase();

  const hoursSnippet = place.openingHoursText?.trim();
  const showHoursSnippet =
    Boolean(hoursSnippet) &&
    !/^se\s+(hemsid|webb)/i.test(hoursSnippet) &&
    hoursSnippet.toLowerCase() !== openingStatus.label.toLowerCase();

  const primaryWebsite = place.websiteUrl || place.kulturarvUrl;
  const websiteLabel = place.websiteUrl ? 'Webbsida' : 'Svenskt Kulturarv';

  return (
    <article
      className={`rounded-2xl border transition-colors duration-150 bg-white dark:bg-[#1B1917] flex flex-col justify-between ${
        isSelected
          ? 'border-[#1E3A8A] dark:border-[#60A5FA] ring-1 ring-[#1E3A8A]/20 dark:ring-[#60A5FA]/25'
          : 'border-[#E5E0D6] dark:border-[#2E2A25] hover:border-[#C7BFB1] dark:hover:border-[#443E37]'
      }`}
    >
      <div className="flex items-stretch gap-3 p-4 pb-3">
        <button
          type="button"
          onClick={() => onSelect(place.id)}
          className="flex-1 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] dark:focus-visible:ring-[#60A5FA] rounded-xl"
        >
          {/* Unboxed metadata line per Zero-Pill Discipline */}
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#645E56] dark:text-[#A39B8E]">
            <span>{place.primaryCategory}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#1C1917] dark:text-[#F4EFE6]">
              {place.city}
            </span>
            {showDistinctDistrict && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#44403C] dark:text-[#CFC8BD]">
                  {place.district}
                </span>
              </>
            )}
          </div>

          <h3 className="mt-1 font-serif text-lg font-semibold text-[#1C1917] dark:text-[#F4EFE6] leading-snug">
            {place.name}
          </h3>

          {/* Liten sammanfattning av besöksmålet */}
          <p className="mt-1.5 text-sm text-[#44403C] dark:text-[#CEC7BC] leading-relaxed line-clamp-2">
            {place.summary}
          </p>

          {/* Öppettider */}
          <div className="mt-2.5 pt-2.5 border-t border-[#F3EFE7] dark:border-[#292520] space-y-1 text-xs">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span
                className={`inline-flex items-center gap-1.5 font-medium tabular-nums ${
                  openingStatus.isOpen === true
                    ? 'text-[#15803D] dark:text-[#4ADE80]'
                    : openingStatus.isOpen === false
                      ? 'text-[#57534E] dark:text-[#B8B0A4]'
                      : 'text-[#78716C] dark:text-[#968E82]'
                }`}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{openingStatus.label}</span>
              </span>

              {openingStatus.todayHours && (
                <span className="text-[#645E56] dark:text-[#A39B8E] tabular-nums">
                  Idag: {openingStatus.todayHours}
                </span>
              )}
            </div>

            {showHoursSnippet && (
              <p className="text-[#645E56] dark:text-[#A39B8E] line-clamp-1">
                {hoursSnippet}
              </p>
            )}
          </div>
        </button>

        {/* 44x44px+ mobilvänlig knapp för snabb avbockning */}
        <div className="flex items-start pt-0.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleVisited(place.id);
            }}
            aria-pressed={isVisited}
            aria-label={
              isVisited
                ? `Avmarkera ${place.name} som besökt`
                : `Markera ${place.name} som besökt`
            }
            className={`min-w-[44px] min-h-[44px] px-3 py-2 rounded-xl border flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] dark:focus-visible:ring-[#60A5FA] active:scale-[0.97] ${
              isVisited
                ? 'bg-[#15803D] dark:bg-[#16A34A] border-[#15803D] dark:border-[#16A34A] text-white'
                : 'bg-[#F8F6F1] dark:bg-[#25221E] border-[#DDD6C9] dark:border-[#3A342E] text-[#44403C] dark:text-[#E5DFD5] hover:border-[#1E3A8A] dark:hover:border-[#60A5FA] hover:text-[#1E3A8A] dark:hover:text-[#93C5FD]'
            }`}
          >
            <Check className={`w-4 h-4 ${isVisited ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
            <span className="whitespace-nowrap">{isVisited ? 'Besökt' : 'Bocka av'}</span>
          </button>
        </div>
      </div>

      {/* Adress + länk till besöksmålets webbsida */}
      <div className="px-4 pb-3 pt-1 border-t border-[#F3EFE7] dark:border-[#292520] flex items-center justify-between gap-3 text-xs">
        <p className="flex items-center gap-1.5 text-[#78716C] dark:text-[#968E82] min-w-0 truncate">
          <MapPin className="w-3.5 h-3.5 shrink-0 text-[#A8A29E] dark:text-[#78716C]" />
          <span className="truncate">{place.address || place.city}</span>
        </p>

        <a
          href={primaryWebsite}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          aria-label={`Öppna webbsida för ${place.name}`}
          className="min-h-[40px] px-2.5 -mr-1.5 rounded-lg inline-flex items-center gap-1.5 font-medium text-[#1E3A8A] dark:text-[#93C5FD] hover:bg-[#F5F2EB] dark:hover:bg-[#26231F] transition-colors whitespace-nowrap shrink-0"
        >
          <span>{websiteLabel}</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </a>
      </div>
    </article>
  );
}
