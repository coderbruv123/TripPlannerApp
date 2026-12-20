import { useEffect, useState } from "react";
import {
  Users,
  UserCheck,
  Shield,
  Database,
  Server,
  MapPinned,
  Bookmark,
  Trash2,
  RefreshCw,
  KeyRound,
  Clock3,
} from "lucide-react";
import {
  clearHotelCache,
  deleteAdminSavedTrip,
  getAdminSavedTrips,
  getSystemOverview,
  type AdminSavedTrip,
  type AdminSystemOverview,
} from "../../api/admin";

function StatCard({
  label,
  value,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string | number;
  icon: typeof Users;
  tone?: "default" | "good" | "warn";
}) {
  const toneClass =
    tone === "good"
      ? "text-[#7CD9A6]"
      : tone === "warn"
      ? "text-[#FFB4AB]"
      : "text-[#D9E5DE]";

  return (
    <div className="group rounded-xl border border-[#1B3428] bg-[#0B1511] p-5 transition-colors hover:bg-[#11231B]">
      <div className="mb-4 flex items-start justify-between">
        <Icon size={20} className="text-[#7CD9A6]/70 transition-colors group-hover:text-[#7CD9A6]" />
      </div>
      <div className={`text-3xl font-bold ${toneClass}`}>{value}</div>
      <div className="mt-1 text-sm font-semibold text-[#BEC9BF]">{label}</div>
    </div>
  );
}

