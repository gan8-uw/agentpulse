
import Link from "next/link";
import Image from "next/image";
import { products } from "@/lib/products";
import ProductActions from "@/components/ProductActions";

export default function HomePage() {
  return (
    <>
      {/* HERO SECTION */}
      <section className="hero">
        <div className="hero-content">
          <span className="eyebrow">
            BUILT FOR THE OUTDOORS
          </span>

          <h1>Adventure starts here.</h1>

          <p>
            Discover thoughtfully selected outdoor essentials
            for every trail, journey, and adventure.
          </p>

          <Link href="/#products" className="primary-button">
            Explore Collection
          </Link>
        </div>
      </section>

      {/* PRODUCTS SECTION */}
      <section className="collection" id="products">
        <div className="section-heading">
          <div>
            <span className="eyebrow">
              THE SUMMIT COLLECTION
            </span>
            <h2>Explore Our Gear</h2>
          </div>

          <p>Everything you need for your next adventure.</p>
        </div>

        <div className="product-grid">
          {products.map((product) => (
            <div className="product-card" key={product.id}>

              {/* PRODUCT IMAGE */}
              <Link href={`/products/${product.id}`}>
                <div className="product-image-container">
                  <Image
                    src={product.image}
                    alt={product.name}
                    width={500}
                    height={500}
                    className="product-photo"
                  />
                </div>
              </Link>

              {/* PRODUCT DETAILS */}
              <div className="product-info">
                <Link href={`/products/${product.id}`}>
                  <h3>{product.name}</h3>
                </Link>

                <p>{product.blurb}</p>

                <strong>
                  ${product.price.toFixed(2)}
                </strong>

                {/* CART BUTTONS */}
                <ProductActions product={product} />
              </div>

            </div>
          ))}
        </div>
      </section>
    </>
  );
}
