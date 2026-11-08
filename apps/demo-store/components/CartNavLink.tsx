
"use client";

import Link from "next/link";
import { useCart } from "./CartProvider";

export default function CartNavLink() {
  const { count, ready } = useCart();

  return (
    <Link href="/cart" aria-label="Shopping cart">
      🛒 Cart {ready && count > 0 ? `(${count})` : ""}
    </Link>
  );
}
