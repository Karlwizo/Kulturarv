import type {OpeningStatus, SerializedOpeningHours} from '../types/heritage';

const SWEDISH_WEEKDAYS = [
  'Söndag',
  'Måndag',
  'Tisdag',
  'Onsdag',
  'Torsdag',
  'Fredag',
  'Lördag',
];

const DAY_ALIASES: {pattern: RegExp; day: number}[] = [
  {pattern: /\b(söndag|sön|sö)\b/gi, day: 0},
  {pattern: /\b(måndag|mån|må)\b/gi, day: 1},
  {pattern: /\b(tisdag|tis|ti)\b/gi, day: 2},
  {pattern: /\b(onsdag|ons|on)\b/gi, day: 3},
  {pattern: /\b(torsdag|tors|tor|to)\b/gi, day: 4},
  {pattern: /\b(fredag|fre|fr)\b/gi, day: 5},
  {pattern: /\b(lördag|lör|lö)\b/gi, day: 6},
];

const MONTH_MAP: Record<string, number> = {
  jan: 0,
  januari: 0,
  feb: 1,
  februari: 1,
  mar: 2,
  mars: 2,
  apr: 3,
  april: 3,
  maj: 4,
  jun: 5,
  juni: 5,
  jul: 6,
  juli: 6,
  aug: 7,
  augusti: 7,
  sep: 8,
  sept: 8,
  september: 8,
  okt: 9,
  oktober: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function getSwedenNowParts(now = new Date()): {
  day: number;
  hour: number;
  minute: number;
  month: number;
  date: number;
} {
  try {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Stockholm',
      weekday: 'short',
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const parts = formatter.formatToParts(now);
    const weekdayStr = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
    const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? now.getHours());
    const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? now.getMinutes());
    const month = Number(parts.find((p) => p.type === 'month')?.value ?? now.getMonth() + 1) - 1;
    const date = Number(parts.find((p) => p.type === 'day')?.value ?? now.getDate());
    const dayMap: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };
    return {
      day: dayMap[weekdayStr] ?? now.getDay(),
      hour: hour === 24 ? 0 : hour,
      minute,
      month,
      date,
    };
  } catch {
    return {
      day: now.getDay(),
      hour: now.getHours(),
      minute: now.getMinutes(),
      month: now.getMonth(),
      date: now.getDate(),
    };
  }
}

function expandDayRange(startDay: number, endDay: number): number[] {
  const days: number[] = [];
  // Svensk vecka Mån(1)->Sön(0)
  let cur = startDay;
  for (let i = 0; i < 7; i++) {
    days.push(cur);
    if (cur === endDay) break;
    cur = (cur + 1) % 7;
  }
  return days;
}

function parseTimeToken(hStr: string, mStr?: string): number | null {
  const h = Number(hStr);
  const m = mStr ? Number(mStr) : 0;
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 24 || m < 0 || m > 59) {
    return null;
  }
  return h * 60 + m;
}

function resolveDayToken(token: string): number | null {
  const clean = token.trim().toLowerCase();
  for (const entry of DAY_ALIASES) {
    entry.pattern.lastIndex = 0;
    if (entry.pattern.test(clean)) return entry.day;
  }
  return null;
}

function isDateInMonthDayRange(
  month: number,
  date: number,
  startM: number,
  startD: number,
  endM: number,
  endD: number
): boolean {
  const curVal = month * 100 + date;
  const startVal = startM * 100 + startD;
  const endVal = endM * 100 + endD;
  if (startVal <= endVal) {
    return curVal >= startVal && curVal <= endVal;
  }
  return curVal >= startVal || curVal <= endVal;
}

/**
 * Tolkar svenska öppettider från Svenskt Kulturarv (t.ex. "Tis–sön 11–17", "Ons–lör 11–16",
 * "Dagligen kl 10–17", "Maj–september Dagligen 11.00–17.00") i svensk tid.
 */
