import { isAxiosError } from "axios";

import api from "./axiosInstance";
import { readCache, writeCache } from "../utils/offlineCache";

import type { Destination } from "../types/trip";

const DEST_CACHE_MAX_AGE_MS = 1000 * 60 * 60 * 24; // 24 hours

function cacheKeyFor(query: string): string {
  return `destinations:${query.trim().toLowerCase()}`;
}

/**
 * City lookup. The backend sorts by population, so the city itself
 * outranks its districts/arrondissements.
 *
 * The timeout is deliberately finite: the picker must always stop spinning
 * and say something, even when the upstream city service stalls.
 */
export async function searchDestinations(
  query: string,
  signal?: AbortSignal
): Promise<Destination[]> {
  const key = cacheKeyFor(query);
  try {
    const response = await api.get<Destination[]>("/Destinations", {
      params: { search: query },
      signal,
      timeout: 12000,
    });

    const data = Array.isArray(response.data) ? response.data : [];
    if (data.length > 0) writeCache(key, data);
    return data;
  } catch (error) {
    if (isAxiosError(error) && error.code === "ERR_CANCELED") throw error;

    const cached = readCache<Destination[]>(key, DEST_CACHE_MAX_AGE_MS);
    if (cached && cached.length > 0) return cached;

    if (isAxiosError(error)) {
      const message = (error.response?.data as { message?: string } | undefined)
        ?.message;

      if (message) throw new Error(message, { cause: error });

      if (error.code === "ECONNABORTED") {
        throw new Error("The city service is slow to answer. Try again.", {
          cause: error,
        });
      }

      if (!error.response) {
        throw new Error("Couldn't reach the city service. Check your connection.", {
          cause: error,
        });
      }
    }

    throw error;
  }
}
