import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <div className="sec">
      <div className="wrap narrow" style={{ textAlign: "center", paddingTop: 40, paddingBottom: 40 }}>
        <p className="eyebrow">404</p>
        <h1>Page not found</h1>
        <p className="muted">The page you’re looking for doesn’t exist or has been moved.</p>
        <div className="row" style={{ justifyContent: "center" }}>
          <Link className="btn" href="/">Go to Home</Link>
          <Link className="btn o" href="/request-a-quote">Request a Quote</Link>
        </div>
      </div>
    </div>
  );
}