function StatusPill({ ok, okText, badText }: { ok: boolean; okText: string; badText: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${
        ok
          ? "bg-[#153225] text-[#7CD9A6] border border-[#24513D]"
          : "bg-[#3A1717] text-[#FFB4AB] border border-[#7A2E2E]"
      }`}
    >
      {ok ? okText : badText}
    </span>
  );
}

export default function AdminDashboardContent() {
  const [overview, setOverview] = useState<AdminSystemOverview | null>(null);
  const [savedTrips, setSavedTrips] = useState<AdminSavedTrip[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, trips] = await Promise.all([getSystemOverview(), getAdminSavedTrips(10)]);
      setOverview(data);
      setSavedTrips(trips);
    } catch {
      setError("Failed to load system overview.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void Promise.resolve().then(load);
  }, []);

  const onClearHotelCache = async () => {
    const confirmed = window.confirm("Clear all cached hotel search results?");
    if (!confirmed) return;
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const result = await clearHotelCache();
      if (result.success) {
        setNotice(result.message ?? "Hotel cache cleared.");
        await load();
      } else {
        setError(result.message ?? "Could not clear hotel cache.");
      }
    } catch {
      setError("Could not clear hotel cache.");
    } finally {
      setBusy(false);
    }
  };

  const onDeleteSavedTrip = async (id: string) => {
    const confirmed = window.confirm("Delete this saved trip? This cannot be undone.");
    if (!confirmed) return;
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const result = await deleteAdminSavedTrip(id);
      if (result.success) {
        setNotice(result.message ?? "Saved trip deleted.");
        await load();
      } else {
        setError(result.message ?? "Could not delete saved trip.");
      }
    } catch {
      setError("Could not delete saved trip.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-8 p-4 md:p-8">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#D9E5DE]">System Overview</h1>
          <p className="mt-2 text-base text-[#BEC9BF]">
            Monitor platform health, data, and admin actions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading || busy}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-[#1B3428] bg-[#0D1A15] px-4 py-2.5 text-sm font-semibold text-[#D9E5DE] transition hover:bg-[#11231B] disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </section>

      {notice && (
        <div className="rounded-lg border border-[#24513D] bg-[#112A20] px-4 py-3 text-sm text-[#A7EFC4]">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-[#7A2E2E] bg-[#3A1717] px-4 py-3 text-sm text-[#FFB4AB]">
          {error}
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Users" value={overview?.totalUsers ?? "—"} icon={Users} />
        <StatCard label="Active Users" value={overview?.activeUsers ?? "—"} icon={UserCheck} />
        <StatCard label="Admins" value={overview?.adminUsers ?? "—"} icon={Shield} />
        <StatCard label="New Users (Month)" value={overview?.newUsersThisMonth ?? "—"} icon={Clock3} />
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="rounded-xl border border-[#1B3428] bg-[#0B1511] p-6 xl:col-span-2">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#D9E5DE]">System Status</h2>
              <p className="mt-1 text-sm text-[#9EADA5]">Core service/config health signals.</p>
            </div>
            <Server size={20} className="text-[#7CD9A6]/70" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-[#1B3428] bg-[#0D1A15] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#D9E5DE]">Database</p>
                  <p className="mt-1 text-xs text-[#9EADA5]">SQLite connection check</p>
                </div>
                <StatusPill ok={overview?.databaseConnected ?? false} okText="Connected" badText="Unavailable" />
              </div>
            </div>

            <div className="rounded-lg border border-[#1B3428] bg-[#0D1A15] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#D9E5DE]">Geoapify API Key</p>
                  <p className="mt-1 text-xs text-[#9EADA5]">Primary hotel provider config</p>
                </div>
                <StatusPill ok={overview?.geoapifyConfigured ?? false} okText="Configured" badText="Missing" />
              </div>
            </div>

            <div className="rounded-lg border border-[#1B3428] bg-[#0D1A15] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#9EADA5]">Environment</p>
              <p className="mt-2 text-base font-semibold text-[#D9E5DE]">{overview?.environment ?? "—"}</p>
            </div>

            <div className="rounded-lg border border-[#1B3428] bg-[#0D1A15] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#9EADA5]">Server Time (UTC)</p>
              <p className="mt-2 text-base font-semibold text-[#D9E5DE]">
                {overview ? new Date(overview.serverTimeUtc).toLocaleString() : "—"}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#1B3428] bg-[#0B1511] p-6">
          <div className="mb-5 flex items-center gap-2">
            <KeyRound size={18} className="text-[#7CD9A6]/80" />
            <h2 className="text-lg font-bold text-[#D9E5DE]">System Actions</h2>
          </div>
          <p className="text-sm text-[#9EADA5]">
            Manage cached hotel search data. Use this after provider/config changes or to force fresh lookups.
          </p>

          <div className="mt-5 rounded-lg border border-[#1B3428] bg-[#0D1A15] p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#D9E5DE]">Hotel Search Cache</p>
                <p className="mt-1 text-xs text-[#9EADA5]">
                  {overview ? `${overview.hotelCacheEntries} cached entr${overview.hotelCacheEntries === 1 ? "y" : "ies"}` : "Loading..."}
                </p>
              </div>
              <Database size={18} className="text-[#7CD9A6]/70" />
            </div>
            <button
              type="button"
              onClick={() => void onClearHotelCache()}
              disabled={busy || loading}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#7A2E2E] bg-[#2A1414] px-4 py-2.5 text-sm font-semibold text-[#FFB4AB] transition hover:bg-[#3A1717] disabled:opacity-50"
            >
              <Trash2 size={15} />
              {busy ? "Clearing..." : "Clear Hotel Cache"}
            </button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Saved Trips" value={overview?.savedTrips ?? "—"} icon={Bookmark} />
        <StatCard label="Recommendations" value={overview?.recommendations ?? "—"} icon={MapPinned} />
        <StatCard label="Hotel Cache Entries" value={overview?.hotelCacheEntries ?? "—"} icon={Database} />
        <StatCard label="Refresh Tokens" value={overview?.refreshTokens ?? "—"} icon={KeyRound} />
      </section>

      <section className="rounded-xl border border-[#1B3428] bg-[#0B1511] p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#D9E5DE]">Recent Saved Trips</h2>
            <p className="mt-1 text-sm text-[#9EADA5]">Latest trips saved by users (admin view).</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1B3428] text-[12px] uppercase text-[#bec9bf]">
                <th className="py-3 pr-4 font-semibold">Title</th>
                <th className="py-3 pr-4 font-semibold">Destination</th>
                <th className="py-3 pr-4 font-semibold">User</th>
                <th className="py-3 pr-4 font-semibold">Updated</th>
                <th className="py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1B3428]">
              {loading && savedTrips.length === 0 ? (
                <tr><td colSpan={5} className="py-8 text-center text-sm text-[#9EADA5]">Loading saved trips...</td></tr>
              ) : savedTrips.length === 0 ? (
                <tr><td colSpan={5} className="py-8 text-center text-sm text-[#9EADA5]">No saved trips found.</td></tr>
              ) : (
                savedTrips.map((trip) => (
                  <tr key={trip.id} className="text-sm">
                    <td className="py-3 pr-4 font-medium text-[#D9E5DE]">{trip.title || "Untitled trip"}</td>
                    <td className="py-3 pr-4 text-[#BEC9BF]">{[trip.destinationName, trip.destinationCountry].filter(Boolean).join(", ") || "—"}</td>
                    <td className="py-3 pr-4 text-[#BEC9BF]">
                      <div>{trip.username || "Unknown"}</div>
                      <div className="text-[11px] text-[#9EADA5]">{trip.email}</div>
                    </td>
                    <td className="py-3 pr-4 text-[#BEC9BF]">{new Date(trip.updatedAt).toLocaleString()}</td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void onDeleteSavedTrip(trip.id)}
                        disabled={busy}
                        className="rounded-md border border-[#7A2E2E] bg-[#2A1414] px-3 py-1.5 text-[12px] font-semibold text-[#FFB4AB] hover:bg-[#3A1717] disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-[#1B3428] bg-[#0B1511] p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#D9E5DE]">Recent Users</h2>
            <p className="mt-1 text-sm text-[#9EADA5]">Latest registered accounts.</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1B3428] text-[12px] uppercase text-[#bec9bf]">
                <th className="py-3 pr-4 font-semibold">User</th>
                <th className="py-3 pr-4 font-semibold">Email</th>
                <th className="py-3 pr-4 font-semibold">Role</th>
                <th className="py-3 pr-4 font-semibold">Status</th>
                <th className="py-3 font-semibold">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1B3428]">
              {loading && !overview ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-[#9EADA5]">Loading system overview...</td>
                </tr>
              ) : (overview?.recentUsers?.length ?? 0) === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-[#9EADA5]">No users found.</td>
                </tr>
              ) : (
                overview!.recentUsers.map((user) => (
                  <tr key={user.id} className="text-sm">
                    <td className="py-3 pr-4 font-medium text-[#D9E5DE]">{user.username}</td>
                    <td className="py-3 pr-4 text-[#BEC9BF]">{user.email}</td>
                    <td className="py-3 pr-4 text-[#BEC9BF]">{user.role}</td>
                    <td className="py-3 pr-4">
                      <span className={user.isActive ? "text-[#7CD9A6]" : "text-[#FFB4AB]"}>
                        {user.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="py-3 text-[#BEC9BF]">{new Date(user.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
