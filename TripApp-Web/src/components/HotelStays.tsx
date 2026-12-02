import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Clock, ExternalLink, MapPin, Star } from "lucide-react";

import { searchHotels, type HotelResult } from "../api/hotels";
import HummingbirdLoader from "./HummingbirdLoader";

type PopularCity = { name: string; lat: number; lng: number };

const POPULAR_CITIES: PopularCity[] = [
  { name: "Paris", lat: 48.8566, lng: 2.3522 },
  { name: "Tokyo", lat: 35.6762, lng: 139.6503 },
  { name: "New York", lat: 40.7128, lng: -74.006 },
  { name: "Barcelona", lat: 41.3874, lng: 2.1686 },
];

const CACHE_KEY = "tp_popular_hotels_v1";
const CACHE_TTL_MS = 30 * 60 * 1000;
const REFRESH_MS = 5 * 60 * 1000;

type CachePayload = { at: number; city: string; hotels: HotelResult[] };

function readCache(): CachePayload | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachePayload;
    if (!parsed || !Array.isArray(parsed.hotels) || typeof parsed.at !== "number") return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(payload: CachePayload) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage failures
  }
}

function mapsUrl(h: HotelResult) {
  const q = encodeURIComponent(`${h.name} ${h.address ?? ""}`.trim());
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

function HotelCard({ hotel }: { hotel: HotelResult }) {
  const href = hotel.website || mapsUrl(hotel);
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="group flex flex-col overflow-hidden rounded-[18px] border border-line bg-surface shadow-[var(--shadow-card)] transition hover:-translate-y-0.5 hover:border-brand-100 hover:shadow-[var(--shadow-float)]"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-canvas">
        {hotel.imageUrl ? (
          <img
            src={hotel.imageUrl}
            alt={hotel.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full w-full place-items-center bg-gradient-to-br from-brand-50 to-canvas text-brand">
            <MapPin className="h-8 w-8 opacity-60" />
          </div>
        )}
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {hotel.type && (
            <span className="rounded-md bg-surface/90 px-1.5 py-0.5 text-[10px] font-semibold capitalize text-body backdrop-blur">
              {hotel.type.replace(/_/g, " ")}
            </span>
          )}
        </div>
        <div className="absolute right-2.5 top-2.5 rounded-md bg-surface/90 p-1.5 text-muted backdrop-blur">
          <ExternalLink className="h-3.5 w-3.5" />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 text-[15px] font-bold tracking-[-0.01em] text-ink">{hotel.name}</h3>
        <p className="mt-1 line-clamp-1 text-[12px] text-muted">
          {hotel.address || "Address unavailable"}
        </p>

        <div className="mt-2 flex items-center gap-2 text-[11.5px] text-muted">
          {typeof hotel.stars === "number" ? (
            <span className="flex items-center gap-1">
              <Star className="h-3 w-3 fill-[#FDB022] text-[#FDB022]" aria-hidden="true" />
              <span className="font-semibold text-body">{hotel.stars.toFixed(1)}</span>
            </span>
          ) : (
            <span className="text-muted">Open data listing</span>
          )}
          {typeof hotel.distanceKm === "number" && (
            <>
              <span>·</span>
              <span>{hotel.distanceKm.toFixed(1)} km from center</span>
            </>
          )}
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-line-soft pt-3.5">
          <p className="text-[13px] font-semibold text-muted">
            {hotel.estimatedPricePerNight != null ? `$${hotel.estimatedPricePerNight} /night` : "Price unavailable"}
          </p>
          <span className="text-[12px] font-semibold text-brand-strong group-hover:underline">View</span>
        </div>
      </div>
    </a>
  );
}

function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-[18px] border border-line bg-surface shadow-[var(--shadow-card)]">
      <div className="aspect-[16/10] animate-pulse bg-canvas" />
      <div className="space-y-2 p-4">
        <div className="h-4 w-3/4 animate-pulse rounded bg-canvas" />
        <div className="h-3 w-full animate-pulse rounded bg-canvas" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-canvas" />
      </div>
    </div>
  );
}

export default function HotelStays() {
  const initial = useMemo(() => readCache(), []);
  const [hotels, setHotels] = useState<HotelResult[]>(() => initial?.hotels?.slice(0, 6) ?? []);
  const [city, setCity] = useState<string>(() => initial?.city ?? POPULAR_CITIES[0].name);
  const [loading, setLoading] = useState<boolean>(() => !initial?.hotels?.length);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;

    const load = async (background: boolean) => {
      const pick = POPULAR_CITIES[Math.floor(Math.random() * POPULAR_CITIES.length)];
      if (!background) setLoading((prev) => prev && hotels.length === 0);
      try {
        const res = await searchHotels({ latitude: pick.lat, longitude: pick.lng, radiusKm: 10, limit: 6 });
        if (!alive) return;
        if (res.hotels.length > 0) {
          setHotels(res.hotels.slice(0, 6));
          setCity(pick.name);
          setNotice(res.notice ?? null);
          writeCache({ at: Date.now(), city: pick.name, hotels: res.hotels.slice(0, 6) });
        } else if (res.notice) {
          setNotice(res.notice);
        }
      } catch (e) {
        if (!alive) return;
        setNotice(e instanceof Error ? e.message : "Open stay data is temporarily unavailable.");
      } finally {
        if (alive) setLoading(false);
      }
    };

    const cached = readCache();
    const fresh = cached && Date.now() - cached.at < CACHE_TTL_MS;
    if (!fresh) void load(Boolean(cached?.hotels?.length));
    else setLoading(false);

    const t = setInterval(() => void load(true), REFRESH_MS);
    return () => {
      alive = false;
      clearInterval(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showSkeleton = loading && hotels.length === 0;

  return (
    <section id="hotels" className="mx-auto max-w-[1320px] scroll-mt-24 px-4 py-8 sm:px-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[21px] font-bold tracking-[-0.02em] text-navy">
            Popular hotels right now
          </h2>
          <p className="mt-1 text-[13.5px] text-muted">
            Real open-data stays around {city}. {hotels.length > 0 ? "Updated periodically." : "Loading live stays..."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {loading && hotels.length > 0 && (
            <span className="inline-flex items-center gap-1.5 text-[12px] text-muted">
              <HummingbirdLoader className="h-4 w-4" /> Updating
            </span>
          )}
          <Link
            to="/stays"
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[12px] font-semibold text-ink transition hover:border-brand-100 hover:bg-brand-50 hover:text-brand-strong"
          >
            Browse all stays
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {notice && hotels.length === 0 && !showSkeleton && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[12.5px] text-amber-800">
          <Clock className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {showSkeleton
          ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
          : hotels.map((hotel) => <HotelCard key={hotel.id} hotel={hotel} />)}
      </div>

      {!showSkeleton && hotels.length === 0 && (
        <div className="rounded-[18px] border border-dashed border-line bg-surface px-6 py-10 text-center">
          <p className="text-[14px] font-semibold text-ink">Popular stays are temporarily unavailable</p>
          <p className="mt-1 text-[12.5px] text-muted">Live open-data stays couldn’t be loaded right now. You can still browse all stays.</p>
          <Link to="/stays" className="mt-4 inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-2 text-[12px] font-semibold text-white hover:bg-brand-strong">
            Browse all stays <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </section>
  );
}
