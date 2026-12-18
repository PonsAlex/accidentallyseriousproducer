export const PROMOTION_STATES = Object.freeze({
  UPCOMING: "UPCOMING",
  ACTIVE: "ACTIVE",
  EXPIRED: "EXPIRED",
  REVIEW_REQUIRED: "REVIEW_REQUIRED",
  UNAVAILABLE: "UNAVAILABLE"
});

export const PUBLICATION_STATUSES = Object.freeze([
  "approved",
  "published"
]);

export const AFFILIATE_DISCLOSURE = Object.freeze({
  full:
    "Transparency: this content may contain affiliate links. ASP may receive a commission if you buy through them, at no additional cost to you. That does not affect our assessment of the product.",
  short:
    "This is an affiliate link. ASP may receive a commission, at no additional cost to you."
});

export const AFFILIATE_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const ISO_WITH_TIMEZONE_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:\d{2})$/;

const PLACEHOLDER_PATTERN =
  /(?:AFFILIATE_URL_PLACEHOLDER|YOUR[_-]?(?:AFFILIATE[_-]?)?URL|REPLACE[_-]?ME|EXAMPLE[_-]?AFFILIATE)/i;

const STATE_PRIORITY = Object.freeze({
  [PROMOTION_STATES.ACTIVE]: 0,
  [PROMOTION_STATES.UPCOMING]: 1,
  [PROMOTION_STATES.EXPIRED]: 2,
  [PROMOTION_STATES.UNAVAILABLE]: 3,
  [PROMOTION_STATES.REVIEW_REQUIRED]: 4
});

export function isIsoDateTimeWithTimezone(value) {
  if (typeof value !== "string") {
    return false;
  }

  const match = ISO_WITH_TIMEZONE_PATTERN.exec(value);
  if (!match) {
    return false;
  }

  const [, year, month, day, hour, minute, second = "00", , offset] = match;
  const numericParts = [
    Number(year),
    Number(month),
    Number(day),
    Number(hour),
    Number(minute),
    Number(second)
  ];

  if (
    numericParts.some((part) => !Number.isInteger(part)) ||
    Number(month) < 1 ||
    Number(month) > 12 ||
    Number(day) < 1 ||
    Number(hour) > 23 ||
    Number(minute) > 59 ||
    Number(second) > 59
  ) {
    return false;
  }

  const daysInMonth = new Date(
    Date.UTC(Number(year), Number(month), 0)
  ).getUTCDate();
  if (Number(day) > daysInMonth) {
    return false;
  }

  if (offset !== "Z") {
    const [offsetHour, offsetMinute] = offset.slice(1).split(":").map(Number);
    if (
      offsetHour > 23 ||
      offsetMinute > 59 ||
      (offsetHour === 23 && offsetMinute > 59)
    ) {
      return false;
    }
  }

  return Number.isFinite(Date.parse(value));
}

export function parseIsoDateTime(value) {
  if (!isIsoDateTimeWithTimezone(value)) {
    return null;
  }

  return new Date(value);
}

export function isPlaceholderUrl(value) {
  return typeof value === "string" && PLACEHOLDER_PATTERN.test(value.trim());
}

export function isSafeHttpsUrl(value) {
  if (
    typeof value !== "string" ||
    value.trim() === "" ||
    isPlaceholderUrl(value)
  ) {
    return false;
  }

  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname.length > 0 &&
      url.username === "" &&
      url.password === ""
    );
  } catch {
    return false;
  }
}

export function resolveAffiliateDestination(link) {
  if (
    !link ||
    link.status !== "active" ||
    link.requiresReview === true
  ) {
    return null;
  }

  if (isSafeHttpsUrl(link.destinationUrl)) {
    return link.destinationUrl;
  }

  if (
    link.allowFallback === true &&
    isSafeHttpsUrl(link.fallbackUrl)
  ) {
    return link.fallbackUrl;
  }

  return null;
}

export function isAffiliateLinkUsable(link) {
  return resolveAffiliateDestination(link) !== null;
}

function parseCurrentDate(currentDate) {
  if (currentDate instanceof Date) {
    return Number.isFinite(currentDate.getTime()) ? currentDate : null;
  }

  if (typeof currentDate === "number") {
    const parsed = new Date(currentDate);
    return Number.isFinite(parsed.getTime()) ? parsed : null;
  }

  return parseIsoDateTime(currentDate);
}

