import { isAxiosError } from "axios";

import api from "./axiosInstance";
import { readCache, stableKey, writeCache } from "../utils/offlineCache";

/** Item returned by GET /api/hotels (Geoapify primary, OSM fallbacks). */
export interface HotelResult {
  id: number;
  name: string;
  address: string | null;
  latitude: number;
  longitude: number;
  distanceKm: number;
  stars: number | null;
  website: string | null;
  phone: string | null;
  type: string | null;
  imageUrl: string | null;
  /** Provider fare data may be unavailable. Never render as $0. */
  estimatedPricePerNight: number | null;
}

export interface HotelSearchResponse {
  hotels: HotelResult[];
  /** True when served from cache (fresh or stale). */
  cached?: boolean;
  /** True when live data was unavailable and cached/stale fallback was used. */
  stale?: boolean;
  source?: string;
  notice?: string;
}

const HOTEL_TIMEOUT_MS = 25000;
const HOTEL_CACHE_MAX_AGE_MS = 1000 * 60 * 30; // 30 minutes

function isTimeoutLike(error: unknown): boolean {
  if (!isAxiosError(error)) return false;
  if (error.code === "ECONNABORTED") return true;
  const status = error.response?.status;
  return status === 503 || status === 504;
}

function normalizeHotelSearchResponse(data: unknown): HotelSearchResponse {
  if (Array.isArray(data)) {
    return { hotels: data as HotelResult[] };
  }

  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    const hotels = Array.isArray(obj.hotels)
      ? (obj.hotels as HotelResult[])
      : Array.isArray(obj.results)
      ? (obj.results as HotelResult[])
      : [];

    const cached = obj.cached === true || obj.cache === true;
    const stale = obj.stale === true || obj.fallback === true;
    const notice =
      typeof obj.notice === "string"
        ? obj.notice
        : typeof obj.message === "string" && hotels.length === 0
        ? obj.message
        : undefined;

    return {
      hotels,
      cached: cached || stale,
      stale,
      source: typeof obj.source === "string" ? obj.source : undefined,
      notice,
    };
  }

  return { hotels: [] };
}

function cacheKeyFor(input: {
  latitude: number;
  longitude: number;
  radiusKm?: number;
  limit?: number;
  q?: string;
}): string {
  return (
    "hotels:" +
    stableKey({
      lat: input.latitude.toFixed(4),
      lon: input.longitude.toFixed(4),
      radiusKm: input.radiusKm ?? 10,
      limit: input.limit ?? 6,
      q: (input.q ?? "").trim().toLowerCase(),
    })
  );
}

function offlineMessage(): string {
  return typeof navigator !== "undefined" && navigator.onLine === false
    ? "You're offline. Showing saved stay results."
    : "Open stay data is temporarily unavailable. Showing saved stay results.";
}

export async function searchHotels(input: {
  latitude: number;
  longitude: number;
  radiusKm?: number;
  limit?: number;
  q?: string;
  signal?: AbortSignal;
}): Promise<HotelSearchResponse> {
  const cacheKey = cacheKeyFor(input);

  try {
    const radiusMeters = Math.round((input.radiusKm ?? 10) * 1000);
    const response = await api.get<unknown>("/hotels", {
      params: {
        lat: input.latitude,
        lon: input.longitude,
        radius: radiusMeters,
        limit: input.limit ?? 6,
        ...(input.q ? { q: input.q } : {}),
      },
      timeout: HOTEL_TIMEOUT_MS,
      signal: input.signal,
    });

    const normalized = normalizeHotelSearchResponse(response.data);
    // Cache successful live responses (including empty) so offline testing works.
    writeCache(cacheKey, normalized);
    return normalized;
  } catch (error) {
    if (isAxiosError(error) && error.code === "ERR_CANCELED") throw error;

    const cached = readCache<HotelSearchResponse>(cacheKey, HOTEL_CACHE_MAX_AGE_MS);
    if (cached && Array.isArray(cached.hotels)) {
      return {
        ...cached,
        cached: true,
        stale: true,
        notice: cached.hotels.length > 0 ? offlineMessage() : cached.notice,
      };
    }

    if (isAxiosError(error)) {
      const status = error.response?.status;
      const data = error.response?.data as { message?: string; detail?: string } | undefined;
      const serverMessage =
        (typeof data?.message === "string" && data.message) ||
        (typeof data?.detail === "string" && data.detail) ||
        null;

      if (isTimeoutLike(error) || status === 503 || status === 504) {
        throw new Error(
          serverMessage ||
            "Open stay data is temporarily unavailable. Please try again in a moment.",
          { cause: error }
        );
      }

      if (serverMessage) throw new Error(serverMessage, { cause: error });

      if (!error.response) {
        throw new Error("Couldn't reach the stay service. Try again.", {
          cause: error,
        });
      }
    }

    throw error;
  }
}
