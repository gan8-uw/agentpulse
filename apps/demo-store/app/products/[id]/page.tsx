import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatPrice, products } from "@/lib/products";
import { ProductArt } from "@/app/components/product-art";
import ProductActions from "@/components/ProductActions";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const p = products.find((product) => product.id === id);
  return { title: p?.name ?? "Product not found", description: p?.blurb };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const p = products.find((x) => x.id === id);
  if (!p) notFound();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            name: p.name,
            description: p.blurb,
            sku: p.id,
            category: p.category,
            color: p.color,
            material: p.material,
            image: p.image,
            brand: { "@type": "Brand", name: "Summit Gear" },
            offers: {
              "@type": "Offer",
              price: p.price.toFixed(2),
              priceCurrency: "USD",
              itemCondition: "https://schema.org/NewCondition",
            },
            additionalProperty: Object.entries(p.specs).map(
              ([name, value]) => ({ "@type": "PropertyValue", name, value }),
            ),
          }).replace(/</g, "\\u003c"),
        }}
      />
      <div className="container product-page">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link href="/#gear">All gear</Link>
          <span aria-hidden="true">/</span>
          <span>{p.name}</span>
        </nav>
        <div className="product-detail">
          <div className="detail-art">
            {p.image ? (
              <div className="product-detail-image">
                <Image
                  src={p.image}
                  alt={p.name}
                  width={700}
                  height={700}
                  className="product-photo"
                />
              </div>
            ) : (
              <ProductArt id={p.id} />
            )}
            <span>SUMMIT GEAR / {p.category.toUpperCase()}</span>
          </div>
          <div className="detail-copy">
            <p className="eyebrow">{p.category}</p>
            <h1>{p.name}</h1>
            <p className="detail-price">
              {formatPrice(p.price)} <span>USD</span>
            </p>
            <p className="detail-description">{p.blurb}</p>
            <ProductActions product={p} />
            <dl className="specs">
              <div>
                <dt>Color</dt>
                <dd>{p.color}</dd>
              </div>
              <div>
                <dt>Material</dt>
                <dd>{p.material}</dd>
              </div>
              {Object.entries(p.specs).map(([name, value]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <div className="shipping-note">
              <strong>Ready for your next outing.</strong>
              <p>
                Ships within 2 business days. Delivery takes another 3–5
                business days within the US.
              </p>
              <p>
                {p.price > 50
                  ? "This item qualifies for free US shipping."
                  : "US shipping is $5.95. Free on orders over $50."}
              </p>
              <Link href="/shipping">Shipping details</Link>
              {process.env.DEMO_FIXED === "1" && (
                <>
                  {" "}
                  · <Link href="/returns">Returns policy</Link>
                </>
              )}
            </div>
            <p className="catalog-notice">
              Demo catalog — this item is not available to purchase.
            </p>
          </div>
        </div>
        <Link className="text-link back-link" href="/#gear">
          ← Explore all gear
        </Link>
      </div>
    </>
  );
}
