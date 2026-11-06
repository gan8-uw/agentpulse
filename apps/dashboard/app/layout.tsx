export const metadata = { title: "AgentPulse", description: "Get paid AI-agent feedback on your site" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui", maxWidth: 1100, margin: "0 auto", padding: 24 }}>
        <nav>
          <a href="/">AgentPulse</a> · <a href="/campaigns/new">New campaign</a> · <a href="/agents">For agents</a>
        </nav>
        <main>{children}</main>
      </body>
    </html>
  );
}