export function getPromotionState(
  promotion,
  currentDate = new Date(),
  affiliateLink = null
) {
  if (!promotion || promotion.requiresReview === true) {
    return PROMOTION_STATES.REVIEW_REQUIRED;
  }

  const endsAt = parseIsoDateTime(promotion.endsAt);
  if (!endsAt) {
    return PROMOTION_STATES.REVIEW_REQUIRED;
  }

  let startsAt = null;
  if (promotion.startsAt !== null && promotion.startsAt !== undefined) {
    startsAt = parseIsoDateTime(promotion.startsAt);
    if (!startsAt) {
      return PROMOTION_STATES.REVIEW_REQUIRED;
    }
  }

  const now = parseCurrentDate(currentDate);
  if (!now) {
    return PROMOTION_STATES.REVIEW_REQUIRED;
  }

  if (
    !promotion.affiliateLinkId ||
    !affiliateLink ||
    !isAffiliateLinkUsable(affiliateLink)
  ) {
    return PROMOTION_STATES.UNAVAILABLE;
  }

  if (startsAt && now.getTime() < startsAt.getTime()) {
    return PROMOTION_STATES.UPCOMING;
  }

  if (now.getTime() <= endsAt.getTime()) {
    return PROMOTION_STATES.ACTIVE;
  }

  return PROMOTION_STATES.EXPIRED;
}

export function isPromotionPublic(promotion) {
  return (
    Boolean(promotion) &&
    PUBLICATION_STATUSES.includes(promotion.publicationStatus) &&
    promotion.requiresReview !== true
  );
}

export function formatIsoDatePt(value, { dateOnly = false } = {}) {
  const match = ISO_WITH_TIMEZONE_PATTERN.exec(value ?? "");
  if (!match || !isIsoDateTimeWithTimezone(value)) {
    return null;
  }

  const [, year, month, day, hour, minute, , , offset] = match;
  if (dateOnly) {
    return `${day}/${month}/${year}`;
  }

  const zone =
    offset === "Z"
      ? "UTC"
      : `UTC${offset.startsWith("-") ? "−" : "+"}${offset.slice(1)}`;

  return `${day}/${month}/${year} at ${hour}:${minute} (${zone})`;
}

export function formatMoney(value, currency) {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    typeof currency !== "string" ||
    !/^[A-Z]{3}$/.test(currency)
  ) {
    return null;
  }

  try {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency,
      minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
      maximumFractionDigits: 2
    }).format(value);
  } catch {
    return null;
  }
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderOfferStatus(state) {
  const labels = {
    [PROMOTION_STATES.ACTIVE]: "ACTIVE DEAL",
    [PROMOTION_STATES.UPCOMING]: "UPCOMING",
    [PROMOTION_STATES.EXPIRED]: "EXPIRED",
    [PROMOTION_STATES.REVIEW_REQUIRED]: "NEEDS REVIEW",
    [PROMOTION_STATES.UNAVAILABLE]: "OFFER UNAVAILABLE"
  };

  return `<span class="offer-status offer-status--${state.toLowerCase()}">${labels[state]}</span>`;
}

export function renderAffiliateDisclosure({ short = false } = {}) {
  const text = short
    ? AFFILIATE_DISCLOSURE.short
    : AFFILIATE_DISCLOSURE.full;

  return `
    <aside class="affiliate-disclosure${short ? " affiliate-disclosure--short" : ""}" role="note" aria-label="Affiliate link disclosure">
      <p>${escapeHtml(text)}</p>
    </aside>
  `.trim();
}

function renderActivePricing(promotion) {
  const promoPrice = formatMoney(
    promotion.promoPrice,
    promotion.currency
  );
  const regularPrice = formatMoney(
    promotion.regularPrice,
    promotion.currency
  );

  const hasDiscount =
    typeof promotion.discountPercent === "number" &&
    Number.isFinite(promotion.discountPercent) &&
    promotion.discountPercent > 0;

  if (!promoPrice && !regularPrice && !hasDiscount) {
    return "";
  }

  const priceParts = [];
  if (promotion.promoPrice === 0) {
    // A zero price is not a price of zero. "US$ 0" reads like a formatting bug; the
    // word is the fact. Checked before the formatted string, because formatMoney(0)
    // is a perfectly truthy "US$ 0,00" and would win the branch race.
    priceParts.push(`<strong class="offer-price">Free</strong>`);
  } else if (promoPrice) {
    // "From" is not a price, it is a qualifier on one. A brand sale covers a
    // catalogue, and the honest number to print is the cheapest entry rather than a
    // headline percentage that describes the whole shelf. The word has to be on the
    // card, in front of the number, or the number is a claim about one product.
    const fromPrefix =
      promotion.fromPrice === true
        ? `<span class="offer-price-from">from </span>`
        : "";
    priceParts.push(
      `${fromPrefix}<strong class="offer-price">${escapeHtml(promoPrice)}</strong>`
    );
  }

  if (regularPrice) {
    priceParts.push(
      promoPrice
        ? `<del class="offer-regular-price">${escapeHtml(regularPrice)}</del>`
        : `<span class="offer-regular-price">${escapeHtml(regularPrice)}</span>`
    );
  }

  if (hasDiscount) {
    priceParts.push(
      `<span class="offer-discount">${escapeHtml(promotion.discountPercent)}% OFF</span>`
    );
  }

  return `<div class="offer-pricing" aria-label="Deal price">${priceParts.join("")}</div>`;
}

