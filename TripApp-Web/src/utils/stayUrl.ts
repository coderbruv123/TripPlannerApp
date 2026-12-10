import type { HotelResult } from "../api/hotels";

export function stayDetailsPath(hotel: Pick<HotelResult, "id" | "name" | "latitude" | "longitude">): string {
  const params = new URLSearchParams({
    id: String(hotel.id),
    name: hotel.name,
    lat: String(hotel.latitude),
    lon: String(hotel.longitude),
  });
  return `/stays/view?${params.toString()}`;
}
