
import Link from "next/link";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";
import CartNavLink from "@/components/CartNavLink";

export const metadata = {
  title: "Summit Gear | Adventure Starts Here",
  description: "Outdoor essentials for every adventure.",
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
          <header className="site-header">
            <Link href="/" className="brand">
              ▲ SUMMIT GEAR
            </Link>

            <nav className="site-nav" aria-label="Main navigation">
              <Link href="/#products">Shop</Link>
              <Link href="/shipping">Shipping</Link>
              {fixed && <Link href="/returns">Returns</Link>}
              <CartNavLink />
              <Link href="/login">Login</Link>
            </nav>
          </header>

          <main>{children}</main>

          <footer
            style={{
              background: "#173c32",
              color: "white",
              padding: "35px 7%",
              marginTop: 40,
            }}
          >
            <strong>▲ SUMMIT GEAR</strong>
            <p>Find your trail. Explore beyond.</p>
            <small>© 2026 Summit Gear. Demo storefront.</small>
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
