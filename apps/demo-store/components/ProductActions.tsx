
"use client";

import { useRouter } from "next/navigation";
import type { Product } from "@/lib/products";
import { useCart } from "./CartProvider";
import { useState } from "react";

export default function ProductActions({
  product,
}: {
  product: Product;
}) {
  const { addItem, ready } = useCart();
  const router = useRouter();
  const [added, setAdded] = useState(false);

  function handleAdd() {
    addItem(product);
    setAdded(true);
  }

  function handleBuyNow() {
    addItem(product);
    router.push("/checkout");
  }

  return (
    <div className="product-actions">
      <button
        className="cart-button"
        onClick={handleAdd}
        disabled={!ready}
      >
        {added ? "✓ Added to Cart" : "Add to Cart"}
      </button>

      <button
        className="buy-button"
        onClick={handleBuyNow}
        disabled={!ready}
      >
        Buy Now
      </button>
    </div>
  );
}
