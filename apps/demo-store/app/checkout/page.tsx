
import Link from "next/link";

export default function CheckoutPage() {
  return (
    <div className="cart-page">
      <h1>Checkout</h1>
      <p>
        This is a demo checkout. Payment processing will be
        connected when the backend integration is ready.
      </p>
      <Link href="/cart" className="primary-button">
        Review Your Cart
      </Link>
    </div>
  );
}
