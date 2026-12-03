const DATA_PATHS = Object.freeze({
  affiliatePrograms: "/data/affiliate-programs.json",
  affiliateLinks: "/data/affiliate-links.json",
  products: "/data/products.json",
  promotions: "/data/promotions.json"
});

let dataPromise;

async function fetchJson(path) {
  const response = await fetch(path, {
    headers: {
      Accept: "application/json"
    },
    cache: "no-cache",
    credentials: "same-origin"
  });

  if (!response.ok) {
    throw new Error(
      `Could not load ${path} (${response.status}).`
    );
  }

  const value = await response.json();
  if (!Array.isArray(value)) {
    throw new TypeError(`${path} must contain a JSON array.`);
  }

  return value;
}

export function loadAffiliateData({ refresh = false } = {}) {
  if (!dataPromise || refresh) {
    dataPromise = Promise.all(
      Object.entries(DATA_PATHS).map(async ([key, path]) => [
        key,
        await fetchJson(path)
      ])
    ).then((entries) => Object.fromEntries(entries));
  }

  return dataPromise;
}
/**
 * Product images are a separate object rather than an array, so they get their own
 * fetch. A missing file means no pictures, not a broken page: the deals shelf must
 * render exactly as it did before images existed.
 */
let imagesPromise;

export function loadProductImages({ refresh = false } = {}) {
  if (!imagesPromise || refresh) {
    imagesPromise = fetch("/data/product-images.json", {
      headers: { Accept: "application/json" },
      cache: "no-cache",
      credentials: "same-origin"
    })
      .then((response) => (response.ok ? response.json() : {}))
      .catch(() => ({}));
  }
  return imagesPromise;
}
