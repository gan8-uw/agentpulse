"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { setSession } from "@/lib/session";
import { Brand, ErrorNotice, Icon, Loading, PageHeading } from "../../components/ui";
const MESSAGES: Record<string, string> = {
  cancelled: "PayPal sign-in was cancelled.",
  login_expired: "That sign-in link expired. Please try again.",
  paypal_login_failed:
    "PayPal could not complete the sign-in. Check the sandbox account and try again.",
};
// PayPal -> backend /auth/paypal/callback -> here, with #session=<token> or #error=<code>.
export default function LoginCallback() {
  const router = useRouter();
  const [error, setError] = useState("");
  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    history.replaceState(null, "", window.location.pathname); // drop the token from the address bar
    const token = params.get("session");
    if (token && /^[A-Za-z0-9_-]{20,100}$/.test(token)) {
      setSession(token);
      router.replace("/overview");
      return;
    }
    setError(
      MESSAGES[params.get("error") ?? ""] ?? "Sign-in did not complete.",
    );
  }, [router]);
  if (!error) return <Loading />;
  return (
    <>
      <Brand inline />
      <Link href="/" className="back-link">
        <Icon name="back" size={16} />
        Back
      </Link>
      <PageHeading
        eyebrow="COMPANY ACCESS"
        title="Sign-in did not finish"
        description="Nothing was saved. You can try again."
      />
      <section className="panel form-panel">
        <ErrorNotice message={error} />
        <Link href="/login" className="button">
          Try again
        </Link>
      </section>
    </>
  );
}
