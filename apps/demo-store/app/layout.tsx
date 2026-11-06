export const metadata = { title: "Summit Gear", description: "Outdoor gear for day hikes" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui", maxWidth: 880, margin: "0 auto", padding: 24 }}>
        <header><a href="/">Summit Gear</a> · <a href="/shipping">Shipping</a></header>
        <main>{children}</main>
      </body>
    </html>
  );
}
