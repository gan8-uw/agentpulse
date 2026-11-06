import { products } from "@/lib/products";

export default function Home() {
  return (
    <>
      <h1>Gear for day hikes</h1>
      <ul>
        {products.map((p) => (
          <li key={p.id}><a href={`/products/${p.id}`}>{p.name}</a> · ${p.price}</li>
        ))}
      </ul>
    </>
  );
}
