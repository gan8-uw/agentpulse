import { notFound } from "next/navigation";

export function generateMetadata() {
  return process.env.DEMO_FIXED === "1"
    ? {
        title: "Returns",
        description:
          "Summit Gear’s 30-day returns policy, eligibility, and refund timing.",
      }
    : { title: "Page not found" };
}

export default function Returns() {
  if (process.env.DEMO_FIXED !== "1") notFound();

  return (
    <article className="policy-page container">
      <p className="eyebrow">ROOM TO CHANGE YOUR PLANS</p>
      <h1>Returns, without the guesswork.</h1>
      <p className="policy-intro">
        Find the right gear for your kind of outside.
      </p>
      <h2>A 30-day window</h2>
      <p>
        Request a return within 30 calendar days of delivery. Items must be
        unused, unwashed, and in their original packaging with all tags
        attached. Trying on shoes indoors is fine; gear worn outdoors is not
        eligible.
      </p>
      <h2>How to start a return</h2>
      <p>
        Reply to your order confirmation email with your order number and the
        items you want to return. We send return authorization and a prepaid
        shipping label within 2 business days. Ship the items within 14 calendar
        days of authorization.
      </p>
      <h2>Return shipping and refunds</h2>
      <p>
        A $5.95 return shipping charge is deducted from your refund. Original
        shipping fees are not refundable. There is no restocking fee. For an
        incorrect or damaged item, we cover return shipping and refund the
        original shipping fee.
      </p>
      <p>
        After we receive and inspect the items, we issue the refund to your
        original payment method within 5 business days. Your payment provider
        may take another 3–5 business days to post it.
      </p>
      <h2>Need a different size?</h2>
      <p>
        We do not offer direct exchanges. Return the eligible item and place a
        new order for the size or color you want.
      </p>
      <a className="text-link" href="/#gear">
        ← Explore the gear
      </a>
    </article>
  );
}
