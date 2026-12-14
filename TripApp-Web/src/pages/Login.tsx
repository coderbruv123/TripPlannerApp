import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plane } from "lucide-react";
import { getAuthErrorMessage, login } from "../api/auth";
import { persistAuth } from "../api/authUtils";
import { migrateGuestTripsToAccount, resetSavedTripsStore } from "../utils/tripStore";

type FieldErrors = { email?: string; password?: string };

function validate(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  const trimmedEmail = email.trim();
  if (!trimmedEmail) errors.email = "Email is required.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) errors.email = "Enter a valid email address.";
  if (!password) errors.password = "Password is required.";
  return errors;
}

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;

    const nextErrors = validate(email, password);
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setError("");
    setLoading(true);

    try {
      const result = await login({ email: email.trim(), password });
      if (!result.success || !result.data?.token) {
        setError(result.message || "Unable to sign in. Please try again.");
        return;
      }

      const data = result.data;

      // New session: clear any previous user's in-memory trip cache.
      resetSavedTripsStore();

      // Store JWT tokens + user info
      persistAuth({
        token: data.token,
        refreshToken: data.refreshToken,
        userId: data.userId,
        email: data.email,
        username: data.username,
        role: data.role,
      });

      // Move guest (localStorage) trips onto this account after signing in.
      try {
        await migrateGuestTripsToAccount();
      } catch (err) {
        console.error("Guest-trip migration failed:", err);
      }

      // Admins (Admin and SuperAdmin) go to the admin dashboard, everyone else home
      navigate(
        data.role === "Admin" || data.role === "SuperAdmin" ? "/admin/dashboard" : "/",
        { replace: true }
      );
    } catch (err: unknown) {
      console.error("Login failed:", err);
      setError(getAuthErrorMessage(err, "Unable to sign in. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-4">

      {/* Main Container */}
      <div className="w-full max-w-[1280px] overflow-hidden rounded-[40px] bg-surface shadow-card flex flex-col md:flex-row md:h-[700px]">

        {/* ================= LEFT : LOGIN FORM ================= */}
        <div className="w-full md:w-1/2 bg-canvas p-6 md:p-12 flex items-center">

          <div className="max-w-[400px] w-full mx-auto">

            {/* Brand */}
            <div className="flex items-center gap-2 mb-8">
              <Plane
                size={32}
                className="text-brand-strong"
              />

              <span className="text-2xl font-extrabold text-brand-strong">
                TripPlanner
              </span>
            </div>

            {/* Header */}
            <div className="mb-8">
              <h1 className="text-[32px] leading-[40px] font-bold tracking-tight text-ink">
                Welcome back
              </h1>

              <p className="mt-2 text-base leading-6 text-body">
                Sign in to continue planning your next adventure.
              </p>
            </div>


            {/* Login Form */}
            <form
              onSubmit={handleSubmit}
              className="flex flex-col gap-4"
              noValidate
            >

              {/* Error */}
              {error && (
                <div className="rounded-lg bg-danger-50 border border-danger/30 px-4 py-3 text-sm text-danger" role="alert">
                  {error}
                </div>
              )}

              {/* Email */}
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="email"
                  className="text-xs font-medium text-ink"
                >
                  Email Address
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  placeholder="Enter your email"
                  required
                  disabled={loading}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? "email-error" : undefined}
                  className="w-full bg-transparent border border-line focus:border-brand focus:ring-1 focus:ring-brand rounded-lg px-4 py-3 text-sm text-ink placeholder:text-faint outline-none transition disabled:opacity-50"
                />
                {fieldErrors.email && (
                  <p id="email-error" className="text-xs text-danger" role="alert">{fieldErrors.email}</p>
                )}
              </div>

              {/* Password */}
              <div className="flex flex-col gap-1">

                <label
                  htmlFor="password"
                  className="text-xs font-medium text-ink"
                >
                  Password
                </label>

                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  placeholder="Enter your password"
                  required
                  disabled={loading}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? "password-error" : undefined}
                  className="w-full bg-transparent border border-line focus:border-brand focus:ring-1 focus:ring-brand rounded-lg px-4 py-3 text-sm text-ink placeholder:text-faint outline-none transition disabled:opacity-50"
                />
                {fieldErrors.password && (
                  <p id="password-error" className="text-xs text-danger" role="alert">{fieldErrors.password}</p>
                )}
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-navy hover:opacity-90 dark:bg-brand-50 disabled:opacity-50 disabled:cursor-not-allowed text-white dark:text-brand-ink font-semibold py-3 rounded-full transition mt-2 shadow-md"
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>

            </form>

            {/* Sign Up */}
            <div className="mt-8 text-center">
              <p className="text-sm text-body">
                Don't have an account?{" "}

                <Link
                  to="/register"
                  className="text-brand-strong font-semibold hover:underline"
                >
                  Sign up
                </Link>
              </p>
            </div>

          </div>
        </div>

        {/* ================= RIGHT : IMAGE ================= */}
        <div className="hidden md:block md:w-1/2 relative bg-[#0b1c30]">
          <img
            src="https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1400&q=80"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#071621]/85 via-[#071621]/25 to-[#071621]/10" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#071621]/20 to-transparent" />

          <div className="absolute bottom-12 left-12 right-12 text-white">
            <p className="mb-3 inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/90 backdrop-blur">
              Your next trip
            </p>
            <blockquote className="text-2xl font-bold leading-tight tracking-[-0.02em] md:text-3xl">
              Adventure awaits. Plan perfectly.
            </blockquote>
            <p className="mt-3 max-w-sm text-sm leading-6 text-white/80">
              Organize routes, budgets, and itineraries in one place.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
