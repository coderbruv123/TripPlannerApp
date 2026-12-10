import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import FoxMascot from "../components/FoxMascot";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-page-bg text-ink">
      <Navbar />
      <main className="mx-auto flex max-w-[900px] flex-col items-center px-4 py-16 text-center sm:px-6 sm:py-24">
        <FoxMascot className="w-[180px] max-w-full sm:w-[220px]" />
        <p className="mt-6 text-[12px] font-bold uppercase tracking-[0.08em] text-brand">404</p>
        <h1 className="mt-2 text-[clamp(2rem,4vw,3rem)] font-extrabold tracking-[-0.03em] text-ink">Page not found</h1>
        <p className="mt-3 max-w-[48ch] text-[14px] leading-relaxed text-muted">
          The page you’re looking for doesn’t exist or may have moved.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link to="/" className="rounded-lg bg-brand px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-brand-strong">
            Go home
          </Link>
          <Link to="/stays" className="rounded-lg border border-line bg-surface px-4 py-2.5 text-[13px] font-semibold text-body hover:bg-canvas">
            Browse stays
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