function renderCoupon(promotion) {
  if (
    typeof promotion.couponCode !== "string" ||
    promotion.couponCode.trim() === ""
  ) {
    return "";
  }

  return `
    <p class="offer-coupon">
      Coupon: <code>${escapeHtml(promotion.couponCode.trim())}</code>
    </p>
  `.trim();
}

function renderOfferAction({ state, link, product }) {
  if (
    ![PROMOTION_STATES.ACTIVE, PROMOTION_STATES.EXPIRED].includes(state) ||
    !isAffiliateLinkUsable(link) ||
    !AFFILIATE_ID_PATTERN.test(link.id)
  ) {
    return "";
  }

  const label =
    state === PROMOTION_STATES.EXPIRED
      ? "View current price"
      : "View deal";
  const accessibleSuffix =
    product?.name ? ` for ${escapeHtml(product.name)}` : "";

  return `
    <a
      class="button ${state === PROMOTION_STATES.EXPIRED ? "button-secondary" : "button-primary"} offer-button"
      href="/go/${encodeURIComponent(link.id)}"
      target="_blank"
      rel="sponsored noopener noreferrer"
    >
      ${label}<span class="sr-only">${accessibleSuffix}</span>
    </a>
  `.trim();
}

function renderStateMessage({ state, promotion }) {
  const dateOnly = promotion.datePrecision === "calendar-day";
  const startsAt = formatIsoDatePt(promotion.startsAt, { dateOnly });
  const endsAt = formatIsoDatePt(promotion.endsAt, { dateOnly });
  const startsAtValue =
    dateOnly && typeof promotion.startsAt === "string"
      ? promotion.startsAt.slice(0, 10)
      : promotion.startsAt;
  const endsAtValue =
    dateOnly && typeof promotion.endsAt === "string"
      ? promotion.endsAt.slice(0, 10)
      : promotion.endsAt;

  switch (state) {
    case PROMOTION_STATES.ACTIVE:
      return endsAt
        ? `<p class="offer-date">Deal valid until <time datetime="${escapeHtml(endsAtValue)}">${escapeHtml(endsAt)}</time>.</p>`
        : "";
    case PROMOTION_STATES.EXPIRED:
      return endsAt
        ? `<p class="offer-date">Deal ended on <time datetime="${escapeHtml(endsAtValue)}">${escapeHtml(endsAt)}</time>.</p>`
        : "";
    case PROMOTION_STATES.UPCOMING:
      return startsAt
        ? `<p class="offer-date">Available from <time datetime="${escapeHtml(startsAtValue)}">${escapeHtml(startsAt)}</time>.</p>`
        : "";
    case PROMOTION_STATES.REVIEW_REQUIRED:
      return '<p class="offer-date">This deal is awaiting human review and has not been published.</p>';
    case PROMOTION_STATES.UNAVAILABLE:
      return '<p class="offer-date">No safe affiliate destination is available right now.</p>';
    default:
      return "";
  }
}

