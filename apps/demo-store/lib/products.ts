export type Product = {
  id: string;
  name: string;
  price: number;
  blurb: string;
  category: string;
  color: string;
  material: string;
  specs: Record<string, string>;
  image?: string;
};

export const formatPrice = (price: number) => `$${price.toFixed(2)}`;

export const products: Product[] = [
  {
    id: "trail-runner",
    name: "Trail Runner Shoes",
    price: 89,
    category: "Footwear",
    color: "Moss / sand",
    material: "Recycled mesh upper, rubber outsole",
    blurb:
      "Light on your feet, steady on the trail. Breathable mesh and a cushioned midsole keep day hikes comfortable, with a grippy outsole for loose ground.",
    specs: {
      Weight: "280 g per shoe (US 9)",
      Sizes: "US 6–12, whole sizes",
      Traction: "4 mm rubber lugs",
      Drop: "6 mm",
      "Weather protection": "Breathable; not waterproof",
    },
    image: "/products/trail-runner.jpg",
  },
  {
    id: "daypack-20",
    name: "Daypack 20L",
    price: 59,
    category: "Packs",
    color: "Forest green",
    material: "Recycled 210D ripstop nylon",
    blurb:
      "Room for the essentials, without the extra weight. A water-resistant daypack with two bottle pockets, a padded back panel, and a sleeve for a 13-inch laptop.",
    specs: {
      Capacity: "20 liters",
      Weight: "540 g",
      Dimensions: "46 × 27 × 18 cm",
      Fit: "Adjustable shoulder and sternum straps",
      "Weather protection": "Water-resistant; not waterproof",
    },
    image: "/products/daypack-20.jpg",
  },
  {
    id: "bottle-750",
    name: "Insulated Bottle 750ml",
    price: 29,
    category: "Hydration",
    color: "Terracotta",
    material: "18/8 stainless steel, BPA-free lid",
    blurb:
      "A cold sip at the summit. Double-wall vacuum insulation keeps drinks cold for up to 24 hours or hot for up to 12, with a leakproof screw-top lid.",
    specs: {
      Capacity: "750 ml",
      Weight: "340 g",
      Dimensions: "28 × 8 cm",
      Insulation: "24 hours cold / 12 hours hot",
      Care: "Hand wash; not microwave safe",
    },
    image: "/products/bottle-750.jpg",
  },
  {
    id: "ridge-shell",
    name: "Ridge Rain Shell",
    price: 119,
    category: "Layers",
    color: "Ochre",
    material: "Recycled polyester with a polyurethane membrane",
    blurb:
      "For the forecast that changes halfway up. A lightweight rain shell with fully taped seams, an adjustable hood, and zipped hand pockets.",
    specs: {
      Weight: "310 g (medium)",
      Sizes: "Unisex XS–XL",
      Waterproofing: "10,000 mm hydrostatic head",
      Breathability: "10,000 g/m²/24h",
      Fit: "Regular; room for a light midlayer",
    },
    image: "/products/stormguard-jacket.jpg",
  },
  {
    id: "trek-poles",
    name: "Switchback Trekking Poles",
    price: 69,
    category: "Trail essentials",
    color: "Slate / ochre",
    material: "7075 aluminum shafts, cork grips",
    blurb:
      "A little support for the long way down. Adjustable trekking poles with comfortable cork grips, lever locks, and interchangeable rubber tips.",
    specs: {
      Weight: "480 g per pair",
      Length: "Adjustable from 65 to 135 cm",
      "Packed length": "65 cm",
      Includes: "Two poles, rubber tips, and trekking baskets",
      Locks: "External lever locks",
    },
    image: "/products/trekking-poles.jpg",
  },
  {
    id: "trail-cap",
    name: "Five-Panel Trail Cap",
    price: 24,
    category: "Accessories",
    color: "Sand / forest",
    material: "Quick-drying recycled nylon",
    blurb:
      "Shade for the switchbacks. A soft, packable cap with breathable side panels and an adjustable back strap that fits neatly into your pack.",
    specs: {
      Weight: "55 g",
      Fit: "Adjustable, 54–61 cm head circumference",
      Brim: "Flexible 7 cm brim",
      Care: "Hand wash cold; air dry",
    },
  },
  {
    id: "camp-mug",
    name: "Ridgeline Camp Mug",
    price: 18,
    category: "Camp essentials",
    color: "Cream / forest",
    material: "Enamel-coated steel",
    blurb:
      "For the first coffee and the last light. A sturdy enamel mug with a rolled rim and an easy-grip handle, ready for a quiet morning outdoors.",
    specs: {
      Capacity: "350 ml",
      Weight: "150 g",
      Dimensions: "8 × 9 cm, excluding handle",
      Care: "Hand wash; not microwave safe",
      Insulation: "Single wall; use care with hot drinks",
    },
  },
  {
    id: "merino-socks",
    name: "Merino Trail Socks",
    price: 22,
    category: "Accessories",
    color: "Heather / moss",
    material: "60% merino wool, 37% nylon, 3% elastane",
    blurb:
      "Small details, better miles. Cushioned heels and toes, a smooth toe seam, and a breathable merino blend make these crew socks an everyday trail staple.",
    specs: {
      Weight: "65 g per pair (medium)",
      Sizes: "S (US 4–6), M (US 7–9), L (US 10–12)",
      Height: "Crew",
      Includes: "One pair",
      Care: "Machine wash cold; air dry",
    },
  },
];

export function getProduct(id: string): Product | undefined {
  return products.find((product) => product.id === id);
}
