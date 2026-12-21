import api from "./axiosInstance";

// Itinerary stop entity (exported for use in components).

export interface ItineraryStop {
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
  createdAt?: string;
  updatedAt?: string;
}

/** GET /api/trips/saved/{savedTripId}/itinerary - all stops */
export async function fetchItineraryStops(tripId: string): Promise<ItineraryStop[]> {
  const response = await api.get<ItineraryStop[]>(
    `/trips/saved/${tripId}/itinerary`
  );
  return response.data ?? [];
}

/** Travel leg between two consecutive stops on one itinerary day. */
export interface ItineraryLeg {
  fromStopId: string;
  toStopId: string;
  distanceKm: number;
  /** null when routing is unavailable — never coerce to "0 min". */
  durationMinutes: number | null;
  mode: string;
  estimated: boolean;
  available: boolean;
  reason: string | null;
}

/**
 * GET /api/trips/saved/{savedTripId}/itinerary/legs?dayIndex=N
 * The endpoint returns unavailable legs (with a reason) instead of throwing.
 */
export async function fetchItineraryLegs(
  tripId: string,
  dayIndex: number
): Promise<ItineraryLeg[]> {
  const response = await api.get<ItineraryLeg[]>(
    `/trips/saved/${tripId}/itinerary/legs`,
    { params: { dayIndex } }
  );
  return Array.isArray(response.data) ? response.data : [];
}

/** GET /api/trips/saved/{savedTripId}/itinerary/day/{dayIndex} - day filtered */
export async function fetchDayStops(
  tripId: string,
  dayIndex: number
): Promise<ItineraryStop[]> {
  const response = await api.get<ItineraryStop[]>(
    `/trips/saved/${tripId}/itinerary/day/${dayIndex}`
  );
  return response.data ?? [];
}

/** POST /api/trips/saved/{savedTripId}/itinerary - add a stop */
export async function addItineraryStop(
  tripId: string,
  dto: {
    dayIndex: number;
    name: string;
    country: string;
    latitude: number;
    longitude: number;
    kind: string;
    plannedStart: string;
    plannedEnd: string;
    openingHours: string;
    notes: string;
  }
): Promise<ItineraryStop> {
  const response = await api.post<ItineraryStop>(
    `/trips/saved/${tripId}/itinerary`,
    dto
  );
  return response.data!;
}

/** PUT /api/trips/saved/{savedTripId}/itinerary/{stopId} - upsert a stop */
export async function upsertItineraryStop(
  tripId: string,
  stopId: string,
  dto: {
    dayIndex: number;
    order: number;
    name: string;
    country: string;
    latitude: number;
    longitude: number;
    kind: string;
    plannedStart: string;
    plannedEnd: string;
    openingHours: string;
    notes: string;
  }
): Promise<ItineraryStop> {
  const response = await api.put<ItineraryStop>(
    `/trips/saved/${tripId}/itinerary/${stopId}`,
    dto
  );
  return response.data!;
}

/** DELETE /api/trips/saved/{savedTripId}/itinerary/{stopId} - remove a stop */
export async function deleteItineraryStop(
  tripId: string,
  stopId: string
): Promise<void> {
  await api.delete(`/trips/saved/${tripId}/itinerary/${stopId}`);
}

/** PUT /api/trips/saved/{savedTripId}/itinerary/reorder */
export async function reorderItineraryStops(
  tripId: string,
  orderedIds: string[]
): Promise<void> {
  await api.put(`/trips/saved/${tripId}/itinerary/reorder`, { OrderedIds: orderedIds });
}

/** DELETE /api/trips/saved/{savedTripId}/itinerary - clear all stops */
export async function clearItineraryStops(tripId: string): Promise<void> {
  await api.delete(`/trips/saved/${tripId}/itinerary`);
}

export interface ItineraryLegRecord {
  id: string;
  dayIndex: number;
  order: number;
  fromStopId?: string | null;
  toStopId?: string | null;
  fromName: string;
  toName: string;
  mode: string;
  name?: string | null;
  distanceKm?: number | null;
  durationMinutes?: number | null;
  estimatedPrice?: number | null;
  currency?: string | null;
  provider?: string | null;
  estimated: boolean;
  geometry?: string | null;
  notes?: string | null;
}

export interface ItinerarySegmentRecord {
  id: string;
  dayIndex: number;
  order: number;
  legId?: string | null;
  type: string;
  name?: string | null;
  fromName?: string | null;
  toName?: string | null;
  distanceKm?: number | null;
  durationMinutes?: number | null;
  geometry?: string | null;
  message?: string | null;
}

export interface ItineraryPlan {
  stops: ItineraryStop[];
  legs: ItineraryLegRecord[];
  segments: ItinerarySegmentRecord[];
}

/** GET /api/trips/saved/{savedTripId}/itinerary/plan - stops + legs + segments in order */
export async function fetchItineraryPlan(tripId: string): Promise<ItineraryPlan> {
  const response = await api.get<ItineraryPlan>(`/trips/saved/${tripId}/itinerary/plan`);
  return {
    stops: Array.isArray(response.data?.stops) ? response.data.stops : [],
    legs: Array.isArray(response.data?.legs) ? response.data.legs : [],
    segments: Array.isArray(response.data?.segments) ? response.data.segments : [],
  };
}

export async function replaceItineraryLegs(
  tripId: string,
  legs: Omit<ItineraryLegRecord, "id">[] & Partial<Pick<ItineraryLegRecord, "id">>[]
): Promise<ItineraryLegRecord[]> {
  const response = await api.put<ItineraryLegRecord[]>(`/trips/saved/${tripId}/itinerary/legs`, legs);
  return Array.isArray(response.data) ? response.data : [];
}

export async function replaceItinerarySegments(
  tripId: string,
  segments: Omit<ItinerarySegmentRecord, "id">[] & Partial<Pick<ItinerarySegmentRecord, "id">>[]
): Promise<ItinerarySegmentRecord[]> {
  const response = await api.put<ItinerarySegmentRecord[]>(`/trips/saved/${tripId}/itinerary/segments`, segments);
  return Array.isArray(response.data) ? response.data : [];
}
