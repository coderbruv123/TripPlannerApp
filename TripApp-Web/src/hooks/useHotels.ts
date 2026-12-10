import { useEffect, useState } from "react";
import { searchHotels, type HotelSearchResponse } from "../api/hotels";

export type UseHotelsParams = {
  latitude?: number;
  longitude?: number;
  /** Radius in kilometers (matches existing UI). Converted for API. */
  radiusKm?: number;
  limit?: number;
  /** Optional city name query (geocoded by backend). */
  q?: string;
  /** Debounce ms for param changes (default 400). */
  debounceMs?: number;
  enabled?: boolean;
};

type State = {
  data: HotelSearchResponse | null;
  loading: boolean;
  error: string | null;
};

function paramsKey(p: UseHotelsParams): string {
  const lat = typeof p.latitude === "number" ? p.latitude.toFixed(4) : "";
  const lon = typeof p.longitude === "number" ? p.longitude.toFixed(4) : "";
  const q = (p.q ?? "").trim().toLowerCase();
  return `${lat}|${lon}|${p.radiusKm ?? ""}|${p.limit ?? ""}|${q}|${p.enabled !== false}`;
}

export function useHotels(params: UseHotelsParams): State {
  const [state, setState] = useState<State>({ data: null, loading: false, error: null });
  const key = paramsKey(params);
  const enabled = params.enabled !== false;
  const hasCoords = typeof params.latitude === "number" && typeof params.longitude === "number";
  const hasQuery = Boolean(params.q && params.q.trim());
  const active = enabled && (hasCoords || hasQuery);

  useEffect(() => {
    if (!active) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setState((prev) => ({ ...prev, loading: true, error: null }));
      try {
        const data = await searchHotels({
          latitude: params.latitude as number,
          longitude: params.longitude as number,
          radiusKm: params.radiusKm,
          limit: params.limit,
          q: params.q,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setState({ data, loading: false, error: null });
      } catch (err) {
        if (controller.signal.aborted) return;
        setState({ data: null, loading: false, error: err instanceof Error ? err.message : "Could not load stays." });
      }
    }, params.debounceMs ?? 400);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [active, key, params.debounceMs, params.latitude, params.longitude, params.limit, params.q, params.radiusKm]);

  if (!active) return { data: null, loading: false, error: null };
  return state;
}
