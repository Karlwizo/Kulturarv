import {useState, useCallback, useRef} from 'react';
import {useMapsLibrary} from '@vis.gl/react-google-maps';
import type {OpeningStatus, SerializedOpeningHours} from '../types/heritage';
import {evaluateGoogleOpeningStatus} from '../utils/openingHours';

const SESSION_LIVE_KEY = 'kulturarvskartan_live_hours_v1';

export interface CachedLiveInfo {
  openingStatus: OpeningStatus;
  googleMapsURI: string | null;
  websiteURI: string | null;
}

function readCache(): Record<string, CachedLiveInfo> {
  try {
    const raw = sessionStorage.getItem(SESSION_LIVE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, CachedLiveInfo>) : {};
  } catch {
    return {};
  }
}

function serializeHours(
  hours: google.maps.places.OpeningHours | null | undefined
): SerializedOpeningHours | null {
  if (!hours) return null;
  return {
    periods: (hours.periods ?? []).map((p) => ({
      open: {day: p.open.day, hour: p.open.hour, minute: p.open.minute},
      close: p.close
        ? {day: p.close.day, hour: p.close.hour, minute: p.close.minute}
        : null,
    })),
    weekdayDescriptions: [...(hours.weekdayDescriptions ?? [])],
  };
}

export function useGoogleLiveHours() {
  const placesLib = useMapsLibrary('places');
  const [cache, setCache] = useState<Record<string, CachedLiveInfo>>(() =>
    readCache()
  );
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const latchedErrorRef = useRef(false);

  const fetchLiveHours = useCallback(
    async (placeId: string, name: string, city: string) => {
      if (!placesLib || cache[placeId] || latchedErrorRef.current) return;
      setLoadingId(placeId);
      setErrorMsg(null);
      try {
        const {places} = await placesLib.Place.searchByText({
          textQuery: `${name} ${city} Sverige`,
          fields: [
            'regularOpeningHours',
            'businessStatus',
            'googleMapsURI',
            'websiteURI',
          ],
          language: 'sv',
          region: 'SE',
          maxResultCount: 1,
        });

        const found = places[0];
        if (!found) {
          setErrorMsg('Hittade inga uppdaterade tider på Google just nu.');
          return;
        }

        const serialized = serializeHours(found.regularOpeningHours);
        const openingStatus = evaluateGoogleOpeningStatus(
          serialized,
          found.businessStatus
        );

        const info: CachedLiveInfo = {
          openingStatus,
          googleMapsURI: found.googleMapsURI ?? null,
          websiteURI: found.websiteURI ?? null,
        };

        setCache((prev) => {
          const next = {...prev, [placeId]: info};
          try {
            sessionStorage.setItem(SESSION_LIVE_KEY, JSON.stringify(next));
          } catch {
            // Ignore
          }
          return next;
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('429') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('PERMISSION_DENIED')
        ) {
          latchedErrorRef.current = true;
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setErrorMsg('Kunde inte hämta live-tider från Google just nu.');
      } finally {
        setLoadingId(null);
      }
    },
    [placesLib, cache]
  );

  return {
    liveInfoById: cache,
    loadingId,
    errorMsg,
    canFetch: Boolean(placesLib) && !latchedErrorRef.current,
    fetchLiveHours,
  };
}
