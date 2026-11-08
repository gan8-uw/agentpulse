
"use client";

import Link from "next/link";
import { products } from "@/lib/products";
import { useCart } from "@/components/CartProvider";

export default function CartPage() {
  const { items, removeItem, updateQuantity, ready } = useCart();

  const cartProducts = items.flatMap((item) => {
    const product = products.find((p) => p.id === item.id);
    return product ? [{ ...product, quantity: item.quantity }] : [];
  });

  const subtotal = cartProducts.reduce(
    (total, product) => total + product.price * product.quantity,
    0
  );

  if (!ready) {
    return <div className="cart-page"><p>Loading cart...</p></div>;
  }

  return (
    <div className="cart-page">
      <h1>Your Shopping Cart</h1>

      {cartProducts.length === 0 ? (
        <div className="empty-cart">
          <h2>Your cart is empty</h2>
          <p>Discover something for your next adventure.</p>
          <Link href="/#gear" className="primary-button">
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div>
            {cartProducts.map((product) => (
              <div className="cart-item" key={product.id}>
                {product.image ? (
                  <img
                    src={product.image}
                    alt={product.name}
                    className="cart-image"
                  />
                ) : (
                  <div className="cart-image" aria-hidden="true" />
                )}

                <div className="cart-item-info">
                  <Link href={`/products/${product.id}`}>
                    <h2>{product.name}</h2>
                  </Link>
                  <p>${product.price.toFixed(2)}</p>

                  <div className="quantity-controls">
                    <button
                      onClick={() =>
                        updateQuantity(product.id, product.quantity - 1)
                      }
                      aria-label={`Decrease ${product.name} quantity`}
                    >
                      −
                    </button>

                    <span>{product.quantity}</span>

                    <button
                      onClick={() =>
                        updateQuantity(product.id, product.quantity + 1)
                      }
                      aria-label={`Increase ${product.name} quantity`}
                    >
                      +
                    </button>
                  </div>

                  <button
                    className="remove-button"
                    onClick={() => removeItem(product.id)}
                  >
                    Remove
                  </button>
                </div>

                <strong>
                  ${(product.price * product.quantity).toFixed(2)}
                </strong>
              </div>
            ))}
          </div>

          <aside className="cart-summary">
            <h2>Order Summary</h2>
            <div className="summary-row">
              <span>Subtotal</span>
              <strong>${subtotal.toFixed(2)}</strong>
            </div>
            <p>Shipping and taxes calculated at checkout.</p>
            <Link href="/checkout" className="checkout-button">
              Proceed to Checkout →
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
