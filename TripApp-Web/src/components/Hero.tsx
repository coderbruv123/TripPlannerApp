import { Check, Compass, MapPin, Route } from "lucide-react";

import PlannerCard from "./planner/PlannerCard";

const HERO_PHOTO =
  "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1600&q=80";

export default function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      {/* Photo backdrop */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url('${HERO_PHOTO}')` }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#071621]/88 via-[#071621]/72 to-[#071621]/35"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-canvas via-transparent to-[#071621]/20"
      />

      <div className="relative mx-auto grid max-w-[1320px] items-start gap-10 px-4 pb-12 pt-12 sm:px-6 lg:grid-cols-[1.15fr_.85fr] lg:gap-12 lg:pb-16 lg:pt-20">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11.5px] font-bold uppercase tracking-[0.09em] text-[#A7EFE4] backdrop-blur">
            <Compass className="h-3.5 w-3.5" />
            Plan a trip
          </span>

          <h1 className="mt-4 text-[clamp(2.4rem,4.6vw,3.6rem)] font-extrabold leading-[1.03] tracking-[-0.035em] text-white">
            Where to next?
          </h1>

          <p className="mt-4 max-w-[46ch] text-[15.5px] leading-relaxed text-white/80">
            Pick a place, a few dates and a budget. We compare routes, keep the
            itinerary in one place, and say when a fare is missing instead of
            inventing one.
          </p>

          <div className="mt-2">
            <PlannerCard />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-white/75">
            {["Free to plan", "No card needed", "Shareable trip links"].map(
              (item) => (
                <span key={item} className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#5EEAD4]" />
                  {item}
                </span>
              )
            )}
          </div>
        </div>

        {/* Photo feature card */}
        <div className="relative hidden min-h-[470px] lg:block" aria-hidden="true">
          <div className="absolute inset-x-0 bottom-10 left-6 top-0 overflow-hidden rounded-[24px] border border-white/15 shadow-[var(--shadow-float)]">
            <img
              src="https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1200&q=80"
              alt=""
              loading="eager"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#04161C]/85 via-[#04161C]/10 to-transparent" />
            <div className="absolute inset-x-6 bottom-5 flex items-end justify-between gap-3 text-white">
              <div>
                <p className="text-[19px] font-bold tracking-[-0.02em]">
                  One trip, one plan
                </p>
                <p className="text-[12.5px] text-white/75">
                  Route · dates · travelers · budget
                </p>
              </div>
              <span className="rounded-full border border-white/25 bg-white/15 px-2.5 py-1 text-[11px] font-semibold backdrop-blur">
                Live routes
              </span>
            </div>
          </div>

          <div className="absolute -left-4 bottom-24 w-[196px] rounded-2xl border border-white/20 bg-surface/95 p-3 shadow-[var(--shadow-float)] backdrop-blur">
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-faint">
              Budget guardrails
            </p>
            <p className="mt-0.5 text-[15px] font-bold text-ink">
              Per traveler{" "}
              <span className="text-[11.5px] font-medium text-muted">split</span>
            </p>
            <div className="mt-2 flex h-6 items-end gap-1">
              {[10, 15, 12, 19, 17, 22, 24].map((height, index) => (
                <i
                  key={index}
                  className={`block w-1.5 rounded-sm ${
                    index < 5 ? "bg-brand-100" : "bg-line"
                  }`}
                  style={{ height }}
                />
              ))}
            </div>
            <p className="mt-1.5 text-[11.5px] font-semibold text-brand-strong">
              No surprise fares
            </p>
          </div>

          <div className="absolute -right-2 bottom-2 w-[184px] rounded-2xl border border-white/20 bg-surface/95 p-3 shadow-[var(--shadow-float)] backdrop-blur">
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-faint">
              Getting there
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <Route className="h-4 w-4 text-brand" />
              <div>
                <p className="text-[13px] font-bold text-ink">Compare modes</p>
                <p className="text-[11px] text-muted">Time, distance, fare</p>
              </div>
            </div>
          </div>

          <div className="absolute right-10 top-6 flex items-center gap-1.5 rounded-full border border-white/20 bg-surface/95 px-2.5 py-1.5 text-[11px] font-semibold text-ink shadow-[var(--shadow-card)] backdrop-blur">
            <MapPin className="h-3.5 w-3.5 text-brand" />
            Any city you can name
          </div>
        </div>
      </div>
    </section>
  );
}
