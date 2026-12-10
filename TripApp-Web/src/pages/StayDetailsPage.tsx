import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  BedDouble,
  ExternalLink,
  Globe,
  MapPin,
  Navigation,
  Phone,
  Star,
} from "lucide-react";

import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { searchHotels, type HotelResult } from "../api/hotels";
import { formatDistance } from "../utils/format";

type LocationState = {
  hotel?: HotelResult;
};

function mapsUrl(hotel: HotelResult) {
  const q = encodeURIComponent(`${hotel.name} ${hotel.address ?? ""}`.trim());
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

function hotelTypeLabel(type: string | null) {
  if (!type) return "Stay";
  return type.replace(/_/g, " ");
}

function buildDescription(hotel: HotelResult) {
  const parts: string[] = [];
  const type = hotelTypeLabel(hotel.type).toLowerCase();
  parts.push(`${hotel.name} is a ${type} listed in open stay data.`);
  if (hotel.address) parts.push(`Located at ${hotel.address}.`);
  if (typeof hotel.distanceKm === "number") {
    parts.push(`It is about ${formatDistance(hotel.distanceKm)} from the selected area.`);
  }
  if (hotel.stars != null) {
    parts.push(`Listed rating: ${hotel.stars}-star.`);
  }
  if (hotel.estimatedPricePerNight != null && hotel.estimatedPricePerNight > 0) {
    parts.push(`Estimated price: $${hotel.estimatedPricePerNight} per night.`);
  } else {
    parts.push("Live price is not available for this listing yet.");
  }
  return parts.join(" ");
}

function sameCoords(a: number, b: number) {
  return Math.abs(a - b) < 0.0005;
}

function matchesHotel(candidate: HotelResult, params: { id: number | null; name: string; lat: number; lon: number }): boolean {
  if (params.id !== null && candidate.id === params.id) return true;
  const sameName = params.name && candidate.name.trim().toLowerCase() === params.name.trim().toLowerCase();
  const sameLocation = sameCoords(candidate.latitude, params.lat) && sameCoords(candidate.longitude, params.lon);
  return Boolean(sameName && sameLocation);
}

export default function StayDetailsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const stateHotel = (location.state as LocationState | null)?.hotel;

  const idParam = searchParams.get("id");
  const nameParam = (searchParams.get("name") ?? "").trim();
  const latParam = Number(searchParams.get("lat"));
  const lonParam = Number(searchParams.get("lon"));
  const hasCoords = Number.isFinite(latParam) && Number.isFinite(lonParam);
  const parsedId = idParam !== null && idParam !== "" && Number.isFinite(Number(idParam)) ? Number(idParam) : null;

  const [hotel, setHotel] = useState<HotelResult | null>(stateHotel ?? null);
  const [loading, setLoading] = useState<boolean>(!stateHotel && hasCoords);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (stateHotel) {
      setHotel(stateHotel);
      setLoading(false);
      setLoadError(null);
      return;
    }

    if (!hasCoords) {
      setHotel(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);

    searchHotels({
      latitude: latParam,
      longitude: lonParam,
      radiusKm: 2,
      limit: 20,
      signal: controller.signal,
    })
      .then((result) => {
        if (controller.signal.aborted) return;
        const match = result.hotels.find((candidate) =>
          matchesHotel(candidate, { id: parsedId, name: nameParam, lat: latParam, lon: lonParam })
        );
        setHotel(match ?? null);
        if (!match) {
          setLoadError(result.notice ?? null);
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setHotel(null);
        setLoadError(err instanceof Error ? err.message : "Could not load stay details.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [stateHotel, hasCoords, latParam, lonParam, parsedId, nameParam]);

  const description = useMemo(() => (hotel ? buildDescription(hotel) : ""), [hotel]);

  return (
    <div className="min-h-screen bg-page-bg text-ink">
      <Navbar />

      <main className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6 sm:py-10">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-[12.5px] font-semibold text-body transition hover:border-brand-100 hover:bg-brand-50 hover:text-brand-strong"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to results
        </button>

        {loading ? (
          <div className="mt-6 rounded-[24px] border border-line bg-surface px-6 py-12 text-center shadow-[var(--shadow-card)]">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-line border-t-brand" aria-hidden="true" />
            <p className="mt-4 text-[14px] font-semibold text-ink">Loading stay details...</p>
            <p className="mt-1 text-[12.5px] text-muted">Fetching the latest listing data for this stay.</p>
          </div>
        ) : !hotel ? (
          <div className="mt-6 rounded-[24px] border border-dashed border-line bg-surface px-6 py-12 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand">
              <BedDouble className="h-6 w-6" />
            </span>
            <h1 className="mt-4 text-[22px] font-extrabold tracking-[-0.02em] text-ink">Stay details unavailable</h1>
            <p className="mx-auto mt-2 max-w-[52ch] text-[13px] leading-relaxed text-muted">
              {loadError
                ? loadError
                : "We couldn't find this stay right now. Open it from search results to see its details."}
            </p>
            <Link
              to="/stays"
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-brand-strong"
            >
              Go to stays search
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.9fr)]">
            <section className="overflow-hidden rounded-[24px] border border-line bg-surface shadow-[var(--shadow-card)]">
              <div className="relative h-[260px] bg-gradient-to-br from-brand-50 via-canvas to-sky-50 sm:h-[340px]">
                {hotel.imageUrl ? (
                  <img src={hotel.imageUrl} alt={hotel.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full w-full place-items-center text-brand">
                    <div className="text-center">
                      <BedDouble className="mx-auto h-14 w-14 opacity-70" />
                      <p className="mt-3 text-[13px] font-semibold text-brand-strong/80">No photo available</p>
                    </div>
                  </div>
                )}
                <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                  <span className="rounded-full bg-surface/92 px-3 py-1 text-[11px] font-bold capitalize text-ink shadow-sm backdrop-blur">
                    {hotelTypeLabel(hotel.type)}
                  </span>
                  {hotel.stars != null && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface/92 px-3 py-1 text-[11px] font-bold text-ink shadow-sm backdrop-blur">
                      <Star className="h-3.5 w-3.5 fill-[#FDB022] text-[#FDB022]" />
                      {hotel.stars}-star
                    </span>
                  )}
                </div>
              </div>

              <div className="p-5 sm:p-7">
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-brand">Hotel details</p>
                <h1 className="mt-2 text-[clamp(1.8rem,3vw,2.7rem)] font-extrabold leading-tight tracking-[-0.03em] text-ink">
                  {hotel.name}
                </h1>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-faint" />
                    {hotel.address ?? "Address not listed"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Navigation className="h-4 w-4 text-faint" />
                    {formatDistance(hotel.distanceKm)} from selected area
                  </span>
                </div>

                <div className="mt-6 rounded-[18px] border border-line-soft bg-canvas/60 p-4 sm:p-5">
                  <h2 className="text-[14px] font-bold text-ink">Description</h2>
                  <p className="mt-2 text-[13.5px] leading-7 text-body">{description}</p>
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-[16px] border border-line bg-white p-4">
                    <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-faint">Stay type</p>
                    <p className="mt-1 text-[14px] font-semibold capitalize text-ink">{hotelTypeLabel(hotel.type)}</p>
                  </div>
                  <div className="rounded-[16px] border border-line bg-white p-4">
                    <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-faint">Distance</p>
                    <p className="mt-1 text-[14px] font-semibold text-ink">{formatDistance(hotel.distanceKm)}</p>
                  </div>
                  <div className="rounded-[16px] border border-line bg-white p-4">
                    <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-faint">Rating</p>
                    <p className="mt-1 text-[14px] font-semibold text-ink">{hotel.stars != null ? `${hotel.stars}-star` : "Not listed"}</p>
                  </div>
                  <div className="rounded-[16px] border border-line bg-white p-4">
                    <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-faint">Price</p>
                    <p className="mt-1 text-[14px] font-semibold text-ink">
                      {hotel.estimatedPricePerNight != null && hotel.estimatedPricePerNight > 0
                        ? `$${hotel.estimatedPricePerNight} per night`
                        : "Price unavailable"}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <aside className="space-y-4">
              <div className="rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-card)]">
                <h2 className="text-[15px] font-bold text-ink">Contact & links</h2>
                <div className="mt-4 space-y-3 text-[13px]">
                  <div className="flex items-start gap-3 rounded-xl bg-canvas px-3 py-3">
                    <Globe className="mt-0.5 h-4 w-4 text-brand" />
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">Website</p>
                      {hotel.website ? (
                        <a href={hotel.website} target="_blank" rel="noreferrer" className="break-all text-brand-strong hover:underline">
                          {hotel.website}
                        </a>
                      ) : (
                        <p className="text-muted">Not listed</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-xl bg-canvas px-3 py-3">
                    <Phone className="mt-0.5 h-4 w-4 text-brand" />
                    <div>
                      <p className="font-semibold text-ink">Phone</p>
                      <p className="text-muted">{hotel.phone ?? "Not listed"}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-xl bg-canvas px-3 py-3">
                    <MapPin className="mt-0.5 h-4 w-4 text-brand" />
                    <div>
                      <p className="font-semibold text-ink">Coordinates</p>
                      <p className="text-muted">{hotel.latitude.toFixed(5)}, {hotel.longitude.toFixed(5)}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-2">
                  <a
                    href={mapsUrl(hotel)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-brand-strong"
                  >
                    Open in Maps
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  {hotel.website && (
                    <a
                      href={hotel.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-line px-4 py-2.5 text-[13px] font-semibold text-body hover:border-brand-100 hover:bg-brand-50 hover:text-brand-strong"
                    >
                      Visit website
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </div>

              <div className="rounded-[24px] border border-brand-100 bg-brand-50/60 p-5">
                <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-brand">Data note</p>
                <p className="mt-2 text-[12.5px] leading-6 text-body">
                  This listing is based on open place data from the backend hotel search. Details like price, photos, and descriptions may be limited when the source does not provide them.
                </p>
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
