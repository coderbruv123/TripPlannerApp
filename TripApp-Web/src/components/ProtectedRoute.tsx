import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { isAxiosError } from "axios";
import { RefreshCw, WifiOff } from "lucide-react";
import { getMe } from "../api/auth";
import { clearAuth, getUserEmail, getUserName, isLoggedIn, persistAuth } from "../api/authUtils";
import { emitLogout } from "../utils/authEvents";

type AuthStatus = "checking" | "authenticated" | "unauthenticated" | "unreachable";

function isConfirmedAuthFailure(error: unknown): boolean {
  if (!isAxiosError(error)) return false;
  return error.response?.status === 401;
}

export default function ProtectedRoute() {
  const [status, setStatus] = useState<AuthStatus>(() => (isLoggedIn() ? "checking" : "unauthenticated"));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isLoggedIn()) {
      return;
    }

    let cancelled = false;

    getMe()
      .then((me) => {
        if (cancelled) return;
        // Keep local session fields in sync with server truth.
        persistAuth({
          token: localStorage.getItem("token") ?? "",
          refreshToken: localStorage.getItem("refreshToken") ?? undefined,
          role: me.role,
          email: me.email || getUserEmail(),
          username: me.username || getUserName(),
          userId: me.id ?? me.userId ?? localStorage.getItem("userId") ?? undefined,
        });
        setStatus("authenticated");
      })
      .catch((error: unknown) => {
        if (cancelled) return;

        if (isConfirmedAuthFailure(error)) {
          clearAuth();
          emitLogout();
          setStatus("unauthenticated");
          return;
        }

        // Network/timeout/5xx: keep session and let the user retry.
        if (isLoggedIn()) {
          setStatus("unreachable");
        } else {
          setStatus("unauthenticated");
        }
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
          <p className="mt-4 text-[14px] font-semibold text-ink">Checking your session...</p>
          <p className="mt-1 text-[12.5px] text-muted">This will only take a moment.</p>
        </div>
      </div>
    );
  }

  if (status === "unreachable") {
    return (
      <div className="min-h-screen bg-page-bg px-4 py-16 text-ink">
        <div className="mx-auto max-w-md rounded-[24px] border border-line bg-surface p-8 text-center shadow-[var(--shadow-card)]">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-amber-700">
            <WifiOff className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold tracking-[-0.02em] text-ink">Can&apos;t reach the server</h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
            Your session is still saved on this device. Check your connection and try again.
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

  if (status === "unauthenticated") {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
