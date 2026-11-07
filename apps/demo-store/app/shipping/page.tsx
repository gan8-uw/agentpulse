export const metadata = {
  title: "Shipping",
  description: "US shipping rates and delivery times for Summit Gear.",
};

export default function Shipping() {
  return (
    <article className="policy-page container">
      <p className="eyebrow">FROM OUR DOOR TO YOUR NEXT TRAIL</p>
      <h1>Shipping, made simple.</h1>
      <p className="policy-intro">
        A little planning. A lot more time outside.
      </p>
      <h2>US shipping</h2>
      <p>
        Standard shipping is free on orders over $50. Orders of $50 or less ship
        for $5.95. All amounts are in USD.
      </p>
      <h2>Dispatch and delivery</h2>
      <p>
        Orders ship within 2 business days. Standard delivery takes another 3–5
        business days after dispatch, for a total of 5–7 business days from
        placing your order. Business days are Monday through Friday, excluding
        US public holidays.
      </p>
      <h2>Where we ship</h2>
      <p>
        We ship to the 50 United States and Washington, DC. International
        shipping and expedited delivery are not available.
      </p>
      <h2>Tracking your gear</h2>
      <p>
        A tracking link is sent by email after dispatch. Weather and carrier
        delays may affect the delivery estimate.
      </p>
      <a className="text-link" href="/#gear">
        ← Explore the gear
      </a>
    </article>
  );
}
