import { readdirSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";

/**
 * Product images are a convention, not a database: a file in `assets/products/`
 * named after the review's record id is that product's image. Dropping a file is
 * the whole act of adding a picture, which is the point — the alternative is a
 * manifest that drifts from the folder.
 *
 * Alt text is written by the person who took the picture and lives in
 * `data/product-images.json`; when it is missing we fall back to the product name,
 * which is honest but bland. A picture with no alt is a picture a screen reader
 * cannot describe.
 */
const EXTENSIONS = [".webp", ".png", ".jpg", ".jpeg", ".avif"];

export function listProductImages(rootDirectory) {
  const directory = path.join(rootDirectory, "assets", "products");
  if (!existsSync(directory)) return new Map();

  const images = new Map();
  for (const name of readdirSync(directory)) {
    const extension = path.extname(name).toLowerCase();
    if (!EXTENSIONS.includes(extension)) continue;
    const recordId = path.basename(name, path.extname(name));
    images.set(recordId, {
      src: `/assets/products/${name}`,
      extension
    });
  }
  return images;
}

export function loadImageCopy(rootDirectory) {
  const file = path.join(rootDirectory, "data", "product-images.json");
  if (!existsSync(file)) return {};
  return JSON.parse(readFileSync(file, "utf8"));
}

/**
 * Review records name the product through the affiliate link they point at. The
 * deals page works in product ids from the start; the radar and the audit only
 * know record ids. This is the bridge between the two.
 */
export function recordProductIndex(rootDirectory) {
  const linksPath = path.join(rootDirectory, "data", "affiliate-links.json");
  const ledgerPath = path.join(rootDirectory, "data", "reviews.json");
  if (!existsSync(linksPath) || !existsSync(ledgerPath)) return new Map();

  const links = JSON.parse(readFileSync(linksPath, "utf8"));
  const linkToProduct = new Map(links.map((link) => [link.id, link.productId]));
  const { reviews } = JSON.parse(readFileSync(ledgerPath, "utf8"));

  const index = new Map();
  for (const review of reviews) {
    const linkId = String(review.href ?? "").replace(/^\/go\//, "");
    const productId = linkToProduct.get(linkId);
    if (productId) index.set(review.recordId, productId);
  }
  return index;
}

/** The figure markup, used by the radar and the audit so a card looks the same in both. */
export function imageFigure(recordId, { title, images, copy }) {
  const image = images.get(recordId);
  if (!image) return "";

  const entry = copy[recordId] ?? {};
  const alt = entry.alt ?? title ?? "";
  const credit = entry.credit ? `<figcaption>${escapeMarkup(entry.credit)}</figcaption>` : "";

  return `          <figure class="product-figure">
            <img src="${image.src}" alt="${escapeMarkup(alt)}" loading="lazy" decoding="async">
            ${credit}
          </figure>`;
}

export function escapeMarkup(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
