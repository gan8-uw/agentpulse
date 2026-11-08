import assert from "node:assert/strict";

// Run against a running production build; no browser or extra packages needed.
const base = new URL(process.argv[2] ?? "http://localhost:3001");
const fixed = process.argv.includes("--fixed");
const get = async (path, status = 200) => {
  const response = await fetch(new URL(path, base));
  assert.equal(response.status, status, `${path}: HTTP status`);
  return response.text();
};
const checkPolicy = (html, path) => {
  if (fixed) {
    assert.match(html, /href="\/returns"/, `${path}: policy link`);
  } else {
    // Next includes the requested route name in its navigation payload even for a 404.
    // Inspect content and JSON-LD, excluding framework scripts.
    const content = html.replace(
      /<script(?![^>]*type="application\/ld\+json")[^>]*>[\s\S]*?<\/script>/gi,
      "",
    );
    assert.doesNotMatch(
      content,
      /returns|refund|restocking|MerchantReturnPolicy/i,
      `${path}: planted gap must not leak`,
    );
    assert.doesNotMatch(
      html,
      /30 calendar days|return authorization|restocking/i,
      `${path}: no hidden policy text`,
    );
  }
};

const home = await get("/");
checkPolicy(home, "/");
const paths = [
  ...new Set(
    [...home.matchAll(/href="(\/products\/[^"?#]+)"/g)].map(
      (match) => match[1],
    ),
  ),
];
assert.ok(
  paths.length >= 6 && paths.length <= 8,
  "six to eight products in server HTML",
);
for (const path of paths) {
  const html = await get(path);
  checkPolicy(html, path);
  const match = html.match(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
  );
  assert.ok(match, `${path}: JSON-LD in server HTML`);
  const product = JSON.parse(match[1]);
  assert.equal(product["@context"], "https://schema.org");
  assert.equal(product["@type"], "Product");
  assert.equal(product.offers.priceCurrency, "USD");
  assert.ok(Number(product.offers.price) > 0);
  assert.ok(
    html.includes(`$${product.offers.price}`),
    `${path}: visible and structured price agree`,
  );
  assert.ok(
    html.includes(product.name),
    `${path}: visible and structured name agree`,
  );
  assert.ok(
    product.additionalProperty.length >= 4,
    `${path}: meaningful specifications`,
  );
}
checkPolicy(await get("/shipping"), "/shipping");
const policy = await get("/returns", fixed ? 200 : 404);
checkPolicy(policy, "/returns");
if (fixed) {
  for (const detail of [
    "30 calendar days",
    "unused",
    "$5.95",
    "5 business days",
    "order confirmation email",
  ]) {
    assert.ok(policy.includes(detail), `policy includes ${detail}`);
  }
}
await get("/products/not-a-product", 404);
await get("/not-a-page", 404);
console.log(
  `PASS: ${paths.length} product pages, JSON-LD, shipping, 404s, and DEMO_FIXED=${fixed ? "1" : "off"}.`,
);
