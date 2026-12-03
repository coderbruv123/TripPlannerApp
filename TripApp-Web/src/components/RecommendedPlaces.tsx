import { useEffect, useState } from "react";
import { Star } from "lucide-react";

import { listPublicRecommendations, type Recommendation } from "../api/recommendations";

/**
 * Published travel suggestions curated in the admin area. Renders nothing
 * when there are none, so an empty catalogue never shows an empty section.
 */
export default function RecommendedPlaces() {
  const [items, setItems] = useState<Recommendation[]>([]);

  useEffect(() => {
    let cancelled = false;

    listPublicRecommendations()
      .then((data) => {
        if (!cancelled) setItems(data.slice(0, 6));
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <section aria-labelledby="recommended-heading" className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6">
      <div className="mb-4">
        <h2 id="recommended-heading" className="text-[21px] font-bold tracking-[-0.02em] text-navy">
          Recommended by our team
        </h2>
        <p className="mt-1 text-[13.5px] text-muted">Places we'd send a friend.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <article
            key={item.id}
            className="flex flex-col overflow-hidden rounded-[18px] border border-line bg-surface shadow-[var(--shadow-card)]"
          >
            <div className="aspect-[16/10] overflow-hidden bg-canvas">
              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>

            <div className="flex flex-1 flex-col p-4">
              <p className="text-[11.5px] font-semibold text-brand-strong">{item.category}</p>
              <h3 className="mt-1 text-[15px] font-bold text-ink">{item.name}</h3>
              {item.subtitle && <p className="mt-0.5 text-[12.5px] text-muted">{item.subtitle}</p>}

              <div className="mt-auto flex items-center justify-between gap-3 pt-3 text-[12px] text-muted">
                <span>{item.destination}</span>
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3 w-3 fill-[#FDB022] text-[#FDB022]" aria-hidden="true" />
                  <span className="font-semibold text-body">{item.rating.toFixed(1)}</span>
                  <span>({item.reviewCount})</span>
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
