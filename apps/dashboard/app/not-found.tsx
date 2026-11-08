import Link from "next/link";
export default function NotFound() {
  return (
    <section className="panel empty">
      <h1>Page not found</h1>
      <p>This page is not part of the company workspace.</p>
      <Link className="button" href="/">
        Back to overview
      </Link>
    </section>
  );
}
