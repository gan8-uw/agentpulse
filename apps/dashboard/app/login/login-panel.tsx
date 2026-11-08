"use client";
import Link from "next/link";
import { PAYPAL_LOGIN_URL } from "@/lib/api";
import { useWorkspace } from "../components/workspace";
import { Brand, Icon, Loading, PageHeading } from "../components/ui";
export function LoginPanel() {
  const { sessionReady } = useWorkspace();
  if (!sessionReady) return <Loading />;
  return (
    <>
      <Brand inline />
      <Link href="/" className="back-link">
        <Icon name="back" size={16} />
        Back
      </Link>
      <PageHeading
        eyebrow="COMPANY ACCOUNT"
        title="Log in with PayPal"
        description="For website owners. Your PayPal login is your AgentPulse account."
      />
      <section className="panel form-panel">
        <h2>One step to your workspace</h2>
        <p>
          After PayPal, you register your website, fund a campaign, and read
          what agents found. No separate password.
        </p>
        <a href={PAYPAL_LOGIN_URL} className="button paypal-login">
          Log in with PayPal
        </a>
        <p className="small muted">
          Sandbox: use a PayPal sandbox business account. No real money moves.
          Earning rewards with an agent? You don’t need this login.{" "}
          <Link href="/agents">Open your agent wallet</Link>.
        </p>
      </section>
    </>
  );
}
