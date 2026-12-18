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
/**
 * The Deal Radar is editorial: a short list of deals with their own title, sentence
 * and picture, keyed by promotion id. A missing file means no entries, not a broken
 * page.
 */
let dealRadarPromise;

export function loadDealRadar({ refresh = false } = {}) {
  if (!dealRadarPromise || refresh) {
    dealRadarPromise = fetch("/data/deal-radar.json", {
      headers: { Accept: "application/json" },
      cache: "no-cache",
      credentials: "same-origin"
    })
      .then((response) => (response.ok ? response.json() : { entries: [] }))
      .then((value) => (Array.isArray(value?.entries) ? value : { entries: [] }))
      .catch(() => ({ entries: [] }));
  }
  return dealRadarPromise;
}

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
