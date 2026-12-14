import {useState, useCallback, useEffect} from 'react';

const STORAGE_KEY = 'kulturarvskartan_visited_v1';

export interface VisitedRecord {
  visitedAt: string; // ISO date string
  note?: string;
}

type VisitedMap = Record<string, VisitedRecord>;

function readStorage(): VisitedMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed as VisitedMap;
    }
    return {};
  } catch {
    return {};
  }
}

export function useVisitedPlaces() {
  const [visitedMap, setVisitedMap] = useState<VisitedMap>(() => readStorage());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(visitedMap));
    } catch {
      // Ignore storage quota errors silently
    }
  }, [visitedMap]);

  const isVisited = useCallback(
    (placeId: string) => Boolean(visitedMap[placeId]),
    [visitedMap]
  );

  const getVisitedRecord = useCallback(
    (placeId: string): VisitedRecord | null => visitedMap[placeId] ?? null,
    [visitedMap]
  );

  const toggleVisited = useCallback((placeId: string) => {
    setVisitedMap((prev) => {
      if (prev[placeId]) {
        const next = {...prev};
        delete next[placeId];
        return next;
      }
      return {
        ...prev,
        [placeId]: {
          visitedAt: new Date().toISOString(),
        },
      };
    });
  }, []);

  const updateNote = useCallback((placeId: string, note: string) => {
    setVisitedMap((prev) => {
      const existing = prev[placeId];
      if (!existing) return prev;
      return {
        ...prev,
        [placeId]: {
          ...existing,
          note: note.trim() || undefined,
        },
      };
    });
  }, []);

  const clearAllVisited = useCallback(() => {
    setVisitedMap({});
  }, []);

  return {
    visitedMap,
    visitedCount: Object.keys(visitedMap).length,
    isVisited,
    getVisitedRecord,
    toggleVisited,
    updateNote,
    clearAllVisited,
  };
}
