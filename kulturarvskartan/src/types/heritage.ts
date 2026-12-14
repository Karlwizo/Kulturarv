export type HeritageCategory = string;

export type VisitedFilter = 'all' | 'unvisited' | 'visited';

export type SortOption = 'city-asc' | 'city-desc' | 'name-asc' | 'open-first';

export interface OpeningStatus {
  isOpen: boolean | null;
  label: string;
  todayHours: string | null;
  weekdayDescriptions: string[];
}

export interface SerializedOpeningPeriod {
  open: {day: number; hour: number; minute: number};
  close: {day: number; hour: number; minute: number} | null;
}

export interface SerializedOpeningHours {
  periods: SerializedOpeningPeriod[];
  weekdayDescriptions: string[];
}

export interface HeritagePlace {
  id: string;
  name: string;
  summary: string;
  categories: string[];
  primaryCategory: string;
  district: string;
  province: string;
  city: string;
  address: string;
  websiteUrl: string | null;
  kulturarvUrl: string;
  admissionText: string;
  cardBenefit: string;
  openingHoursText: string;
  lat: number | null;
  lng: number | null;
}

export interface FilterState {
  searchQuery: string;
  category: string;
  district: string;
  visitedFilter: VisitedFilter;
  onlyOpenNow: boolean;
  sortBy: SortOption;
}
