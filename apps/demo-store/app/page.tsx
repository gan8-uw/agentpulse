import Image from "next/image";
import Link from "next/link";
import { formatPrice, products } from "@/lib/products";
import { ProductArt } from "./components/product-art";
import ProductActions from "@/components/ProductActions";

export default function Home() {
  return (
    <>
      <section className="hero container" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow">EVERYDAY GEAR. OUT-THERE DAYS.</p>
          <h1 id="hero-title">
            Take the
            <br />
            long way <em>home.</em>
          </h1>
          <p className="hero-description">
            Good gear. Fresh air. No grand plan needed.
            <br /> Thoughtful essentials for wherever the trail takes you.
          </p>
          <a className="button" href="#gear">
            Find your trail essentials <span aria-hidden="true">↗</span>
          </a>
          <p className="hero-footnote">Pack light. Step outside.</p>
        </div>
        <div className="landscape">
          <svg
            viewBox="0 0 600 640"
            role="img"
            aria-label="Illustration of a winding trail through forested mountains at sunrise"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <linearGradient id="sky" x2="0" y2="1">
                <stop stopColor="#DAD5B9" />
                <stop offset="1" stopColor="#F1D9AA" />
              </linearGradient>
            </defs>
            <path fill="url(#sky)" d="M0 0h600v640H0z" />
            <circle cx="415" cy="143" r="58" fill="#FAEBC4" />
            <path
              d="m-60 386 219-244 110 125 97-99 288 236v236H-60Z"
              fill="#A4AE94"
            />
            <path d="m106 201 53-59 59 68-49-18-20 18-20-16Z" fill="#E4DFC7" />
            <path
              d="m-20 422 133-142 80 70 103-103 139 161 89-87 112 117v202H-20Z"
              fill="#758B71"
            />
            <path d="M0 414q110-79 232 24t368-40v242H0Z" fill="#405F4A" />
            <path d="M0 526q130-119 271-10t329-5v129H0Z" fill="#264B3B" />
            <path
              d="M267 640q136-88 46-129t-54-58q48-32 54-55-12 30-39 51-21 13 40 40 115 52 20 151Z"
              fill="#C9B98C"
            />
            <g fill="#1E4034">
              <path d="m58 326-38 118h25l-39 88h104l-39-88h25ZM503 360l-30 95h20l-32 68h85l-31-68h19Z" />
              <path d="M54 472h9v117h-9Zm446 19h8v91h-8Z" />
            </g>
            <g fill="#D4C29C">
              <path d="m356 557 4-23 7-5 7 5 5 23Z" />
              <circle cx="367" cy="522" r="6" />
            </g>
            <path
              d="m362 557-5 21m16-21 5 21m-22-37-10 21"
              stroke="#E3D6B6"
              strokeWidth="4"
            />
          </svg>
          <div className="landscape-label">
            <span>THE EVERYDAY ADVENTURE COLLECTION</span>
            <span aria-hidden="true">↗</span>
          </div>
        </div>
      </section>
      <div className="trail-strip container">
        <span>Built for day hikes</span>
        <span>Details you can count on</span>
        <span>Ready for the scenic route</span>
      </div>
      <section
        id="gear"
        className="catalog container"
        aria-labelledby="gear-title"
      >
        <div className="section-heading">
          <div>
            <p className="eyebrow">A SMALL KIT. A BIG OUTSIDE.</p>
            <h2 id="gear-title">Your next adventure starts here.</h2>
          </div>
          <span>{products.length} trail essentials</span>
        </div>
        <div className="product-grid">
          {products.map((p, index) => (
            <article className="product-card" key={p.id}>
              <Link href={`/products/${p.id}`}>
                <div className="product-image">
                  <span className="product-number">
                    0{index + 1} / SUMMIT ESSENTIALS
                  </span>
                  {p.image ? (
                    <div className="product-image-container">
                      <Image
                        src={p.image}
                        alt={p.name}
                        width={500}
                        height={500}
                        className="product-photo"
                      />
                    </div>
                  ) : (
                    <ProductArt id={p.id} />
                  )}
                  <span className="product-arrow" aria-hidden="true">
                    ↗
                  </span>
                </div>
              </Link>
              <div className="product-category">{p.category}</div>
              <div className="product-heading">
                <h3>
                  <Link href={`/products/${p.id}`}>{p.name}</Link>
                </h3>
                <span>{formatPrice(p.price)}</span>
              </div>
              <p className="product-color">{p.color}</p>
              <ProductActions product={p} />
            </article>
          ))}
        </div>
      </section>
      <section className="field-note container">
        <p className="eyebrow">A NOTE FROM SUMMIT</p>
        <h2>
          You don’t have to go far
          <br /> to feel a world away.
        </h2>
        <p>
          A morning loop. A favorite lookout. Coffee with a view.
          <br /> We believe the best adventures are the ones you actually take.
        </p>
        <a href="/shipping" className="text-link">
          Get ready to head out <span aria-hidden="true">↗</span>
        </a>
      </section>
    </>
  );
}
