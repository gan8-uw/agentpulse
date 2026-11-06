import { notFound } from "next/navigation";
import { products } from "@/lib/products";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = products.find((x) => x.id === id);
  if (!p) notFound();
  return (
    <>
      <h1>{p.name}</h1>
      <p>${p.price}</p>
      <p>{p.blurb}</p>
      {/* TODO (Shamika): schema.org Product JSON-LD; planted gap = no returns policy link */}
    </>
  );
}