export function renderAffiliateOffer({
  promotion,
  product,
  affiliateLink,
  program = null,
  currentDate = new Date(),
  compact = false,
  showDisclosure = false,
  debug = false,
  image = null
}) {
  if (!promotion) {
    return debug
      ? '<p class="affiliate-config-error" role="status">REVIEW REQUIRED: promotion not found.</p>'
      : "";
  }

  let state = getPromotionState(
    promotion,
    currentDate,
    affiliateLink
  );

  if (!isPromotionPublic(promotion)) {
    state = PROMOTION_STATES.REVIEW_REQUIRED;
  }

  if (!product || !program || program.status !== "active") {
    state = PROMOTION_STATES.UNAVAILABLE;
  }

  if (state === PROMOTION_STATES.REVIEW_REQUIRED && !debug) {
    return "";
  }

  const productName = product?.name ?? "Unidentified product";
  const developer =
    typeof product?.developer === "string" && product.developer.trim() !== ""
      ? product.developer
      : null;

  const comparable = (value) => String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  const programme = typeof program?.name === "string" ? program.name : null;

  // Three cases, and they are not the same sentence:
  //   shop is not the maker      "Sonarworks SoundID"      — the brand travels with
  //                                                          the product, because the
  //                                                          partner is a distributor
  //   shelf, shop is the maker   "Spritz"                  — the heading says whose
  //   anywhere else              "Thenatan's Everything..." — nothing else says whose
  const insidePartnerShelf = promotion?.placement === "partner-shelf";
  const shopIsMaker = developer !== null && comparable(programme) === comparable(developer);

  let title = productName;
  if (developer !== null && !shopIsMaker) {
    title =
      comparable(developer) === comparable(productName)
        ? developer
        : `${developer} ${productName}`;
  } else if (developer !== null && shopIsMaker && !insidePartnerShelf) {
    title = `${developer}${/[sS]$/.test(developer) ? "'" : "'s"} ${productName}`;
  }

  // Where the offer actually lives. When the shop is the maker, saying it twice is
  // noise; when a store runs a promotion on someone else's plugin, the reader needs
  // to know the deal is at a shop and not at the developer's own site.
  const retailer =
    typeof program?.name === "string" && program.name.trim() !== "" ? program.name : null;
  const showRetailer =
    !insidePartnerShelf &&
    retailer !== null &&
    comparable(retailer) !== comparable(developer);

  const headline =
    typeof promotion.headline === "string" && promotion.headline.trim() !== ""
      ? promotion.headline
      : null;

  const pricing =
    state === PROMOTION_STATES.ACTIVE
      ? renderActivePricing(promotion)
      : "";
  const coupon =
    state === PROMOTION_STATES.ACTIVE
      ? renderCoupon(promotion)
      : "";
  const disclosure =
    showDisclosure &&
    [PROMOTION_STATES.ACTIVE, PROMOTION_STATES.EXPIRED].includes(state) &&
    isAffiliateLinkUsable(affiliateLink)
      ? renderAffiliateDisclosure({ short: true })
      : "";

  return `
    <article class="affiliate-offer${compact ? " affiliate-offer--compact" : ""}" data-promotion-state="${state}">
      ${image ? `<figure class="offer-figure"><img src="${escapeHtml(image.src)}" alt="${escapeHtml(image.alt ?? title)}" loading="lazy" decoding="async">${image.credit ? `<figcaption>${escapeHtml(image.credit)}</figcaption>` : ""}</figure>` : ""}
      <div class="offer-main">
        ${renderOfferStatus(state)}
        <div class="offer-heading">
          <h3>${escapeHtml(title)}</h3>
          ${showRetailer ? `<p class="offer-retailer">at ${escapeHtml(retailer)}</p>` : ""}
        </div>
        ${headline ? `<p class="offer-headline">${escapeHtml(headline)}</p>` : ""}
        ${pricing}
        ${coupon}
        ${renderStateMessage({ state, promotion })}
        ${disclosure}
      </div>
      <div class="offer-action">
        ${renderOfferAction({ state, link: affiliateLink, product })}
      </div>
    </article>
  `.trim();
}

  /**
   * The Deal Radar card: the same editorial card the monthly radar uses, minus the
   * verdict. A deal is the deal — what the reader needs is the price, the date and
   * one sentence saying what it is, not another opinion. Curated entries (title,
   * sentence, picture, link) live in data/deal-radar.json, keyed by promotion id.
   */
function dealRadarDate(value, dateOnly) {
    const parsed = parseIsoDateTime(value);
    if (!parsed) {
      return null;
    }
    try {
      return new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        ...(dateOnly ? {} : { hour: "2-digit", minute: "2-digit" })
      }).format(parsed);
    } catch {
      return null;
    }
  }

function offerCardTitle({ promotion, product, program }) {
    const productName = product?.name ?? "Unidentified product";
    const developer =
      typeof product?.developer === "string" && product.developer.trim() !== ""
        ? product.developer
        : null;
    const comparable = (value) => String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "");
    const programme = typeof program?.name === "string" ? program.name : null;
    const insidePartnerShelf = promotion?.placement === "partner-shelf";
    const shopIsMaker = developer !== null && comparable(programme) === comparable(developer);

    let title = productName;
    if (developer !== null && !shopIsMaker) {
      title =
        comparable(developer) === comparable(productName)
          ? developer
          : `${developer} ${productName}`;
    } else if (developer !== null && shopIsMaker && !insidePartnerShelf) {
      title = `${developer}${/[sS]$/.test(developer) ? "'" : "'s"} ${productName}`;
    }
    return title;
  }