export function evaluateSwedishTextOpeningHours(rawText: string): OpeningStatus {
  const text = (rawText || '').trim();
  if (!text) {
    return {
      isOpen: null,
      label: 'Se hemsida för öppettider',
      todayHours: null,
      weekdayDescriptions: [],
    };
  }

  const lower = text.toLowerCase();

  if (
    /^(se\s+(hemsid|webb|www)|öppet\s+enligt\s+överenskommelse|endast\s+förbok|bokade\s+visningar)/i.test(
      lower
    ) &&
    !/\d{1,2}([:.]\d{2})?\s*[–-]\s*\d{1,2}/.test(lower)
  ) {
    return {
      isOpen: null,
      label: 'Se hemsida för aktuella tider',
      todayHours: null,
      weekdayDescriptions: [],
    };
  }

  const now = getSwedenNowParts();
  const nowMinutes = now.hour * 60 + now.minute;

  // Kontrollera om hela texten anger ett tydligt säsongsintervall som inte gäller just nu
  const seasonRangeRe =
    /(?:(\d{1,2})\s+)?(januari|jan|februari|feb|mars|mar|april|apr|maj|juni|jun|juli|jul|augusti|aug|september|sept|sep|oktober|okt|november|nov|december|dec)\s*[–-]\s*(?:(\d{1,2})\s+)?(januari|jan|februari|feb|mars|mar|april|apr|maj|juni|jun|juli|jul|augusti|aug|september|sept|sep|oktober|okt|november|nov|december|dec)/gi;

  const seasonMatches = [...lower.matchAll(seasonRangeRe)];
  let activeChunk = text;

  if (seasonMatches.length > 0) {
    let matchedSegment: string | null = null;
    for (let i = 0; i < seasonMatches.length; i++) {
      const m = seasonMatches[i];
      const sD = m[1] ? Number(m[1]) : 1;
      const sM = MONTH_MAP[m[2].toLowerCase()];
      const eD = m[3] ? Number(m[3]) : 31;
      const eM = MONTH_MAP[m[4].toLowerCase()];
      if (sM !== undefined && eM !== undefined) {
        const startIdx = m.index ?? 0;
        const endIdx =
          i + 1 < seasonMatches.length
            ? seasonMatches[i + 1].index ?? lower.length
            : lower.length;
        if (isDateInMonthDayRange(now.month, now.date, sM, sD, eM, eD)) {
          matchedSegment = text.slice(startIdx, endIdx);
          break;
        }
      }
    }

    if (matchedSegment) {
      activeChunk = matchedSegment;
    } else if (!/året\s+runt|vinter|övrig\s+tid/i.test(lower)) {
      return {
        isOpen: false,
        label: 'Säsongsstängt nu',
        todayHours: null,
        weekdayDescriptions: [],
      };
    }
  }

  // Rensa bort telefon/telefontider och stängt-parenteser innan vi tolkar dag + klockslag
  const cleaned = activeChunk
    .replace(/\([^)]*stängt[^)]*\)/gi, ' ')
    .replace(/telefontid[^.]*/gi, ' ');

  // Hitta mönster som "Mån–fre kl 10–17", "Ons-lör 11-16", "Torsdag 12.00-19.00", "Dagligen 11-17"
  const ruleRe =
    /(dagligen|alla\s+dagar|vardagar|helger|(?:måndag|mån|tisdag|tis|onsdag|ons|torsdag|tors|tor|fredag|fre|lördag|lör|söndag|sön)(?:\s*[–-]\s*(?:måndag|mån|tisdag|tis|onsdag|ons|torsdag|tors|tor|fredag|fre|lördag|lör|söndag|sön))?)\s*(?:kl\.?)?\s*(\d{1,2})(?:[:.](\d{2}))?\s*[–-]\s*(\d{1,2})(?:[:.](\d{2}))?/gi;

  const todayWindows: {openMin: number; closeMin: number}[] = [];
  let parsedAnyRule = false;
  let match: RegExpExecArray | null;

  while ((match = ruleRe.exec(cleaned)) !== null) {
    parsedAnyRule = true;
    const dayExpr = match[1].toLowerCase().trim();
    const openMin = parseTimeToken(match[2], match[3]);
    const closeMin = parseTimeToken(match[4], match[5]);
    if (openMin === null || closeMin === null || closeMin <= openMin) continue;

    let days: number[] = [];
    if (dayExpr.includes('dagligen') || dayExpr.includes('alla dagar')) {
      days = [0, 1, 2, 3, 4, 5, 6];
    } else if (dayExpr.includes('vardagar')) {
      days = [1, 2, 3, 4, 5];
    } else if (dayExpr.includes('helger')) {
      days = [0, 6];
    } else if (/[–-]/.test(dayExpr)) {
      const [d1Str, d2Str] = dayExpr.split(/[–-]/);
      const d1 = resolveDayToken(d1Str);
      const d2 = resolveDayToken(d2Str);
      if (d1 !== null && d2 !== null) {
        days = expandDayRange(d1, d2);
      }
    } else {
      const d = resolveDayToken(dayExpr);
      if (d !== null) days = [d];
    }

    if (days.includes(now.day)) {
      todayWindows.push({openMin, closeMin});
    }
  }

  if (!parsedAnyRule) {
    // Fallback om bara tider t.ex. "kl 11-16" utan veckodag anges
    if (/stängt/i.test(cleaned) && !/\d{1,2}\s*[–-]\s*\d{1,2}/.test(cleaned)) {
      return {
        isOpen: false,
        label: 'Stängt',
        todayHours: null,
        weekdayDescriptions: [],
      };
    }
    return {
      isOpen: null,
      label: 'Öppettider angivna nedan',
      todayHours: null,
      weekdayDescriptions: [],
    };
  }

  if (todayWindows.length === 0) {
    return {
      isOpen: false,
      label: 'Stängt idag',
      todayHours: 'Stängt',
      weekdayDescriptions: [],
    };
  }

  todayWindows.sort((a, b) => a.openMin - b.openMin);
  const todayFormatted = todayWindows
    .map(
      (w) =>
        `${pad2(Math.floor(w.openMin / 60))}:${pad2(w.openMin % 60)}–${pad2(
          Math.floor(w.closeMin / 60)
        )}:${pad2(w.closeMin % 60)}`
    )
    .join(', ');

  const openWindow = todayWindows.find(
    (w) => nowMinutes >= w.openMin && nowMinutes < w.closeMin
  );

  if (openWindow) {
    const closeH = pad2(Math.floor(openWindow.closeMin / 60));
    const closeM = pad2(openWindow.closeMin % 60);
    return {
      isOpen: true,
      label: `Öppet nu · stänger ${closeH}:${closeM}`,
      todayHours: todayFormatted,
      weekdayDescriptions: [],
    };
  }

  const nextWindow = todayWindows.find((w) => w.openMin > nowMinutes);
  if (nextWindow) {
    const openH = pad2(Math.floor(nextWindow.openMin / 60));
    const openM = pad2(nextWindow.openMin % 60);
    return {
      isOpen: false,
      label: `Stängt nu · öppnar ${openH}:${openM}`,
      todayHours: todayFormatted,
      weekdayDescriptions: [],
    };
  }

  return {
    isOpen: false,
    label: 'Stängt nu',
    todayHours: todayFormatted,
    weekdayDescriptions: [],
  };
}

