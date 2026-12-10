import { useEffect, useState } from "react";
import { Link, Navigate, Outlet } from "react-router-dom";
import { RefreshCw, ShieldX, WifiOff } from "lucide-react";
import { isAxiosError } from "axios";
import { getMe } from "../api/auth";
import { clearAuth, getUserEmail, getUserName, isLoggedIn } from "../api/authUtils";
import { emitLogout } from "../utils/authEvents";

type Status = "checking" | "allowed" | "denied" | "unauthenticated" | "unreachable";

function isAdminRole(role: string | undefined | null): boolean {
  return role === "Admin" || role === "SuperAdmin";
}

export default function AdminRoute() {
  const [status, setStatus] = useState<Status>(() => (isLoggedIn() ? "checking" : "unauthenticated"));
  const [role, setRole] = useState<string>("User");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isLoggedIn()) {
      return;
    }

    let cancelled = false;

    getMe()
      .then((me) => {
        if (cancelled) return;
        const serverRole = me.role ?? "User";
        setRole(serverRole);

        // Trust the server; keep local storage in sync.
        localStorage.setItem("role", serverRole);
        if (me.email) localStorage.setItem("userEmail", me.email);
        if (me.username) localStorage.setItem("userName", me.username);
        const userId = me.id ?? me.userId;
        if (userId) localStorage.setItem("userId", userId);

        setStatus(isAdminRole(serverRole) ? "allowed" : "denied");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (isAxiosError(error) && error.response?.status === 401) {
          clearAuth();
          emitLogout();
          setStatus("unauthenticated");
          return;
        }
        // Network/5xx: don't trust stale local role; ask to retry.
        if (isLoggedIn()) setStatus("unreachable");
        else setStatus("unauthenticated");
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (status === "checking") {
    return (
      <div className="min-h-screen bg-page-bg px-4 py-16 text-ink">
        <div className="mx-auto flex max-w-md flex-col items-center rounded-[24px] border border-line bg-surface p-8 text-center shadow-[var(--shadow-card)]">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-line border-t-brand" aria-hidden="true" />
          <p className="mt-4 text-[14px] font-semibold text-ink">Checking admin access...</p>
          <p className="mt-1 text-[12.5px] text-muted">Verifying your account role.</p>
        </div>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return <Navigate to="/login" replace />;
  }

  if (status === "unreachable") {
    return (
      <div className="min-h-screen bg-page-bg px-4 py-16 text-ink">
        <div className="mx-auto max-w-md rounded-[24px] border border-line bg-surface p-8 text-center shadow-[var(--shadow-card)]">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-amber-700">
            <WifiOff className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold tracking-[-0.02em] text-ink">Can&apos;t verify admin access</h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
            We couldn&apos;t confirm your role because the server is unreachable. Your session is still saved.
          </p>
          <button
            type="button"
            onClick={() => { setStatus("checking"); setAttempt((n) => n + 1); }}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-brand-strong"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (status === "denied") {
    return (
      <div className="min-h-screen bg-page-bg px-4 py-16 text-ink">
        <div className="mx-auto max-w-lg rounded-[24px] border border-line bg-surface p-8 text-center shadow-[var(--shadow-card)]">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-danger-50 text-danger">
            <ShieldX className="h-7 w-7" />
          </div>
          <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.08em] text-danger">Access denied</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-[-0.02em] text-ink">Admin access required</h1>
          <p className="mt-3 text-[14px] leading-relaxed text-muted">
            You are signed in as <span className="font-semibold text-ink">{getUserName() || getUserEmail() || "this account"}</span> ({role}). This area is only available to Admin or SuperAdmin accounts.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link to="/" className="rounded-lg bg-brand px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-brand-strong">
              Go to app
            </Link>
            <Link to="/profile" className="rounded-lg border border-line px-4 py-2.5 text-[13px] font-semibold text-body hover:bg-canvas">
              View profile
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