export function renderDealRadarCard({
    promotion,
    product,
    affiliateLink,
    program = null,
    state,
    editorial = null
  }) {
    if (!promotion || state !== PROMOTION_STATES.ACTIVE) {
      return "";
    }

    const title = editorial?.title ?? offerCardTitle({ promotion, product, program });
    const body = editorial?.body ?? promotion.headline ?? "";
    const image = editorial?.image ?? null;
    const pricing = renderActivePricing(promotion);
    const endsLabel = dealRadarDate(
      promotion.endsAt,
      promotion.datePrecision === "calendar-day"
    );
    const link = editorial?.link;
    const readMore =
      link?.href
        ? `<a class="text-link" href="${escapeHtml(link.href)}">${escapeHtml(
            link.label ?? "Read more"
          )} →</a>`
        : "";

    return `
      <section class="product-review deal-radar-card" data-promotion-state="${state}">
        ${
          image
            ? `<figure class="product-figure">
          <img src="${escapeHtml(image.src)}" alt="${escapeHtml(image.alt ?? title)}" loading="lazy" decoding="async">
          ${image.credit ? `<figcaption>${escapeHtml(image.credit)}</figcaption>` : ""}
        </figure>`
            : ""
        }
        <div class="status-badge">Deal</div>
        <h2>${escapeHtml(title)}</h2>
        ${body ? `<p>${escapeHtml(body)}</p>` : ""}
        ${pricing}
        ${endsLabel ? `<p class="offer-window">Ends ${escapeHtml(endsLabel)}</p>` : ""}
        ${readMore}
        <div class="offer-action">
          ${renderOfferAction({ state, link: affiliateLink, product })}
        </div>
      </section>
    `.trim();
  }

export function buildAffiliateContext(
  promotion,
  data,
  currentDate = new Date()
) {
  const product = data.products.find(
    (entry) => entry.id === promotion?.productId
  );
  const affiliateLink = data.affiliateLinks.find(
    (entry) => entry.id === promotion?.affiliateLinkId
  );
  const program = data.affiliatePrograms.find(
    (entry) => entry.id === affiliateLink?.programId
  );

  let state = getPromotionState(
    promotion,
    currentDate,
    affiliateLink
  );

  if (!isPromotionPublic(promotion)) {
    state = PROMOTION_STATES.REVIEW_REQUIRED;
  }

  if (!product || !program || program.status !== "active") {
    state = PROMOTION_STATES.UNAVAILABLE;
  }

  return {
    promotion,
    product,
    affiliateLink,
    program,
    state
  };
}

export function selectPromotion(
  { promotionId = null, productId = null },
  data,
  currentDate = new Date(),
  { includeReview = false } = {}
) {
  if (promotionId) {
    const promotion = data.promotions.find(
      (entry) => entry.id === promotionId
    );
    return promotion
      ? buildAffiliateContext(promotion, data, currentDate)
      : null;
  }

  if (!productId) {
    return null;
  }

  const contexts = data.promotions
    .filter((entry) => entry.productId === productId)
    .map((entry) => buildAffiliateContext(entry, data, currentDate))
    .filter(
      (context) =>
        includeReview ||
        context.state !== PROMOTION_STATES.REVIEW_REQUIRED
    )
    .sort((left, right) => {
      const stateDifference =
        STATE_PRIORITY[left.state] - STATE_PRIORITY[right.state];
      if (stateDifference !== 0) {
        return stateDifference;
      }

      return String(left.promotion.endsAt).localeCompare(
        String(right.promotion.endsAt)
      );
    });

  return contexts[0] ?? null;
}

const PARTNER_CATEGORY_LABELS = Object.freeze({
  plugin: "Plugin",
  bundle: "Bundle",
  "sample-pack": "Sample pack",
  "preset-pack": "Preset pack",
  subscription: "Subscription",
  "music-download": "Download",
  "dj-service": "DJ service",
  course: "Course",
  other: "Product"
});

/**
 * Render one partner card. The link goes through the /go/ intermediary like
 * every other affiliate destination, so the raw tracking URL never reaches the
 * markup.
 *
 * The disclosure is not here: it belongs to the shelf as a whole, and repeating
 * it under every card is noise. `renderPartnerBanner` adds it once.
 */
