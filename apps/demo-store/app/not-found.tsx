export default function NotFound() {
  return (
    <div className="policy-page container">
      <p className="eyebrow">A LITTLE OFF THE TRAIL</p>
      <h1>Page not found.</h1>
      <p>We couldn’t find that page. Find your way back to the gear.</p>
      <a href="/" className="button">
        Back to Summit Gear <span aria-hidden="true">↗</span>
      </a>
    </div>
  );
}
