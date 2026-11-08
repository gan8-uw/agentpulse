
import Link from "next/link";
import { notFound } from "next/navigation";
import { products } from "@/lib/products";
import ProductActions from "@/components/ProductActions";
import Image from "next/image";
export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = products.find((p) => p.id === id);

  if (!product) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    category: product.category,
    sku: product.id,
    offers: {
      "@type": "Offer",
      price: product.price,
      priceCurrency: "USD",
    },
  };

  return (
    <div className="product-detail">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <Link href="/#products" className="back-link">
        ← Back to all products
      </Link>

      <div className="product-detail-grid">
        <div className="product-detail-image">
        <Image
         src={product.image}
          alt={product.name}
          width={700}
          height={700}
          className="product-photo"
        />
      </div>

        <div className="product-detail-content">
          <span className="eyebrow">
            {product.category.toUpperCase()}
          </span>

          <h1>{product.name}</h1>
          <p className="detail-price">
            ${product.price.toFixed(2)}
          </p>
          <p className="detail-blurb">{product.blurb}</p>
          <p className="detail-description">
            {product.description}
            <ProductActions product={product} />
          </p>

          <h2>Specifications</h2>
          <ul className="specifications">
            {product.specifications.map((spec) => (
              <li key={spec}>{spec}</li>
            ))}
          </ul>

          <Link href="/shipping" className="shipping-link">
            View shipping information →
          </Link>
        </div>
      </div>
    </div>
  );
}
