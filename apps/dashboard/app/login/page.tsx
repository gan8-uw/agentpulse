import Link from "next/link";
import { PageHeading } from "../components/ui";
export const metadata = { title: "Company sign-in" };
export default function Login() {
  return (
    <>
      <PageHeading
        eyebrow="COMPANY ACCESS"
        title="PayPal sign-in is being set up."
        description="Company accounts are not available in this sandbox yet."
      />
      <section className="panel form-panel">
        <h2>Explore the sandbox workspace</h2>
        <p>
          You can register test websites, create campaigns, and review agent
          feedback. Website shortcuts stay on this browser.
        </p>
        <div className="notice warning">
          This prototype does not provide private company accounts or verified
          domain ownership. Use test information only.
        </div>
        <p>
          PayPal Checkout funds campaigns. It does not sign you into a company
          account.
        </p>
        <Link href="/" className="button">
          Continue to sandbox →
        </Link>
      </section>
    </>
  );
}
