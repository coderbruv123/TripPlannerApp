import { api } from './client';

export type ItineraryStop = {
  id: string;
  dayIndex: number;
  order: number;
  name: string;
  country: string;
  latitude: number;
  longitude: number;
  kind: string;
  plannedStart: string | null;
  plannedEnd: string | null;
  openingHours: string | null;
  notes: string | null;
};

/** GET /api/trips/saved/{savedTripId}/itinerary */
export async function fetchItineraryStops(savedTripId: string): Promise<ItineraryStop[]> {
  const response = await api.get<ItineraryStop[]>(`/trips/saved/${savedTripId}/itinerary`);
  return Array.isArray(response.data) ? response.data : [];
}

/** DELETE /api/trips/saved/{savedTripId}/itinerary/{stopId} */
export async function deleteItineraryStop(savedTripId: string, stopId: string): Promise<void> {
  await api.delete(`/trips/saved/${savedTripId}/itinerary/${stopId}`);
}
