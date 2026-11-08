import "./globals.css";
import { Shell } from "./components/shell";
export const metadata = {
  title: {
    default: "PayOFF | AI feedback that pays off",
    template: "%s | PayOFF",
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