export function renderPartnerCard({ product, program, link } = {}) {
  if (
    !product ||
    !link ||
    !isAffiliateLinkUsable(link) ||
    !AFFILIATE_ID_PATTERN.test(link.id)
  ) {
    return "";
  }

  const programName = program?.name ?? "the vendor";
  const categoryLabel =
    PARTNER_CATEGORY_LABELS[product.category] ?? "Product";

  return `
    <article class="content-card partner-banner" data-partner-link="${escapeHtml(link.id)}">
      <span class="card-kicker">Partner</span>
      <h3>${escapeHtml(product.name)}</h3>
      <p>${escapeHtml(categoryLabel)} from ${escapeHtml(programName)}.</p>
      <a
        class="button button-primary"
        href="/go/${encodeURIComponent(link.id)}"
        target="_blank"
        rel="sponsored noopener noreferrer"
      >
        Visit ${escapeHtml(programName)}<span class="sr-only"> for ${escapeHtml(product.name)}</span>
      </a>
    </article>
  `.trim();
}

/**
 * A program with `affiliateDisclosureRequired` gets a disclosure whether the page
 * asked for one or not.
 */
export function needsPartnerDisclosure(offers, { showDisclosure = false } = {}) {
  if (showDisclosure) {
    return (offers ?? []).length > 0;
  }
  return (offers ?? []).some(
    (offer) => offer?.program?.affiliateDisclosureRequired === true
  );
}

/**
 * Render the whole banner: the cards, wrapped in the grid they belong to.
 *
 * The wrapper is part of this function on purpose. A caller that wrapped the
 * element in its own `.card-grid` would put every card in a single grid cell —
 * the second one then overflows its row. Keeping the wrapper here makes the
 * layout contract testable without a browser.
 */
export function renderPartnerBanner(
  offers = [],
  { showDisclosure = false } = {}
) {
  const cards = (offers ?? [])
    .map((offer) => renderPartnerCard(offer))
    .filter((card) => card !== "");

  if (cards.length === 0) {
    return "";
  }

  // One disclosure for the shelf, not one per card.
  const disclosure = needsPartnerDisclosure(offers, { showDisclosure })
    ? `<p class="affiliate-disclosure affiliate-disclosure--short" role="note">${escapeHtml(
        AFFILIATE_DISCLOSURE.short
      )}</p>`
    : "";

  return `<div class="card-grid card-grid--partners">${cards.join("")}</div>${disclosure}`;
}

/**
 * Pick partner offers for a banner.
 *
 * A partner banner shows a product that has a usable link but no promotion —
 * the WA catalogue entries are exactly that: real, reviewed destinations with no
 * price or deadline to announce. Everything is filtered by the same rules the
 * offer element uses, so a link awaiting review can never reach the page.
 */
export function selectPartnerOffers(
  data,
  { category = null, programId = null, limit = 1 } = {}
) {
  const products = new Map(
    (data?.products ?? []).map((product) => [product.id, product])
  );
  const programs = new Map(
    (data?.affiliatePrograms ?? []).map((program) => [program.id, program])
  );

  const offers = [];
  const seenProducts = new Set();

  for (const link of data?.affiliateLinks ?? []) {
    if (!isAffiliateLinkUsable(link) || !AFFILIATE_ID_PATTERN.test(link.id)) {
      continue;
    }

    const product = products.get(link.productId);
    if (!product || product.status !== "active") {
      continue;
    }

    const program = programs.get(link.programId) ?? null;
    if (program && program.status !== "active") {
      continue;
    }

    if (category && product.category !== category) {
      continue;
    }
    if (programId && link.programId !== programId) {
      continue;
    }

    // One card per product, even when it has several links.
    if (seenProducts.has(product.id)) {
      continue;
    }
    seenProducts.add(product.id);

    offers.push({ product, program, link });
  }

  offers.sort((left, right) =>
    left.product.name.localeCompare(right.product.name, "en")
  );

  const bounded = Number.isFinite(limit) ? Math.max(0, Math.trunc(limit)) : 1;
  return offers.slice(0, bounded);
}

export function shouldShowAffiliateDisclosure(contexts) {
  return contexts.some(
    ({ state, affiliateLink }) =>
      [PROMOTION_STATES.ACTIVE, PROMOTION_STATES.EXPIRED].includes(state) &&
      isAffiliateLinkUsable(affiliateLink)
  );
}
