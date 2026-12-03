import { Check, Route } from "lucide-react";

import FoxMascot from "./FoxMascot";
import PlannerCard from "./planner/PlannerCard";

const HERO_PHOTO =
  "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1600&q=80";

const FEATURE_PHOTO =
  "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1200&q=80";

const CHECKS = ["Free to plan", "No card needed", "Shareable trip links"];

export default function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      {/* Photo backdrop, tinted toward the night-route navy so text stays readable */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url('${HERO_PHOTO}')` }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-r from-[#0d1f26]/95 via-[#0d1f26]/78 to-[#0d1f26]/40"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-t from-canvas via-transparent to-[#0d1f26]/25"
      />

      <div className="relative mx-auto grid max-w-[1320px] items-center gap-12 px-5 pb-14 pt-14 sm:px-8 lg:grid-cols-[1.1fr_.9fr] lg:gap-14 lg:pb-20 lg:pt-20">
        <div>
          <FoxMascot pose="idle" size={92} className="-mb-2 -ml-2" />

          <h1 className="mt-3 text-[clamp(2.75rem,5.4vw,4.25rem)] font-semibold leading-[1.02] tracking-[-0.02em] text-white">
            Where to next?
          </h1>

          <p className="mt-5 max-w-[52ch] text-[17px] leading-relaxed text-white/80">
            Pick a place, your dates and a budget. We compare routes, keep the
            day-by-day plan together, and show a fare only when we have a real one.
          </p>

          <div className="mt-8">
            <PlannerCard />
          </div>

          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-white/75">
            {CHECKS.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <Check className="h-4 w-4 text-[#5eead4]" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        {/* Route card: the page's one memorable image. The line draws once on load. */}
        <div className="relative hidden lg:block" aria-hidden="true">
          <div className="relative overflow-hidden rounded-[28px] border border-white/15 shadow-[var(--shadow-float)]">
            <img
              src={FEATURE_PHOTO}
              alt=""
              loading="eager"
              className="aspect-[4/5] w-full object-cover"
            />
            <div className="absolute inset-0 bg-linear-to-t from-[#0d1f26]/92 via-[#0d1f26]/20 to-transparent" />

            <svg
              viewBox="0 0 400 500"
              className="absolute inset-0 h-full w-full"
              fill="none"
            >
              <path
                pathLength={1}
                d="M86 380 C 150 370, 130 250, 210 230 S 300 150, 318 118"
                stroke="#f28a3c"
                strokeWidth={4}
                strokeLinecap="round"
                className="route-draw"
              />
              <circle cx="86" cy="380" r="9" fill="#f28a3c" />
              <circle cx="318" cy="118" r="9" fill="#ffffff" stroke="#f28a3c" strokeWidth={4} />
            </svg>

            <div className="absolute inset-x-6 bottom-6 text-white">
              <p className="font-display text-[24px] font-semibold leading-tight">
                One trip, one plan
              </p>
              <p className="mt-1 text-[14px] text-white/75">
                Route, dates, travelers and budget in a single place.
              </p>
            </div>
          </div>

          <div className="absolute -left-8 bottom-16 flex w-[218px] items-start gap-3 rounded-2xl bg-surface p-4 shadow-[var(--shadow-float)]">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand">
              <Route className="h-[18px] w-[18px]" />
            </span>
            <div>
              <p className="text-[14px] font-semibold text-ink">Compare modes</p>
              <p className="mt-0.5 text-[12.5px] leading-snug text-muted">
                Drive, walk, cycle, bus and flights, side by side.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
