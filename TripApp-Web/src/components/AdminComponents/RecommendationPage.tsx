import { useEffect, useMemo, useState, type FormEvent } from "react";

import {
  RECOMMENDATION_CATEGORIES,
  createRecommendation,
  deleteRecommendation,
  listAllRecommendations,
  recommendationErrorMessage,
  updateRecommendation,
  type Recommendation,
  type RecommendationInput,
  type RecommendationStatus,
} from "../../api/recommendations";

type StatusFilter = "all" | RecommendationStatus;
type Editor = { mode: "create" } | { mode: "edit"; item: Recommendation } | null;

function toInput(item: Recommendation): RecommendationInput {
  return {
    name: item.name,
    subtitle: item.subtitle,
    category: item.category,
    destination: item.destination,
    rating: item.rating,
    reviewCount: item.reviewCount,
    status: item.status,
    imageUrl: item.imageUrl,
  };
}

export default function RecommendationsPage() {
  const [items, setItems] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [category, setCategory] = useState("All");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState<Editor>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    listAllRecommendations()
      .then((data) => {
        if (!cancelled) {
          setItems(data);
          setLoadError(null);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadError(recommendationErrorMessage(error));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();

    return items.filter((item) => {
      const matchesCategory = category === "All" || item.category === category;
      const matchesStatus = statusFilter === "all" || item.status === statusFilter;
      const matchesSearch =
        !needle ||
        item.name.toLowerCase().includes(needle) ||
        item.destination.toLowerCase().includes(needle) ||
        item.category.toLowerCase().includes(needle);

      return matchesCategory && matchesStatus && matchesSearch;
    });
  }, [items, category, statusFilter, search]);

  const counts = useMemo(
    () => ({
      published: items.filter((item) => item.status === "Published").length,
      drafts: items.filter((item) => item.status === "Draft").length,
    }),
    [items]
  );

  const togglePublish = async (item: Recommendation) => {
    const nextStatus: RecommendationStatus =
      item.status === "Published" ? "Draft" : "Published";

    setBusyId(item.id);
    setNotice(null);

    try {
      const updated = await updateRecommendation(item.id, {
        ...toInput(item),
        status: nextStatus,
      });
      setItems((current) =>
        current.map((row) => (row.id === updated.id ? updated : row))
      );
    } catch (error) {
      setNotice(recommendationErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (item: Recommendation) => {
    if (!window.confirm(`Delete "${item.name}"? This can't be undone.`)) return;

    setBusyId(item.id);
    setNotice(null);

    try {
      await deleteRecommendation(item.id);
      setItems((current) => current.filter((row) => row.id !== item.id));
    } catch (error) {
      setNotice(recommendationErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b1511] font-[Manrope,sans-serif] text-[#d9e5de]">
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-6 p-6 md:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold tracking-tight text-[#d9e5de] md:text-3xl">
              Recommendations
            </h1>
            <p className="text-sm text-[#bec9bf]">
              Travel suggestions shown to users. {counts.published} published,{" "}
              {counts.drafts} draft{counts.drafts === 1 ? "" : "s"}.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setEditor({ mode: "create" })}
            className="rounded-lg bg-[#7cd9a6] px-4 py-2.5 text-sm font-semibold text-[#06100C] transition hover:bg-[#8fe3b4]"
          >
            New recommendation
          </button>
        </div>

        {notice && (
          <p role="alert" className="rounded-lg border border-red-400/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-300">
            {notice}
          </p>
        )}

        {editor && (
          <RecommendationForm
            key={editor.mode === "edit" ? editor.item.id : "new"}
            item={editor.mode === "edit" ? editor.item : null}
            onCancel={() => setEditor(null)}
            onSaved={(saved) => {
              setItems((current) =>
                current.some((row) => row.id === saved.id)
                  ? current.map((row) => (row.id === saved.id ? saved : row))
                  : [saved, ...current]
              );
              setEditor(null);
            }}
          />
        )}

        <div className="flex flex-wrap items-center gap-2">
          {["All", ...RECOMMENDATION_CATEGORIES].map((option) => {
            const active = category === option;

            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(option)}
                className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "border-[#7cd9a6] bg-[#7cd9a6]/10 text-[#7cd9a6]"
                    : "border-[#1B3428] text-[#bec9bf] hover:border-[#7cd9a6]/50 hover:text-[#d9e5de]"
                }`}
              >
                {option}
              </button>
            );
          })}

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              aria-label="Filter by status"
              className="rounded-lg border border-[#1B3428] bg-[#0b1511] px-3 py-2 text-xs text-[#d9e5de] outline-none focus:border-[#7cd9a6]"
            >
              <option value="all">All statuses</option>
              <option value="Published">Published</option>
              <option value="Draft">Draft</option>
            </select>

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, destination…"
              aria-label="Search recommendations"
              className="w-56 rounded-lg border border-[#1B3428] bg-[#0b1511] px-3 py-2 text-xs text-[#d9e5de] placeholder:text-[#88948a] outline-none focus:border-[#7cd9a6]"
            />
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#1B3428] bg-[#0b1511] shadow-lg shadow-black/20">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#1B3428] bg-[#06100C]">
                  {["Image", "Name", "Category", "Destination", "Rating", "Status", "Updated", ""].map(
                    (heading, index) => (
                      <th
                        key={`${heading}-${index}`}
                        className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-[#d9e5de]"
                      >
                        {heading}
                      </th>
                    )
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-[#1B3428]">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-12 text-center text-sm text-[#88948a]">
                      Loading recommendations…
                    </td>
                  </tr>
                ) : loadError ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-12 text-center text-sm text-red-300">
                      {loadError}{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setLoading(true);
                          setReloadKey((key) => key + 1);
                        }}
                        className="font-semibold underline"
                      >
                        Try again
                      </button>
                    </td>
                  </tr>
                ) : visible.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-12 text-center text-sm text-[#88948a]">
                      {items.length === 0
                        ? "No recommendations yet. Create the first one."
                        : "No recommendations match these filters."}
                    </td>
                  </tr>
                ) : (
                  visible.map((item) => (
                    <tr key={item.id} className="transition-colors hover:bg-[#7cd9a6]/5">
                      <td className="px-6 py-3">
                        <div className="h-14 w-14 overflow-hidden rounded-lg border border-[#1B3428] bg-[#06100C]">
                          {item.imageUrl ? (
                            <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
                          ) : null}
                        </div>
                      </td>

                      <td className="px-6 py-3">
                        <p className="text-sm font-semibold text-[#d9e5de]">{item.name}</p>
                        {item.subtitle && (
                          <p className="mt-0.5 text-xs text-[#bec9bf]">{item.subtitle}</p>
                        )}
                      </td>

                      <td className="px-6 py-3 text-xs text-[#d9e5de]">{item.category}</td>
                      <td className="px-6 py-3 text-sm text-[#d9e5de]">{item.destination}</td>

                      <td className="px-6 py-3 text-xs text-[#d9e5de]">
                        ★ {item.rating.toFixed(1)}{" "}
                        <span className="text-[#bec9bf]">({item.reviewCount})</span>
                      </td>

                      <td className="px-6 py-3">
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void togglePublish(item)}
                          aria-label={`Set ${item.name} to ${item.status === "Published" ? "draft" : "published"}`}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition disabled:opacity-50 ${
                            item.status === "Published"
                              ? "border-[#6edc9c]/20 bg-[#6edc9c]/15 text-[#6edc9c]"
                              : "border-[#1B3428] bg-[#2c3732] text-[#bec9bf]"
                          }`}
                        >
                          {item.status}
                        </button>
                      </td>

                      <td className="px-6 py-3 text-xs text-[#d9e5de]">
                        {new Date(item.updatedAt).toLocaleDateString()}
                      </td>

                      <td className="px-6 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditor({ mode: "edit", item })}
                            className="rounded-md border border-[#1B3428] px-2.5 py-1 text-xs font-semibold text-[#d9e5de] hover:border-[#7cd9a6]/50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => void remove(item)}
                            className="rounded-md border border-red-400/30 px-2.5 py-1 text-xs font-semibold text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function RecommendationForm({
  item,
  onSaved,
  onCancel,
}: {
  item: Recommendation | null;
  onSaved: (saved: Recommendation) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(item?.name ?? "");
  const [subtitle, setSubtitle] = useState(item?.subtitle ?? "");
  const [category, setCategory] = useState<string>(item?.category ?? RECOMMENDATION_CATEGORIES[0]);
  const [destination, setDestination] = useState(item?.destination ?? "");
  const [rating, setRating] = useState(String(item?.rating ?? 4.5));
  const [reviewCount, setReviewCount] = useState(String(item?.reviewCount ?? 0));
  const [status, setStatus] = useState<RecommendationStatus>(item?.status ?? "Draft");
  const [imageUrl, setImageUrl] = useState(item?.imageUrl ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const ratingValue = Number(rating);
    const reviewValue = Number(reviewCount);

    if (!name.trim() || !destination.trim()) {
      setError("Name and destination are required.");
      return;
    }

    if (!Number.isFinite(ratingValue) || ratingValue < 0 || ratingValue > 5) {
      setError("Rating must be between 0 and 5.");
      return;
    }

    if (!Number.isInteger(reviewValue) || reviewValue < 0) {
      setError("Review count must be a whole number, 0 or more.");
      return;
    }

    const input: RecommendationInput = {
      name: name.trim(),
      subtitle: subtitle.trim(),
      category,
      destination: destination.trim(),
      rating: Math.round(ratingValue * 10) / 10,
      reviewCount: reviewValue,
      status,
      imageUrl: imageUrl.trim() || null,
    };

    setSaving(true);
    setError(null);

    try {
      const saved = item
        ? await updateRecommendation(item.id, input)
        : await createRecommendation(input);
      onSaved(saved);
    } catch (err) {
      setError(recommendationErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const field =
    "w-full rounded-lg border border-[#1B3428] bg-[#0b1511] px-3 py-2 text-sm text-[#d9e5de] outline-none focus:border-[#7cd9a6]";
  const label = "mb-1 block text-xs font-semibold text-[#bec9bf]";

  return (
    <form
      onSubmit={submit}
      className="grid gap-4 rounded-xl border border-[#1B3428] bg-[#06100C] p-5 md:grid-cols-2 xl:grid-cols-3"
    >
      <h2 className="text-base font-bold text-[#d9e5de] md:col-span-2 xl:col-span-3">
        {item ? "Edit recommendation" : "New recommendation"}
      </h2>

      <label>
        <span className={label}>Name</span>
        <input className={field} value={name} onChange={(e) => setName(e.target.value)} maxLength={200} />
      </label>

      <label>
        <span className={label}>Subtitle</span>
        <input className={field} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} maxLength={300} />
      </label>

      <label>
        <span className={label}>Category</span>
        <select className={field} value={category} onChange={(e) => setCategory(e.target.value)}>
          {RECOMMENDATION_CATEGORIES.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>

      <label>
        <span className={label}>Destination</span>
        <input className={field} value={destination} onChange={(e) => setDestination(e.target.value)} maxLength={200} placeholder="Paris, France" />
      </label>

      <label>
        <span className={label}>Rating (0–5)</span>
        <input className={field} type="number" min={0} max={5} step={0.1} value={rating} onChange={(e) => setRating(e.target.value)} />
      </label>

      <label>
        <span className={label}>Review count</span>
        <input className={field} type="number" min={0} step={1} value={reviewCount} onChange={(e) => setReviewCount(e.target.value)} />
      </label>

      <label>
        <span className={label}>Status</span>
        <select className={field} value={status} onChange={(e) => setStatus(e.target.value as RecommendationStatus)}>
          <option value="Draft">Draft (hidden from users)</option>
          <option value="Published">Published (visible to users)</option>
        </select>
      </label>

      <label className="md:col-span-2 xl:col-span-3">
        <span className={label}>Image URL (https)</span>
        <input className={field} value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} maxLength={2048} placeholder="https://…" />
      </label>

      {error && (
        <p role="alert" className="text-sm text-red-300 md:col-span-2 xl:col-span-3">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2 md:col-span-2 xl:col-span-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-[#1B3428] px-4 py-2 text-sm font-semibold text-[#d9e5de] hover:border-[#7cd9a6]/50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[#7cd9a6] px-4 py-2 text-sm font-semibold text-[#06100C] disabled:opacity-50"
        >
          {saving ? "Saving…" : item ? "Save changes" : "Create"}
        </button>
      </div>
    </form>
  );
}
