import {useState, useEffect} from 'react';
import {
  X,
  Check,
  Clock,
  MapPin,
  ExternalLink,
  Navigation,
  Ticket,
  ChevronDown,
  ChevronUp,
  RefreshCw,
} from 'lucide-react';
import type {HeritagePlace, OpeningStatus} from '../types/heritage';
import {evaluateSwedishTextOpeningHours} from '../utils/openingHours';
import type {VisitedRecord} from '../hooks/useVisitedPlaces';
import type {CachedLiveInfo} from '../hooks/useGoogleLiveHours';

interface PlaceDetailSheetProps {
  place: HeritagePlace | null;
  visitedRecord: VisitedRecord | null;
  liveInfo?: CachedLiveInfo;
  isLoadingLive: boolean;
  liveError: string | null;
  canFetchLive: boolean;
  onFetchLiveHours: (placeId: string, name: string, city: string) => void;
  onClose: () => void;
  onToggleVisited: (placeId: string) => void;
  onUpdateNote: (placeId: string, note: string) => void;
}

export function PlaceDetailSheet({
  place,
  visitedRecord,
  liveInfo,
  isLoadingLive,
  liveError,
  canFetchLive,
  onFetchLiveHours,
  onClose,
  onToggleVisited,
  onUpdateNote,
}: PlaceDetailSheetProps) {
  const [showAllHours, setShowAllHours] = useState(true);
  const [noteDraft, setNoteDraft] = useState('');

  useEffect(() => {
    setNoteDraft(visitedRecord?.note ?? '');
  }, [place?.id, visitedRecord?.note]);

  if (!place) return null;

  const isVisited = Boolean(visitedRecord);
  const status: OpeningStatus =
    liveInfo?.openingStatus ?? evaluateSwedishTextOpeningHours(place.openingHoursText);

  const officialWebsite = place.websiteUrl || liveInfo?.websiteURI || null;
  const directionsUrl =
    liveInfo?.googleMapsURI ??
    (place.lat !== null && place.lng !== null
      ? `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${place.name} ${place.address || place.city}`
        )}`);

  const todayName = new Intl.DateTimeFormat('sv-SE', {
    weekday: 'long',
    timeZone: 'Europe/Stockholm',
  })
    .format(new Date())
    .toLowerCase();

  const showDistinctDistrict =
    place.district &&
    place.district.toLowerCase() !== place.city.toLowerCase();

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/40 dark:bg-black/65 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Mobil: Bottom Sheet / Desktop: Höger sidopanel */}
      <section
        role="dialog"
        aria-label={place.name}
        className="fixed inset-x-0 bottom-0 z-50 lg:inset-y-0 lg:left-auto lg:right-0 lg:w-[440px] bg-white dark:bg-[#1B1917] border-t lg:border-t-0 lg:border-l border-[#E2DDD4] dark:border-[#2E2A25] rounded-t-3xl lg:rounded-none shadow-xl flex flex-col max-h-[86dvh] lg:max-h-none"
      >
        <div className="pt-3 pb-1 flex justify-center lg:hidden">
          <div className="w-10 h-1.5 rounded-full bg-[#D6D0C4] dark:bg-[#443E37]" />
        </div>

        <div className="px-5 pt-2 lg:pt-5 pb-3.5 border-b border-[#EFECE6] dark:border-[#2E2A25] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-[#645E56] dark:text-[#A39B8E]">
              <span>{place.categories.slice(0, 3).join(' · ')}</span>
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
            <h2 className="mt-1 font-serif text-xl sm:text-2xl font-semibold text-[#1C1917] dark:text-[#F4EFE6] leading-tight">
              {place.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Stäng detaljvy"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#57534E] dark:text-[#B8B0A4] hover:bg-[#F5F2EB] dark:hover:bg-[#25221E] hover:text-[#1C1917] dark:hover:text-[#F4EFE6] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Sammanfattning */}
          <p className="text-sm text-[#292524] dark:text-[#DDD6CC] leading-relaxed">
            {place.summary}
          </p>

          {/* Kulturarvskortet-förmån & entré */}
          <div className="rounded-xl bg-[#F8F6F1] dark:bg-[#23201C] border border-[#E5E0D6] dark:border-[#332E28] p-3.5 flex items-start gap-3">
            <Ticket className="w-4 h-4 text-[#92400E] dark:text-[#FBBF24] mt-0.5 shrink-0" />
            <div className="text-xs leading-relaxed space-y-1">
              <p className="font-semibold text-[#92400E] dark:text-[#FBBF24]">
                Kulturarvskortet ger
              </p>
              <p className="text-[#44403C] dark:text-[#DDD6CC]">
                {place.cardBenefit || 'Medlemsförmån via Svenskt Kulturarv.'}
              </p>
              {place.admissionText && (
                <p className="text-[#645E56] dark:text-[#A39B8E]">
                  <span className="font-medium text-[#44403C] dark:text-[#CFC8BD]">
                    Entré:{' '}
                  </span>
                  {place.admissionText}
                </p>
              )}
            </div>
          </div>

          {/* Adress */}
          {place.address && (
            <div className="flex items-start gap-2.5 text-sm text-[#44403C] dark:text-[#CFC8BD]">
              <MapPin className="w-4 h-4 text-[#78716C] dark:text-[#968E82] mt-0.5 shrink-0" />
              <span>{place.address}</span>
            </div>
          )}

          {/* Webblänkar */}
          <div className="flex flex-col gap-2 border-t border-[#EFECE6] dark:border-[#2E2A25] pt-3.5">
            {officialWebsite && (
              <a
                href={officialWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-3.5 rounded-xl border border-[#DDD6C9] dark:border-[#36312B] bg-[#FAF8F4] dark:bg-[#23201C] hover:border-[#1E3A8A] dark:hover:border-[#60A5FA] hover:text-[#1E3A8A] dark:hover:text-[#93C5FD] text-sm font-medium text-[#1C1917] dark:text-[#F4EFE6] flex items-center justify-between gap-2 transition-colors"
              >
                <span className="truncate">Besök besöksmålets webbsida</span>
                <ExternalLink className="w-4 h-4 shrink-0 text-[#1E3A8A] dark:text-[#93C5FD]" />
              </a>
            )}
            <a
              href={place.kulturarvUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-3.5 rounded-xl border border-[#EFECE6] dark:border-[#2E2A25] bg-white dark:bg-[#1B1917] hover:border-[#C7BFB1] dark:hover:border-[#443E37] text-xs font-medium text-[#57534E] dark:text-[#B8B0A4] hover:text-[#1C1917] dark:hover:text-[#F4EFE6] flex items-center justify-between gap-2 transition-colors"
            >
              <span>Visa hos Svenskt Kulturarv</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          </div>

          {/* Öppettider */}
          <div className="border-t border-[#EFECE6] dark:border-[#2E2A25] pt-3.5 space-y-2.5">
            <button
              type="button"
              onClick={() => setShowAllHours((v) => !v)}
              className="w-full min-h-[44px] flex items-center justify-between gap-2 text-left"
            >
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#1E3A8A] dark:text-[#93C5FD] shrink-0" />
                <div>
                  <p
                    className={`text-sm font-semibold tabular-nums ${
                      status.isOpen === true
                        ? 'text-[#15803D] dark:text-[#4ADE80]'
                        : status.isOpen === false
                          ? 'text-[#44403C] dark:text-[#CFC8BD]'
                          : 'text-[#78716C] dark:text-[#968E82]'
                    }`}
                  >
                    {status.label}
                  </p>
                  {status.todayHours && (
                    <p className="text-xs text-[#645E56] dark:text-[#A39B8E] tabular-nums">
                      Idag: {status.todayHours}
                    </p>
                  )}
                </div>
              </div>
              {status.weekdayDescriptions.length > 0 && (
                <span className="text-xs text-[#645E56] dark:text-[#A39B8E] inline-flex items-center gap-1 shrink-0">
                  <span>Veckans tider</span>
                  {showAllHours ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </span>
              )}
            </button>

            {place.openingHoursText && (
              <p className="text-xs text-[#44403C] dark:text-[#CEC7BC] leading-relaxed bg-[#FAF8F4] dark:bg-[#23201C] rounded-xl p-3 border border-[#EFECE6] dark:border-[#332E28]">
                {place.openingHoursText}
              </p>
            )}

            {showAllHours && status.weekdayDescriptions.length > 0 && (
              <ul className="space-y-1.5 text-xs tabular-nums border-t border-[#F3EFE7] dark:border-[#292520] pt-2.5">
                {status.weekdayDescriptions.map((line) => {
                  const [dayPart, ...rest] = line.split(': ');
                  const hoursPart = rest.join(': ');
                  const isToday = dayPart.toLowerCase().startsWith(todayName);
                  return (
                    <li
                      key={line}
                      className={`flex items-center justify-between gap-4 py-0.5 ${
                        isToday
                          ? 'font-semibold text-[#1C1917] dark:text-[#F4EFE6]'
                          : 'text-[#57534E] dark:text-[#A39B8E]'
                      }`}
                    >
                      <span className="capitalize">{dayPart}</span>
                      <span className="text-right">{hoursPart || '—'}</span>
                    </li>
                  );
                })}
              </ul>
            )}

            {!liveInfo && canFetchLive && (
              <div className="pt-1">
                <button
                  type="button"
                  disabled={isLoadingLive}
                  onClick={() => onFetchLiveHours(place.id, place.name, place.city)}
                  className="min-h-[40px] px-3 rounded-xl border border-[#DDD6C9] dark:border-[#36312B] bg-white dark:bg-[#23201C] hover:border-[#1E3A8A] dark:hover:border-[#60A5FA] text-xs font-medium text-[#1E3A8A] dark:text-[#93C5FD] inline-flex items-center gap-1.5 disabled:opacity-60 transition-colors"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isLoadingLive ? 'animate-spin' : ''}`}
                  />
                  <span>
                    {isLoadingLive
                      ? 'Hämtar aktuella Google-tider...'
                      : 'Kontrollera live-tider (Google)'}
                  </span>
                </button>
                {liveError && (
                  <p className="mt-1.5 text-xs text-[#78716C] dark:text-[#968E82]">
                    {liveError}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Besöksanteckning när platsen är besökt */}
          {isVisited && visitedRecord && (
            <div className="border-t border-[#EFECE6] dark:border-[#2E2A25] pt-3.5">
              <div className="flex items-center justify-between text-xs text-[#15803D] dark:text-[#4ADE80] font-medium mb-2">
                <span>Besökt</span>
                <span className="tabular-nums text-[#645E56] dark:text-[#A39B8E]">
                  {new Intl.DateTimeFormat('sv-SE', {
                    dateStyle: 'medium',
                  }).format(new Date(visitedRecord.visitedAt))}
                </span>
              </div>
              <label htmlFor="visit-note" className="sr-only">
                Anteckning om besöket
              </label>
              <input
                id="visit-note"
                type="text"
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                onBlur={() => onUpdateNote(place.id, noteDraft)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    onUpdateNote(place.id, noteDraft);
                    e.currentTarget.blur();
                  }
                }}
                placeholder="Lägg till en kort besöksanteckning..."
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#DDD6C9] dark:border-[#36312B] bg-[#FAF8F4] dark:bg-[#141210] text-sm text-[#1C1917] dark:text-[#F4EFE6] placeholder:text-[#8C857B] dark:placeholder:text-[#8C8378] focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#60A5FA]"
              />
            </div>
          )}
        </div>

        {/* Sticky bottenfält i tumzonen */}
        <div className="px-5 py-3.5 pb-safe border-t border-[#EFECE6] dark:border-[#2E2A25] bg-white dark:bg-[#1B1917] flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onToggleVisited(place.id)}
            className={`flex-1 min-h-[48px] px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors duration-150 active:scale-[0.98] whitespace-nowrap ${
              isVisited
                ? 'bg-[#15803D] dark:bg-[#16A34A] text-white hover:bg-[#166534] dark:hover:bg-[#15803D]'
                : 'bg-[#1E3A8A] dark:bg-[#2563EB] text-white hover:bg-[#172554] dark:hover:bg-[#1D4ED8]'
            }`}
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>
              {isVisited ? 'Besökt (klicka för att ångra)' : 'Markera som besökt'}
            </span>
          </button>

          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Öppna vägbeskrivning"
            className="min-w-[48px] min-h-[48px] px-3.5 rounded-xl border border-[#DDD6C9] dark:border-[#36312B] bg-[#FAF8F4] dark:bg-[#25221E] text-[#1C1917] dark:text-[#F4EFE6] hover:border-[#1E3A8A] dark:hover:border-[#60A5FA] hover:text-[#1E3A8A] dark:hover:text-[#93C5FD] flex items-center justify-center gap-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Navigation className="w-4 h-4" />
            <span className="hidden sm:inline">Hitta hit</span>
          </a>

          <a
            href={officialWebsite ?? place.kulturarvUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Öppna besöksmålets webbsida"
            className="min-w-[48px] min-h-[48px] rounded-xl border border-[#DDD6C9] dark:border-[#36312B] bg-[#FAF8F4] dark:bg-[#25221E] text-[#1C1917] dark:text-[#F4EFE6] hover:border-[#1E3A8A] dark:hover:border-[#60A5FA] hover:text-[#1E3A8A] dark:hover:text-[#93C5FD] flex items-center justify-center transition-colors shrink-0"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </section>
    </>
  );
}
