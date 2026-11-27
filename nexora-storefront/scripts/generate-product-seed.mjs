import { writeFile } from "node:fs/promises";
import { products } from "../client/src/data/products.js";

const quote = (value) => `'${String(value ?? "").replaceAll("'", "''")}'`;
const rows = products.map((product) => {
  const values = [
    product.id,
    quote(product.slug || product.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")),
    quote(product.name),
    quote(product.category),
    quote(product.description),
    product.price,
    product.oldPrice || product.price,
    product.badge ? quote(product.badge) : "NULL",
    product.stock ?? 20,
    quote(product.image),
    quote(JSON.stringify(product.colors || [])),
    quote(JSON.stringify(product.specs || [])),
  ];
  return `(${values.join(", ")})`;
});

const sql = `INSERT INTO products (id, slug, name, category, description, price, compareAtPrice, badge, stock, image, colorsJson, specsJson, isActive) VALUES\n${rows.join(",\n")}\nON DUPLICATE KEY UPDATE slug=VALUES(slug), name=VALUES(name), category=VALUES(category), description=VALUES(description), price=VALUES(price), compareAtPrice=VALUES(compareAtPrice), badge=VALUES(badge), stock=VALUES(stock), image=VALUES(image), colorsJson=VALUES(colorsJson), specsJson=VALUES(specsJson), isActive=VALUES(isActive);\n`;
await writeFile("drizzle/seed-products.sql", sql);
console.log(`Generated ${products.length} catalog rows.`);
