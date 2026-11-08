import Link from "next/link";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";
import CartNavLink from "@/components/CartNavLink";

export const dynamic = "force-dynamic";
export const metadata = {
  title: {
    default: "Summit Gear | Take the long way home",
    template: "%s | Summit Gear",
  },
  description:
    "Thoughtful outdoor essentials for day hikes, early starts, and the long way home.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const fixed = process.env.DEMO_FIXED === "1";

  return (
    <html lang="en">
      <body>
        <CartProvider>
          <a className="skip-link" href="#main">
            Skip to content
          </a>
          <div className="announcement">
            A little further. A little freer.{" "}
            <span>Free US shipping on orders over $50.</span>
          </div>
          <header className="site-header container">
            <Link className="brand" href="/" aria-label="Summit Gear home">
              <svg viewBox="0 0 40 36" aria-hidden="true">
                <path
                  d="m2 31 13-24 8 14 6-10 10 20H2Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                />
                <path
                  d="m11 15 4 4 4-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                />
              </svg>
              SUMMIT<span>GEAR</span>
            </Link>
            <nav aria-label="Main navigation">
              <Link href="/#gear">Explore gear</Link>
              <Link href="/shipping">Shipping</Link>
              {fixed && <Link href="/returns">Returns</Link>}
              <CartNavLink />
              <Link href="/login">Login</Link>
            </nav>
            <span className="header-note">Made for the outside.</span>
          </header>
          <main id="main">{children}</main>
          <footer className="site-footer">
            <div className="container footer-inner">
              <div>
                <Link className="footer-brand" href="/">
                  SUMMIT GEAR
                </Link>
                <p>Less rush. More ridgeline.</p>
              </div>
              <nav aria-label="Footer navigation">
                <Link href="/#gear">Explore gear</Link>
                <Link href="/shipping">Shipping</Link>
                {fixed && <Link href="/returns">Returns</Link>}
              </nav>
              <p className="demo-note">
                An AgentPulse demo store.
                <br />
                Catalog for demonstration; purchases are unavailable.
              </p>
            </div>
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
