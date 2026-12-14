import rawDestinations from './kulturarvDestinations.json';
import type {HeritagePlace} from '../types/heritage';

interface RawDestination {
  id: string;
  name: string;
  city: string;
  province: string;
  tags: string[];
  summary: string;
  address: string;
  websiteUrl: string | null;
  kulturarvUrl: string;
  admissionText: string;
  cardBenefit: string;
  openingHoursText: string;
  lat: number | null;
  lng: number | null;
}

function normalizeCity(rawCity: string, address: string, province: string): string {
  const c = (rawCity || '').trim();
  if (!c) return province || 'Sverige';
  // Rensa ev. ", Stockholm" eller versaler som "STOCKHOLM"
  const clean = c.split(',')[0].trim();
  if (clean.toUpperCase() === clean && clean.length > 2) {
    return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
  }
  if (clean.toLowerCase() === 'stockholm' || address.toLowerCase().includes('drottningholm')) {
    return clean.toLowerCase() === 'drottningholm' ? 'Drottningholm' : 'Stockholm';
  }
  return clean;
}

function inferStockholmStadsdel(item: RawDestination): string {
  const text = `${item.name} ${item.address} ${item.city}`.toLowerCase();
  const lat = item.lat;
  const lng = item.lng;

  if (
    text.includes('gamla stan') ||
    text.includes('stortorget') ||
    text.includes('slottsbacken') ||
    text.includes('kungliga slottet') ||
    text.includes('riddarholmen') ||
    text.includes('lilla nygatan') ||
    text.includes('trångsund') ||
    text.includes('lejonbacken') ||
    text.includes('medeltidsmuseet') ||
    text.includes('livrustkammaren') ||
    text.includes('skattkammaren') ||
    text.includes('antikmuseum') ||
    text.includes('tre kronor') ||
    /\b111\s?2[89]\b|\b111\s?3[01]\b|\b107\s?70\b/.test(text)
  ) {
    return 'Gamla Stan';
  }

  if (
    text.includes('djurgård') ||
    text.includes('nordiska museet') ||
    text.includes('spritmuseum') ||
    text.includes('viking museum') ||
    text.includes('vrak') ||
    text.includes('rosendal') ||
    text.includes('thielska') ||
    text.includes('skansen') ||
    text.includes('sjöhistoriska') ||
    text.includes('tekniska museet') ||
    text.includes('polismuseet') ||
    text.includes('riksidrottsmuseum') ||
    (lat !== null && lng !== null && lat >= 59.318 && lat <= 59.338 && lng >= 18.088 && lng <= 18.158)
  ) {
    return 'Djurgården';
  }

  if (
    text.includes('riddargatan') ||
    text.includes('hamngatan') ||
    text.includes('narvavägen') ||
    text.includes('sibyllegatan') ||
    text.includes('gasverkstorget') ||
    text.includes('östermalm') ||
    text.includes('armémuseum') ||
    text.includes('hallwylska') ||
    text.includes('historiska museet') ||
    text.includes('ekonomiska museet') ||
    text.includes('scenkonstmuseet') ||
    text.includes('spårvägsmuseet') ||
    (lat !== null && lng !== null && lat >= 59.331 && lat <= 59.360 && lng >= 18.073 && lng <= 18.095)
  ) {
    return 'Östermalm';
  }

  if (
    text.includes('södermalm') ||
    text.includes('slussen') ||
    text.includes('ryssgården') ||
    text.includes('repslagargatan') ||
    text.includes('stadsmuseet') ||
    text.includes('almgren') ||
    (lat !== null && lng !== null && lat >= 59.305 && lat <= 59.322 && lng >= 18.030 && lng <= 18.105)
  ) {
    return 'Södermalm';
  }

  if (
    text.includes('wallingatan') ||
    text.includes('drottninggatan') ||
    text.includes('stadshusbron') ||
    text.includes('dansmuseet') ||
    text.includes('judiska museet') ||
    text.includes('förintelsen') ||
    text.includes('strindberg') ||
    text.includes('carl eldhs') ||
    text.includes('bergianska') ||
    text.includes('naturhistoriska') ||
    text.includes('norrmalm') ||
    text.includes('vasastan')
  ) {
    return 'Norrmalm & Vasastan';
  }

  if (
    text.includes('drottningholm') ||
    text.includes('solna') ||
    text.includes('sundbyberg') ||
    text.includes('tyresö') ||
    text.includes('vaxholm') ||
    text.includes('tumba') ||
    text.includes('huddinge') ||
    text.includes('nacka') ||
    text.includes('österhaninge') ||
    text.includes('värmdö') ||
    text.includes('adelsö') ||
    text.includes('birka') ||
    text.includes('ulriksdal')
  ) {
    return 'Stockholms län';
  }

  return 'Stockholm Övrigt';
}

export const ALL_HERITAGE_PLACES: HeritagePlace[] = (
  rawDestinations as RawDestination[]
).map((item) => {
  const city = normalizeCity(item.city, item.address, item.province);
  const categories =
    item.tags && item.tags.length > 0 ? item.tags : ['Kulturhistoria'];
  const primaryCategory = categories[0];

  const district =
    item.province === 'Stockholm'
      ? inferStockholmStadsdel(item)
      : item.province || 'Sverige';

  const summary =
    item.summary?.trim() ||
    `${primaryCategory} i ${city} (${item.province}).`;

  return {
    id: item.id,
    name: item.name,
    summary,
    categories,
    primaryCategory,
    district,
    province: item.province || 'Sverige',
    city,
    address: item.address || city,
    websiteUrl: item.websiteUrl,
    kulturarvUrl: item.kulturarvUrl,
    admissionText: item.admissionText,
    cardBenefit: item.cardBenefit,
    openingHoursText: item.openingHoursText,
    lat: item.lat,
    lng: item.lng,
  };
});

export const STOCKHOLM_STADSDELAR_ORDER = [
  'Gamla Stan',
  'Djurgården',
  'Östermalm',
  'Norrmalm & Vasastan',
  'Södermalm',
  'Stockholms län',
  'Stockholm Övrigt',
];
