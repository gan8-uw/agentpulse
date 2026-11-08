"use client";
import Link from "next/link";
// Route error boundary: a render error shows this instead of a blank page.
export default function RouteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="panel empty" role="alert">
      <h1>Something went wrong on this page</h1>
      <p>Your data is safe. Try again, or go back to the start.</p>
      <div className="actions">
        <button className="button" type="button" onClick={reset}>
          Try again
        </button>
        <Link className="button secondary" href="/">
          Home
        </Link>
      </div>
    </section>
  );
}
