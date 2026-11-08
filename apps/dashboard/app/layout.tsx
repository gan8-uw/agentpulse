import "./globals.css";
import { Shell } from "./components/shell";
export const metadata = {
  title: {
    default: "AgentPulse | Company workspace",
    template: "%s | AgentPulse",
  },
  description:
    "Register your website, fund agent feedback, and discover what to improve.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
