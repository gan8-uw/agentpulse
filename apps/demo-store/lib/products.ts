
export type Product = {
  id: string;
  name: string;
  price: number;
  blurb: string;
  description: string;
  category: string;
  specifications: string[];
  image: string;
};

export const products: Product[] = [
  {
    id: "trail-runner",
    name: "Trail Runner Shoes",
    price: 89,
    blurb: "Lightweight trail shoes built for adventure.",
    description:
      "Take on every trail with confidence. These lightweight trail running shoes provide excellent grip, comfort, and durability for outdoor adventures.",
    category: "Footwear",
    specifications: [
      "Lightweight construction",
      "High-traction rubber outsole",
      "Breathable upper material",
      "Cushioned midsole",
    ],
    image: "/products/trail-runner.jpg",
  },
  {
    id: "daypack-20",
    name: "Daypack 20L",
    price: 59,
    blurb: "Your perfect companion for everyday adventures.",
    description:
      "A versatile 20-liter backpack designed for hiking, travel, and everyday use. Lightweight, comfortable, and spacious enough for your essentials.",
    category: "Backpacks",
    specifications: [
      "20-liter capacity",
      "Adjustable shoulder straps",
      "Multiple storage compartments",
      "Durable outdoor fabric",
    ],
    image: "/products/daypack-20.jpg",
  },
  {
    id: "bottle-750",
    name: "Insulated Bottle 750ml",
    price: 29,
    blurb: "Stay hydrated wherever the trail takes you.",
    description:
      "A durable insulated stainless steel bottle designed to keep your drinks at the right temperature throughout your adventures.",
    category: "Accessories",
    specifications: [
      "750ml capacity",
      "Stainless steel construction",
      "Double-wall insulation",
      "Leak-resistant lid",
    ],
    image: "/products/bottle-750.jpg",
  },
  {
    id: "stormguard-jacket",
    name: "StormGuard Jacket",
    price: 119,
    blurb: "Weather protection for unpredictable adventures.",
    description:
      "Stay comfortable in changing outdoor conditions with this lightweight weather-resistant jacket designed for hiking and exploration.",
    category: "Apparel",
    specifications: [
      "Weather-resistant outer shell",
      "Adjustable hood",
      "Lightweight construction",
      "Zippered pockets",
    ],
    image: "/products/stormguard-jacket.jpg",
  },
  {
    id: "alpine-tent",
    name: "Alpine Tent",
    price: 199,
    blurb: "Your home away from home in the wilderness.",
    description:
      "A compact camping tent designed for outdoor adventures. Easy to carry and set up, providing shelter for your next camping trip.",
    category: "Camping",
    specifications: [
      "Two-person capacity",
      "Lightweight design",
      "Weather-resistant fabric",
      "Compact carrying bag",
    ],
    image: "/products/alpine-tent.jpg",
  },
  {
    id: "trailbeam-headlamp",
    name: "TrailBeam Headlamp",
    price: 39,
    blurb: "Light up every adventure after sunset.",
    description:
      "A comfortable LED headlamp designed for camping, hiking, and nighttime activities. Keep your hands free while exploring.",
    category: "Lighting",
    specifications: [
      "LED illumination",
      "Adjustable head strap",
      "Multiple brightness modes",
      "Lightweight design",
    ],
    image: "/products/trailbeam-headlamp.jpg",
  },
  {
    id: "trekking-poles",
    name: "Trekking Poles",
    price: 49,
    blurb: "Extra stability on every step of your journey.",
    description:
      "Durable trekking poles designed to improve stability and support during hiking adventures across varied terrain.",
    category: "Hiking",
    specifications: [
      "Adjustable length",
      "Comfortable ergonomic grips",
      "Lightweight construction",
      "Durable pole tips",
    ],
    image: "/products/trekking-poles.jpg",
  },
  {
    id: "cloudrest-pad",
    name: "CloudRest Sleeping Pad",
    price: 79,
    blurb: "Rest comfortably beneath the stars.",
    description:
      "A comfortable and portable sleeping pad designed for camping trips, backpacking, and outdoor overnight adventures.",
    category: "Camping",
    specifications: [
      "Compact portable design",
      "Cushioned sleeping surface",
      "Lightweight materials",
      "Easy storage",
    ],
    image: "/products/cloudrest-pad.jpg",
  },
];

export function getProduct(id: string): Product | undefined {
  return products.find((product) => product.id === id);
}
