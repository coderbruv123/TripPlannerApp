import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, MapPin, Trash2 } from "lucide-react";

import { listSavedTrips, loadSavedTrips, removeSavedTrip, subscribeSavedTripsChanged } from "../utils/tripStore";
import { savedTripUrl } from "../utils/tripUrl";
import { formatSavedRange, travellersLabel } from "../utils/format";
import type { SavedTrip } from "../types/trip";
import FoxMascot from "./FoxMascot";

const TRIP_PHOTOS = [
  "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=900&q=80",
];

function tripPhoto(title: string): string {
  const sum = [...title].reduce((total, char) => total + char.charCodeAt(0), 0);
  return TRIP_PHOTOS[sum % TRIP_PHOTOS.length];
}

export default function SavedTrips() {
  const [trips, setTrips] = useState<SavedTrip[]>([]);

  useEffect(() => {
    loadSavedTrips().then((trips) => setTrips(trips));

    const unsubscribe = subscribeSavedTripsChanged(() =>
      setTrips(listSavedTrips())
    );

    return () => unsubscribe();
  }, []);

  return (
    <section id="trips" className="mx-auto max-w-[1320px] scroll-mt-24 px-4 py-10 sm:px-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[21px] font-bold tracking-[-0.02em] text-navy">
            Saved trips
          </h2>
          <p className="mt-1 text-[13.5px] text-muted">
            Stored in this browser. The link re-opens the trip with the same dates,
            travelers and budget.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11.5px] font-semibold text-muted">
            {trips.length} saved
          </span>

          <Link
            to="/saved-trips"
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[12px] font-semibold text-ink transition hover:border-brand-100 hover:bg-brand-50 hover:text-brand-strong"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {trips.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[18px] border border-dashed border-line bg-surface px-5 py-8 text-center sm:flex-row sm:text-left">
          <FoxMascot pose="sleeping" size={112} className="shrink-0" />

          <div>
            <p className="text-[15px] font-bold text-ink">
              Nothing saved yet
            </p>

            <p className="mt-1 max-w-[46ch] text-[13px] text-muted">
              Plan a trip above, then hit Save in the trip workspace. It shows up here with its dates, travelers and budget.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {trips.slice(0, 6).map((trip) => {
            const openUrl = savedTripUrl(trip);

            return (
            <article
              key={trip.id}
              className="group flex flex-col overflow-hidden rounded-[18px] border border-line bg-surface shadow-[var(--shadow-card)] transition hover:-translate-y-0.5 hover:border-brand-100"
            >
              <div className="relative h-28 overflow-hidden">
                <img
                  src={tripPhoto(trip.title)}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071621]/55 via-transparent to-transparent" />
                <button
                  type="button"
                  onClick={() => {
  removeSavedTrip(trip.id).then((trip) => setTrips(trip));
}}
                  aria-label={`Remove ${trip.title}`}
                  className="absolute right-2 top-2 rounded-md bg-black/25 p-1.5 text-white/90 backdrop-blur transition hover:bg-danger/80 hover:text-white opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <h3 className="text-[14.5px] font-bold text-ink">{trip.title}</h3>
                <p className="text-[12px] text-muted">{trip.country}</p>

                <dl className="mt-3 space-y-1.5 text-[12px] text-body">
                  <div className="flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5 text-faint" />
                    {formatSavedRange(trip.from, trip.to)}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-faint" />
                    {travellersLabel(trip.travelers, 0)}
                    {trip.budget ? ` · $${trip.budget} budget` : ""}
                  </div>
                </dl>

                {openUrl ? (
                  <Link
                    to={openUrl}
                    className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-brand-strong hover:underline"
                  >
                    Open trip
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ) : (
                  <span className="mt-4 text-[12px] text-faint" title="This saved trip is missing coordinates">
                    Trip details unavailable
                  </span>
                )}
              </div>
            </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
