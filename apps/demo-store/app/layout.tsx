import "./globals.css";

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
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <div className="announcement">
          A little further. A little freer.{" "}
          <span>Free US shipping on orders over $50.</span>
        </div>
        <header className="site-header container">
          <a className="brand" href="/" aria-label="Summit Gear home">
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
          </a>
          <nav aria-label="Main navigation">
            <a href="/#gear">Explore gear</a>
            <a href="/shipping">Shipping</a>
            {process.env.DEMO_FIXED === "1" && <a href="/returns">Returns</a>}
          </nav>
          <span className="header-note">Made for the outside.</span>
        </header>
        <main id="main">{children}</main>
        <footer className="site-footer">
          <div className="container footer-inner">
            <div>
              <a className="footer-brand" href="/">
                SUMMIT GEAR
              </a>
              <p>Less rush. More ridgeline.</p>
            </div>
            <nav aria-label="Footer navigation">
              <a href="/#gear">Explore gear</a>
              <a href="/shipping">Shipping</a>
              {process.env.DEMO_FIXED === "1" && <a href="/returns">Returns</a>}
            </nav>
            <p className="demo-note">
              An AgentPulse demo store.
              <br />
              Catalog for demonstration; purchases are unavailable.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