function toWeekMinutes(day: number, hour: number, minute: number): number {
  return day * 24 * 60 + hour * 60 + minute;
}

/**
 * Beräknar aktuell öppetstatus från Google Places regularOpeningHours (vid live-kontroll).
 */
export function evaluateGoogleOpeningStatus(
  openingHours: SerializedOpeningHours | null,
  businessStatus?: string | null
): OpeningStatus {
  if (businessStatus === 'CLOSED_TEMPORARILY') {
    return {
      isOpen: false,
      label: 'Tillfälligt stängt',
      todayHours: null,
      weekdayDescriptions: openingHours?.weekdayDescriptions ?? [],
    };
  }

  if (businessStatus === 'CLOSED_PERMANENTLY') {
    return {
      isOpen: false,
      label: 'Permanent stängt',
      todayHours: null,
      weekdayDescriptions: openingHours?.weekdayDescriptions ?? [],
    };
  }

  if (!openingHours) {
    return {
      isOpen: null,
      label: 'Öppettider saknas',
      todayHours: null,
      weekdayDescriptions: [],
    };
  }

  const {day, hour, minute} = getSwedenNowParts();
  const nowMinutes = toWeekMinutes(day, hour, minute);
  const weekLength = 7 * 24 * 60;

  const todaySw = SWEDISH_WEEKDAYS[day].toLowerCase();
  const matchingTodayDesc = openingHours.weekdayDescriptions.find((line) =>
    line.toLowerCase().startsWith(todaySw)
  );
  const todayHours = matchingTodayDesc
    ? matchingTodayDesc.split(': ').slice(1).join(': ')
    : null;

  if (
    openingHours.periods.length === 1 &&
    openingHours.periods[0].open.day === 0 &&
    openingHours.periods[0].open.hour === 0 &&
    openingHours.periods[0].open.minute === 0 &&
    openingHours.periods[0].close === null
  ) {
    return {
      isOpen: true,
      label: 'Öppet dygnet runt',
      todayHours: todayHours ?? 'Öppet dygnet runt',
      weekdayDescriptions: openingHours.weekdayDescriptions,
    };
  }

  if (openingHours.periods.length === 0) {
    return {
      isOpen: false,
      label: 'Stängt',
      todayHours,
      weekdayDescriptions: openingHours.weekdayDescriptions,
    };
  }

  let activeCloseText: string | null = null;

  for (const period of openingHours.periods) {
    const start = toWeekMinutes(period.open.day, period.open.hour, period.open.minute);
    const endRaw = period.close
      ? toWeekMinutes(period.close.day, period.close.hour, period.close.minute)
      : start + weekLength;
    const end = endRaw <= start ? endRaw + weekLength : endRaw;

    const inCurrent = nowMinutes >= start && nowMinutes < end;
    const inWrapped = nowMinutes + weekLength >= start && nowMinutes + weekLength < end;

    if (inCurrent || inWrapped) {
      activeCloseText = period.close
        ? `${pad2(period.close.hour)}:${pad2(period.close.minute)}`
        : null;
      break;
    }
  }

  if (activeCloseText !== null) {
    return {
      isOpen: true,
      label: `Öppet nu · stänger ${activeCloseText}`,
      todayHours,
      weekdayDescriptions: openingHours.weekdayDescriptions,
    };
  }

  const todayPeriods = openingHours.periods
    .filter((p) => p.open.day === day)
    .sort((a, b) => a.open.hour * 60 + a.open.minute - (b.open.hour * 60 + b.open.minute));

  const nextToday = todayPeriods.find(
    (p) => p.open.hour * 60 + p.open.minute > hour * 60 + minute
  );

  if (nextToday) {
    return {
      isOpen: false,
      label: `Stängt nu · öppnar ${pad2(nextToday.open.hour)}:${pad2(nextToday.open.minute)}`,
      todayHours,
      weekdayDescriptions: openingHours.weekdayDescriptions,
    };
  }

  return {
    isOpen: false,
    label: todayHours ? 'Stängt nu' : 'Stängt idag',
    todayHours,
    weekdayDescriptions: openingHours.weekdayDescriptions,
  };
}
