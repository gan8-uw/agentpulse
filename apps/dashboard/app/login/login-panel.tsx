"use client";
import Link from "next/link";
import { PAYPAL_LOGIN_URL } from "@/lib/api";
import { useWorkspace } from "../components/workspace";
import { Loading, PageHeading } from "../components/ui";
export function LoginPanel() {
  const { company, sessionReady, signOut } = useWorkspace();
  if (!sessionReady) return <Loading />;
  if (company)
    return (
      <>
        <PageHeading
          eyebrow="COMPANY ACCESS"
          title={`Signed in as ${company.name || company.email}`}
          description="Websites you register now belong to this PayPal account."
        />
        <section className="panel form-panel">
          <p>
            PayPal account: <strong>{company.email || "email not shared"}</strong>
          </p>
          <div className="actions">
            <Link href="/" className="button">
              Go to workspace →
            </Link>
            <button className="button secondary" onClick={() => signOut()}>
              Sign out
            </button>
          </div>
        </section>
      </>
    );
  return (
    <>
      <PageHeading
        eyebrow="COMPANY ACCESS"
        title="Sign in with PayPal"
        description="Use the PayPal account your company uses to fund campaigns."
      />
      <section className="panel form-panel">
        <h2>One account for funding and access</h2>
        <p>
          Your websites, campaigns and agent feedback are saved to your company
          and are only visible when you are signed in.
        </p>
        <a href={PAYPAL_LOGIN_URL} className="button paypal-login">
          Log in with PayPal
        </a>
        <p className="small muted">
          Sandbox: sign in with a PayPal sandbox business account. No real money
          moves.
        </p>
        <div className="notice">
          Just exploring? You can{" "}
          <Link href="/">continue without signing in</Link>. Websites you
          register then stay on this browser only.
        </div>
      </section>
    </>
  );
}
