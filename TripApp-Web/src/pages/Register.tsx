import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plane } from "lucide-react";
import { getAuthErrorMessage, register } from "../api/auth";

type FieldErrors = { fullName?: string; email?: string; password?: string; confirmPassword?: string };

function validate(fullName: string, email: string, password: string, confirmPassword: string): FieldErrors {
  const errors: FieldErrors = {};
  const trimmedName = fullName.trim();
  const trimmedEmail = email.trim();
  if (!trimmedName) errors.fullName = "Full name is required.";
  else if (trimmedName.length < 2) errors.fullName = "Name must be at least 2 characters.";
  if (!trimmedEmail) errors.email = "Email is required.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) errors.email = "Enter a valid email address.";
  if (!password) errors.password = "Password is required.";
  else if (password.length < 6) errors.password = "Password must be at least 6 characters.";
  if (!confirmPassword) errors.confirmPassword = "Please confirm your password.";
  else if (password !== confirmPassword) errors.confirmPassword = "Passwords do not match.";
  return errors;
}

export default function Register() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;

    const nextErrors = validate(fullName, email, password, confirmPassword);
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setError("");
    setLoading(true);

    try {
      const result = await register({
        username: fullName.trim(),
        email: email.trim(),
        password,
      });

      if (!result.success) {
        setError(result.message || "Unable to create account. Please try again.");
        return;
      }

      navigate("/login", { replace: true });
    } catch (err: unknown) {
      console.error("Registration failed:", err);
      setError(getAuthErrorMessage(err, "Unable to create account. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-4">

      {/* Main Container */}
      <div className="w-full max-w-[1280px] overflow-hidden rounded-[40px] bg-surface shadow-card flex flex-col md:flex-row md:min-h-[700px]">

        {/* ================= LEFT : IMAGE ================= */}
        <div className="hidden md:block md:w-1/2 relative bg-[#dce9ff]">

          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage:
                "url('https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1200&q=80')",
            }}
          />

          <div className="absolute inset-0 bg-gradient-to-t from-[#071621]/85 via-[#071621]/25 to-[#071621]/10" />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#071621]/20" />

          <div className="absolute bottom-12 left-10 right-10 text-white">
            <p className="mb-3 inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/90 backdrop-blur">
              Start planning
            </p>
            <h2 className="text-3xl font-bold leading-tight tracking-[-0.02em] md:text-4xl">
              Discover your next adventure.
            </h2>

            <p className="mt-4 max-w-md text-sm leading-6 text-white/80">
              Plan destinations, explore routes, manage your trips,
              and organize your next journey with TripPlanner.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <div className="flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm backdrop-blur-sm">
                ✓ Smart trip planning
              </div>
              <div className="flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm backdrop-blur-sm">
                ✓ Explore destinations
              </div>
            </div>
          </div>
        </div>

        {/* ================= RIGHT : SIGN UP ================= */}
        <div className="w-full md:w-1/2 flex flex-col justify-center p-6 md:p-12 lg:p-16">

          <div className="max-w-[440px] w-full mx-auto">

            {/* Brand */}
            <div className="flex items-center gap-2 mb-10">

              <Plane
                size={30}
                className="text-brand-strong"
              />

              <span className="text-2xl font-extrabold text-brand-strong">
                TripPlanner
              </span>

            </div>

            {/* Header */}
            <div className="mb-8">

              <h1 className="text-[32px] leading-[40px] font-bold tracking-tight text-ink">
                Create an account
              </h1>

              <p className="mt-2 text-base leading-6 text-body">
                Enter your details to start planning your next adventure.
              </p>

            </div>

            {/* Signup Form */}
            <form
              onSubmit={handleSubmit}
              className="flex flex-col gap-5"
              noValidate
            >
              {/* Error */}
              {error && (
                <div className="rounded-full border border-danger/30 bg-danger-50 px-5 py-3 text-sm text-danger" role="alert">
                  {error}
                </div>
              )}


              {/* Full Name */}
              <div>

                <label
                  htmlFor="fullName"
                  className="block text-sm font-semibold text-ink mb-2"
                >
                  Full Name
                </label>

                <input
                  id="fullName"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: undefined }));
                  }}
                  placeholder="Enter your full name"
                  required
                  disabled={loading}
                  aria-invalid={Boolean(fieldErrors.fullName)}
                  aria-describedby={fieldErrors.fullName ? "fullName-error" : undefined}
                  className="w-full bg-transparent border border-line rounded-full py-3 px-5 text-sm text-ink placeholder:text-faint focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none transition disabled:opacity-50"
                />
                {fieldErrors.fullName && <p id="fullName-error" className="mt-1 text-xs text-danger" role="alert">{fieldErrors.fullName}</p>}

              </div>

              {/* Email */}
              <div>

                <label
                  htmlFor="email"
                  className="block text-sm font-semibold text-ink mb-2"
                >
                  Email
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                  }}
                  placeholder="Enter your email"
                  required
                  disabled={loading}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? "email-error" : undefined}
                  className="w-full bg-transparent border border-line rounded-full py-3 px-5 text-sm text-ink placeholder:text-faint focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none transition disabled:opacity-50"
                />
                {fieldErrors.email && <p id="email-error" className="mt-1 text-xs text-danger" role="alert">{fieldErrors.email}</p>}

              </div>

              {/* Password */}
              <div>

                <label
                  htmlFor="password"
                  className="block text-sm font-semibold text-ink mb-2"
                >
                  Password
                </label>

                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                  }}
                  placeholder="Create a password"
                  required
                  minLength={6}
                  disabled={loading}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? "password-error" : undefined}
                  className="w-full bg-transparent border border-line rounded-full py-3 px-5 text-sm text-ink placeholder:text-faint focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none transition disabled:opacity-50"
                />
                {fieldErrors.password && <p id="password-error" className="mt-1 text-xs text-danger" role="alert">{fieldErrors.password}</p>}

              </div>

              {/* Confirm Password */}
              <div>

                <label
                  htmlFor="confirmPassword"
                  className="block text-sm font-semibold text-ink mb-2"
                >
                  Confirm Password
                </label>

                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (fieldErrors.confirmPassword) setFieldErrors((p) => ({ ...p, confirmPassword: undefined }));
                  }}
                  placeholder="Re-enter your password"
                  required
                  disabled={loading}
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  aria-describedby={fieldErrors.confirmPassword ? "confirmPassword-error" : undefined}
                  className="w-full bg-transparent border border-line rounded-full py-3 px-5 text-sm text-ink placeholder:text-faint focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none transition disabled:opacity-50"
                />
                {fieldErrors.confirmPassword && <p id="confirmPassword-error" className="mt-1 text-xs text-danger" role="alert">{fieldErrors.confirmPassword}</p>}

              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-brand-strong hover:bg-brand dark:bg-brand-50 dark:hover:bg-brand-100 dark:text-brand-ink disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-full transition-colors shadow-sm mt-2"
              >
                {loading ? "Creating Account..." : "Create Account"}
              </button>

            </form>

            {/* Login */}
            <p className="mt-8 text-center text-sm text-body">

              Already have an account?{" "}

              <Link
                to="/login"
                className="text-brand-strong font-semibold hover:underline"
              >
                Log in
              </Link>

            </p>

          </div>

        </div>

      </div>
    </div>
  );
}
