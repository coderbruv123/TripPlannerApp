import { isAxiosError } from 'axios';
import { api } from './client';

/** Item returned by GET /api/hotels/search (OpenStreetMap data, anonymous). */
export type HotelResult = {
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
  /** Always null today: the provider has no fare data. Never render as 0. */
  estimatedPricePerNight: number | null;
};

export type HotelSearchResponse = {
  hotels: HotelResult[];
  stale?: boolean;
  notice?: string;
};

const HOTEL_TIMEOUT_MS = 25000;

export async function searchHotels(input: {
  latitude: number;
  longitude: number;
  radiusKm?: number;
  limit?: number;
}): Promise<HotelSearchResponse> {
  try {
    const response = await api.get('/hotels/search', {
      params: {
        latitude: input.latitude,
        longitude: input.longitude,
        radiusKm: input.radiusKm ?? 10,
        limit: input.limit ?? 10,
      },
      timeout: HOTEL_TIMEOUT_MS,
    });

    const data = response.data as Partial<HotelSearchResponse> | undefined;
    return {
      hotels: Array.isArray(data?.hotels) ? data.hotels : [],
      stale: data?.stale === true,
      notice: typeof data?.notice === 'string' ? data.notice : undefined,
    };
  } catch (error) {
    if (isAxiosError(error)) {
      const message = (error.response?.data as { notice?: string; message?: string } | undefined);
      const serverMessage = message?.notice || message?.message;
      if (serverMessage) throw new Error(serverMessage, { cause: error });
      if (error.code === 'ECONNABORTED') {
        throw new Error('Stay data is slow to answer. Please try again.', { cause: error });
      }
      if (!error.response) {
        throw new Error("Couldn't reach the stay service. Check your connection.", { cause: error });
      }
    }
    throw error;
  }
}
