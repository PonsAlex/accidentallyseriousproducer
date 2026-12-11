import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  AFFILIATE_DISCLOSURE,
  PROMOTION_STATES,
  buildAffiliateContext,
  getPromotionState,
  isIsoDateTimeWithTimezone,
  isSafeHttpsUrl,
  renderAffiliateOffer,
  renderPartnerBanner,
  renderPartnerCard,
  needsPartnerDisclosure,
  resolveAffiliateDestination,
  selectPartnerOffers,
  shouldShowAffiliateDisclosure
} from "../assets/affiliate-core.mjs";
import {
  validateAffiliateData
} from "../scripts/affiliate-validation.mjs";
import {
  classifyCandidateValidationPath,
  inspectPublicCandidateBoundary
} from "../scripts/public-boundary.mjs";
import {
  findKnownPortuguesePublicCopy
} from "../scripts/public-affiliate-language.mjs";

const NOW = "2026-07-28T12:00:00-03:00";

const program = {
  id: "plugin-boutique",
  name: "Plugin Boutique",
  group: "Beatport Group",
  homepage: "https://www.pluginboutique.com/",
  affiliateDisclosureRequired: true,
  paidTrafficAllowed: false,
  status: "active"
};

const product = {
  id: "test-product",
  slug: "test-product",
  name: "Produto de teste",
  developer: "Desenvolvedor de teste",
  category: "plugin",
  description: "Fixture usada apenas em testes.",
  image: null,
  status: "active",
  createdAt: "2026-07-20T00:00:00-03:00",
  updatedAt: "2026-07-28T00:00:00-03:00"
};

const affiliateLink = {
  id: "test-product-plugin-boutique",
  productId: product.id,
  programId: program.id,
  destinationUrl: "https://example.com/test-product",
  fallbackUrl: "https://www.pluginboutique.com/",
  allowFallback: false,
  status: "active",
  lastVerifiedAt: "2026-07-28T09:00:00-03:00",
  requiresReview: false
};

const promotion = {
  id: "test-promotion",
  productId: product.id,
  affiliateLinkId: affiliateLink.id,
  headline: "Oferta usada somente em testes",
  promoPrice: 99,
  regularPrice: 149,
  currency: "USD",
  discountPercent: 34,
  couponCode: "TESTE",
  startsAt: "2026-07-20T00:00:00-03:00",
  endsAt: "2026-07-31T23:59:59-03:00",
  source: {
    type: "manual",
    reference: null
  },
  dateConfidence: "high",
  contentConfidence: "high",
  requiresReview: false,
  publicationStatus: "published",
  createdAt: "2026-07-20T00:00:00-03:00",
  updatedAt: "2026-07-28T00:00:00-03:00"
};

function render(overrides = {}, options = {}) {
  return renderAffiliateOffer({
    promotion: { ...promotion, ...overrides },
    product,
    affiliateLink: options.affiliateLink ?? affiliateLink,
    program,
    currentDate: options.currentDate ?? NOW,
    compact: options.compact ?? false,
    showDisclosure: options.showDisclosure ?? false,
    debug: options.debug ?? false
  });
}

async function readHtml(relativePath) {
  return readFile(new URL(`../${relativePath}`, import.meta.url), "utf8");
}

function hashMainSection(html) {
  const match = html.match(/<main[\s\S]*?<\/main>/i);
  const main = (match ? match[0] : html)
    .replace(/\s+id="main-content"/i, "")
    .replace(/\s+tabindex="-1"/i, "")
    .replace(/\r\n?/g, "\n");
  return createHash("sha256").update(main).digest("hex");
}

test("calcula uma promoção ativa", () => {
  assert.equal(
    getPromotionState(promotion, NOW, affiliateLink),
    PROMOTION_STATES.ACTIVE
  );
});

test("calcula uma promoção futura", () => {
  assert.equal(
    getPromotionState(
      {
        ...promotion,
        startsAt: "2026-08-01T00:00:00-03:00",
        endsAt: "2026-08-10T23:59:59-03:00"
      },
      NOW,
      affiliateLink
    ),
    PROMOTION_STATES.UPCOMING
  );
});

test("calcula uma promoção vencida", () => {
  assert.equal(
    getPromotionState(
      {
        ...promotion,
        startsAt: "2026-07-01T00:00:00-03:00",
        endsAt: "2026-07-27T23:59:59-03:00"
      },
      NOW,
      affiliateLink
    ),
    PROMOTION_STATES.EXPIRED
  );
});

test("exige revisão quando a data final está ausente", () => {
  assert.equal(
    getPromotionState(
      { ...promotion, endsAt: null },
      NOW,
      affiliateLink
    ),
    PROMOTION_STATES.REVIEW_REQUIRED
  );
});

test("exige revisão quando a data não tem fuso", () => {
  assert.equal(
    getPromotionState(
      {
        ...promotion,
        endsAt: "2026-07-31T23:59:59"
      },
      NOW,
      affiliateLink
    ),
    PROMOTION_STATES.REVIEW_REQUIRED
  );
});

test("rejeita data de calendário impossível", () => {
  assert.equal(
    isIsoDateTimeWithTimezone("2026-02-31T23:59:59-03:00"),
    false
  );
});

test("marca a oferta como indisponível quando o link está inativo", () => {
  assert.equal(
    getPromotionState(
      promotion,
      NOW,
      { ...affiliateLink, status: "inactive" }
    ),
    PROMOTION_STATES.UNAVAILABLE
  );
});

test("permite oferta ativa sem preço confirmado", () => {
  const html = render({
    promoPrice: null,
    regularPrice: null,
    currency: null,
    discountPercent: null
  });

  assert.match(html, /View deal/);
  assert.doesNotMatch(html, /offer-pricing/);
});

test("exibe datas oficiais de calendário sem sugerir um horário exato", () => {
  const html = render({
    datePrecision: "calendar-day",
    endsAt: "2026-07-31T23:59:59-03:00"
  });

  assert.match(
    html,
    /Deal valid until <time datetime="2026-07-31">31\/07\/2026<\/time>\./
  );
  assert.doesNotMatch(html, /23:59|UTC−03:00/);
});

test("não publica oferta aguardando revisão e sinaliza no modo de desenvolvimento", () => {
  const reviewPromotion = {
    ...promotion,
    requiresReview: true
  };

  assert.equal(
    renderAffiliateOffer({
      promotion: reviewPromotion,
      product,
      affiliateLink,
      program,
      currentDate: NOW
    }),
    ""
  );

  const debugHtml = renderAffiliateOffer({
    promotion: reviewPromotion,
    product,
    affiliateLink,
    program,
    currentDate: NOW,
    debug: true
  });

  assert.match(
    debugHtml,
    /data-promotion-state="REVIEW_REQUIRED"/
  );
  assert.match(debugHtml, />NEEDS REVIEW</);
});

test("mostra o selo EXPIRED em uma oferta vencida", () => {
  const html = render(
    {
      startsAt: "2026-07-01T00:00:00-03:00",
      endsAt: "2026-07-27T23:59:59-03:00"
    }
  );

  assert.match(html, />EXPIRED</);
});

test("oferta vencida usa View current price e oculta o preço promocional antigo", () => {
  const html = render({
    startsAt: "2026-07-01T00:00:00-03:00",
    endsAt: "2026-07-27T23:59:59-03:00"
  });

  assert.match(html, /View current price/);
  assert.doesNotMatch(html, /offer-pricing/);
  assert.doesNotMatch(html, /Buy for/);
});

test("oferta ativa usa o botão View deal", () => {
  const html = render();

  assert.match(html, /View deal/);
  assert.match(html, /rel="sponsored noopener noreferrer"/);
});

test("oferta futura não apresenta botão de compra", () => {
  const html = render({
    startsAt: "2026-08-01T00:00:00-03:00",
    endsAt: "2026-08-10T23:59:59-03:00"
  });

  assert.match(html, /UPCOMING/);
  assert.doesNotMatch(html, /offer-button/);
});

test("rejeita esquemas e URLs afiliadas inseguras", () => {
  assert.equal(isSafeHttpsUrl("javascript:alert(1)"), false);
  assert.equal(isSafeHttpsUrl("data:text/html,hello"), false);
  assert.equal(isSafeHttpsUrl("http://example.com/product"), false);
  assert.equal(isSafeHttpsUrl("https://example.com/product"), true);
});

test("só usa fallback quando há permissão explícita", () => {
  const withoutPermission = {
    ...affiliateLink,
    destinationUrl: null,
    allowFallback: false
  };
  const withPermission = {
    ...withoutPermission,
    allowFallback: true
  };

  assert.equal(resolveAffiliateDestination(withoutPermission), null);
  assert.equal(
    resolveAffiliateDestination(withPermission),
    affiliateLink.fallbackUrl
  );
});

test("validação rejeita registro publicado com placeholder ativo", () => {
  const placeholderLink = {
    ...affiliateLink,
    destinationUrl: "AFFILIATE_URL_PLACEHOLDER"
  };
  const report = validateAffiliateData(
    {
      affiliatePrograms: [program],
      affiliateLinks: [placeholderLink],
      products: [product],
      promotions: [promotion]
    },
    { now: new Date(NOW) }
  );

  assert.ok(
    report.errors.some(
      (issue) => issue.code === "ACTIVE_PLACEHOLDER_URL"
    )
  );
});

test("publica apenas campanhas do Plugin Boutique com datas e condições verificadas", async () => {
  const [
    affiliatePrograms,
    products,
    affiliateLinks,
    promotions
  ] = await Promise.all(
    [
      "affiliate-programs",
      "products",
      "affiliate-links",
      "promotions"
    ].map(async (name) =>
      JSON.parse(
        await readFile(
          new URL(`../data/${name}.json`, import.meta.url),
          "utf8"
        )
      )
    )
  );
  const data = { affiliatePrograms, products, affiliateLinks, promotions };
  const campaignIds = [
    "promo-pb-excite-vision-4x-advent-2026",
    "promo-pb-audio-blast-holiday-2026",
    "promo-pb-three-body-unmask-2026",
    "promo-pb-sonnox-holiday-2026",
    "promo-pb-native-instruments-session-cyber-2026",
    "promo-pb-meldaproduction-holiday-2026",
    "promo-pb-acon-holiday-2026"
  ];
  const campaigns = promotions.filter((entry) =>
    campaignIds.includes(entry.id)
  );
  const currentDate = new Date("2026-12-11T00:20:53.862-03:00");
  const sourceUrls = new Map([
    ["promo-pb-excite-vision-4x-advent-2026", "https://www.pluginboutique.com/deals/24997"],
    ["promo-pb-audio-blast-holiday-2026", "https://www.pluginboutique.com/deals/24952"],
    ["promo-pb-three-body-unmask-2026", "https://www.pluginboutique.com/deals/24992"],
    ["promo-pb-sonnox-holiday-2026", "https://www.pluginboutique.com/deals/24490"],
    ["promo-pb-native-instruments-session-cyber-2026", "https://www.pluginboutique.com/deals/24701"],
    ["promo-pb-meldaproduction-holiday-2026", "https://www.pluginboutique.com/deals/24752"],
    ["promo-pb-acon-holiday-2026", "https://www.pluginboutique.com/deals/24951?_gl=1*89ebt2*_up*MQ..*_ga*NTc3NjQ5NTAxLjE3OTY5NTkwNTM.*_ga_33HHXGVSQ*czE3OTY5NTkwNTMkbzEkZzAkdDE3OTY5NTkwNTMkajYwJGwwJGg1MTI2NjM0ODg"]
  ]);

  assert.deepEqual(campaigns.map((entry) => entry.id), campaignIds);
  const contexts = campaigns.map((entry) =>
    buildAffiliateContext(entry, data, currentDate)
  );

  for (const context of contexts) {
    const verifiedAt =
      context.promotion.id === "promo-pb-acon-holiday-2026"
        ? "2026-12-11T00:20:53.862-03:00"
        : "2026-12-11T00:04:48-03:00";
    assert.equal(context.state, PROMOTION_STATES.ACTIVE, context.promotion.id);
    assert.equal(context.promotion.publicationStatus, "published");
    assert.equal(context.promotion.requiresReview, false);
    assert.equal(context.promotion.datePrecision, "calendar-day");
    assert.equal(context.promotion.dateConfidence, "high");
    assert.deepEqual(context.promotion.source, {
      type: "official-campaign-page",
      reference: sourceUrls.get(context.promotion.id),
      verifiedAt
    });
    assert.equal(context.affiliateLink.programId, "plugin-boutique");
    assert.equal(context.affiliateLink.status, "active");
    assert.equal(context.affiliateLink.requiresReview, false);
    assert.equal(
      context.affiliateLink.lastVerifiedAt,
      verifiedAt
    );
    assert.match(
      context.affiliateLink.destinationUrl,
      /^https:\/\/www\.pluginboutique\.com\/deals\/\d+\?a_aid=5241029371df1$/
    );
  }

  const unmask = campaigns.find(
    (entry) => entry.id === "promo-pb-three-body-unmask-2026"
  );
  const acon = campaigns.find(
    (entry) => entry.id === "promo-pb-acon-holiday-2026"
  );
  assert.equal(acon.startsAt, "2026-12-08T00:00:00-03:00");
  assert.equal(acon.endsAt, "2027-01-04T23:59:59-03:00");
  assert.match(acon.headline, /up to 70%/);
  assert.equal(unmask.promoPrice, 69);
  assert.equal(unmask.regularPrice, 79);
  assert.equal(unmask.currency, "USD");
  assert.equal(unmask.discountPercent, 12);

  for (const campaign of campaigns.filter((entry) => entry !== unmask)) {
    assert.equal(campaign.promoPrice, null);
    assert.equal(campaign.regularPrice, null);
    assert.equal(campaign.currency, null);
    assert.equal(campaign.discountPercent, null);
  }

  assert.equal(shouldShowAffiliateDisclosure(contexts), true);
});

test("cadastra programa W.A. Production e links afiliados de ofertas verificadas", async () => {
  const [
    programs,
    products,
    affiliateLinks,
    promotions
  ] = await Promise.all(
    [
      "affiliate-programs",
      "products",
      "affiliate-links",
      "promotions"
    ].map(async (name) =>
      JSON.parse(
        await readFile(
          new URL(`../data/${name}.json`, import.meta.url),
          "utf8"
        )
      )
    )
  );

  // Assert the shape, not a total: every new vendor would break a fixed count,
  // and validate:data already proves that no product points at a missing program.
  assert.equal(programs.some((entry) => entry.id === "wa-production"), true);
  assert.deepEqual(
    programs.find((entry) => entry.id === "wa-production"),
    {
      id: "wa-production",
      name: "W.A. Production",
      group: "W.A. Production",
      homepage: "https://www.waproduction.com/",
      affiliateDisclosureRequired: true,
      paidTrafficAllowed: false,
      status: "active"
    }
  );
  // W.A. Production carries real affiliate offerings. Every link must be
  // attributable, and the panel hands out two forms: a per-product link
  // (#a_aid=…&a_bid=…) and a general one for the whole shop (#<aid>).
  const waProducts = products.filter((entry) => entry.programId === "wa-production");
  const waLinks = affiliateLinks.filter((entry) => entry.programId === "wa-production");
  assert.equal(waProducts.length >= 6, true);
  assert.equal(waLinks.length, waProducts.length);
  assert.equal(waProducts.every((entry) => entry.status === "active"), true);

  for (const link of waLinks) {
    assert.equal(link.requiresReview, false);
    assert.equal(waProducts.some((product) => product.id === link.productId), true);
    assert.match(link.destinationUrl, /^https:\/\/www\.waproduction\.com\//);
    const perProduct =
      /[#&]a_aid=tl5yyfu43dtnu/.test(link.destinationUrl) &&
      /[#&]a_bid=[a-z0-9]+/i.test(link.destinationUrl);
    const general = /#tl5yyfu43dtnu$/.test(link.destinationUrl);
    assert.equal(
      perProduct || general,
      true,
      `${link.id} carries no affiliate parameters, so it would earn nothing`
    );
    assert.match(link.fallbackUrl, /^https:\/\/www\.waproduction\.com\//);
  }

  // A W.A. promotion is allowed now, and must be an offer rather than a link
  // pretending to be one: it needs a deadline and a link that belongs to it.
  for (const promotion of promotions.filter((entry) =>
    waProducts.some((product) => product.id === entry.productId)
  )) {
    assert.equal(typeof promotion.endsAt, "string", `${promotion.id} has no end date`);
    assert.equal(
      waLinks.some((link) => link.id === promotion.affiliateLinkId),
      true,
      `${promotion.id} points at a link that does not exist`
    );
  }

  // The expired September promotions were removed during the October reset.
  const expired = [
    "promo-waves-sep26",
    "promo-acustica-sep26",
    "promo-dawjunkie-sep26"
  ];
  assert.deepEqual(
    promotions.map((entry) => entry.id).filter((id) => expired.includes(id)),
    []
  );
});

test("publica oito ofertas W.A. com countdown rastreável e preços oficiais atuais", async () => {
  const [
    affiliatePrograms,
    products,
    affiliateLinks,
    promotions
  ] = await Promise.all(
    [
      "affiliate-programs",
      "products",
      "affiliate-links",
      "promotions"
    ].map(async (name) =>
      JSON.parse(
        await readFile(
          new URL(`../data/${name}.json`, import.meta.url),
          "utf8"
        )
      )
    )
  );
  const data = { affiliatePrograms, products, affiliateLinks, promotions };
  const expected = new Map([
    ["promo-wa-production-cyber-2026-bundle", {
      productId: "wa-production-w-a-production-cyber-2026-bundle",
      officialName: "W. A. Production Cyber 2026 Bundle",
      linkId: "link-wa-production-w-a-production-cyber-2026-bundle",
      path: "bundles/view/w-a-production-cyber-2026-bundle",
      sourcePath: "bundles/view/w-a-production-cyber-2026-bundle",
      promoPrice: 19.9,
      regularPrice: 488.4,
      discountPercent: 96
    }],
    ["promo-wa-production-black-friday-2026-bundle", {
      productId: "wa-production-w-a-production-black-friday-2026-bundle",
      officialName: "W. A. Production Black Friday 2026 Bundle",
      linkId: "link-wa-production-w-a-production-black-friday-2026-bundle",
      path: "bundles/view/w-a-production-black-friday-2026-bundle",
      sourcePath: "bundles/view/w-a-production-black-friday-2026-bundle",
      promoPrice: 29.9,
      regularPrice: 1636,
      discountPercent: 99
    }],
    ["promo-wa-production-instacomposer-4", {
      productId: "wa-production-instacomposer-4",
      officialName: "InstaComposer 4",
      linkId: "link-wa-production-instacomposer-4",
      path: "plugins/view/instacomposer-4",
      sourcePath: "plugins/view/instacomposer-4",
      promoPrice: 29.9,
      regularPrice: 129,
      discountPercent: 77
    }],
    ["promo-wa-production-instachord-2-and-expansions", {
      productId: "wa-production-instachord-2-and-expansions",
      officialName: "InstaChord 2 & Expansions",
      linkId: "link-wa-production-instachord-2-and-expansions",
      path: "bundles/view/instachord-2-and-expansions",
      sourcePath: "bundles/view/instachord-2-and-expansions",
      promoPrice: 29.9,
      regularPrice: 690,
      discountPercent: 96
    }],
    ["promo-wa-production-kshmr-essentials", {
      productId: "wa-production-kshmr-essentials",
      officialName: "KSHMR Essentials",
      linkId: "link-wa-production-kshmr-essentials",
      path: "plugins/view/kshmr-essentials",
      sourcePath: "plugins/view/kshmr-essentials",
      promoPrice: 11.99,
      regularPrice: 39.9,
      discountPercent: 70
    }],
    ["promo-wa-production-mixboss", {
      productId: "wa-production-mixboss",
      officialName: "MixBoss",
      linkId: "link-wa-production-mixboss",
      path: "plugins/view/mixboss",
      sourcePath: "plugins/view/mixboss",
      promoPrice: 12.9,
      regularPrice: 59.9,
      discountPercent: 79
    }],
    ["promo-wa-production-kickshaper", {
      productId: "wa-production-kickshaper",
      officialName: "KickShaper",
      linkId: "link-wa-production-kickshaper",
      path: "plugins/view/kickshaper",
      sourcePath: "plugins/view/kickshaper",
      promoPrice: 9.9,
      regularPrice: 39.9,
      discountPercent: 76
    }],
    ["promo-wa-production-bassshaper", {
      productId: "wa-production-bassshaper",
      officialName: "BassShaper",
      linkId: "link-wa-production-bassshaper",
      path: "plugins/view/bassshaper",
      sourcePath: "plugins/view/bassshaper",
      promoPrice: 9.9,
      regularPrice: 39.9,
      discountPercent: 76
    }]
  ]);
  const campaigns = promotions.filter((entry) => expected.has(entry.id));
  const waProductIds = new Set(
    products
      .filter((entry) => entry.programId === "wa-production")
      .map((entry) => entry.id)
  );
  const publishedWaPromotions = promotions.filter(
    (entry) =>
      waProductIds.has(entry.productId) &&
      entry.publicationStatus === "published"
  );
  const contexts = campaigns.map((entry) =>
    buildAffiliateContext(
      entry,
      data,
      new Date("2026-12-11T00:04:48-03:00")
    )
  );

  assert.deepEqual(
    campaigns.map((entry) => entry.id),
    [...expected.keys()]
  );
  assert.equal(contexts.length, 8);
  assert.equal(publishedWaPromotions.length, 8);
  assert.equal(
    new Set(publishedWaPromotions.map((entry) => entry.productId)).size,
    8,
    "each published W.A. product must appear only once in Deals"
  );
  assert.equal(
    promotions.some(
      (entry) => entry.productId === "wa-production-ultimate-synths-bundle"
    ),
    false,
    "Ultimate Synths stays out of Deals until its validity is confirmed"
  );

  for (const context of contexts) {
    const facts = expected.get(context.promotion.id);
    const sourceUrl = `https://www.waproduction.com/${facts.sourcePath}`;
    const recentlyVerified = [
      "promo-wa-production-cyber-2026-bundle",
      "promo-wa-production-instachord-2-and-expansions",
      "promo-wa-production-mixboss",
      "promo-wa-production-kickshaper",
      "promo-wa-production-bassshaper"
    ].includes(context.promotion.id);
    const verifiedAt = recentlyVerified
      ? "2026-12-11T09:29:18.114-03:00"
      : "2026-12-11T00:04:48-03:00";

    assert.equal(context.state, PROMOTION_STATES.ACTIVE);
    assert.equal(context.promotion.productId, facts.productId);
    assert.equal(context.product.name, facts.officialName);
    assert.equal(context.promotion.affiliateLinkId, facts.linkId);
    assert.equal(context.promotion.startsAt, null);
    assert.equal(context.promotion.endsAt, "2027-01-01T01:34:27-03:00");
    assert.equal(context.promotion.promoPrice, facts.promoPrice);
    assert.equal(context.promotion.regularPrice, facts.regularPrice);
    assert.equal(context.promotion.currency, "USD");
    assert.equal(context.promotion.discountPercent, facts.discountPercent);
    assert.deepEqual(context.promotion.source, {
      type: "vendor-countdown",
      reference: sourceUrl,
      observedAt: "2026-12-09T16:34:27-03:00",
      countdownText: "Sale ends in 22 days and 9 hours!",
      calculation: "observedAt + P22DT9H",
      verifiedAt
    });
    assert.equal(context.affiliateLink.programId, "wa-production");
    assert.equal(context.affiliateLink.status, "active");
    assert.equal(context.affiliateLink.requiresReview, false);
    assert.equal(
      context.affiliateLink.lastVerifiedAt,
      verifiedAt
    );
    assert.equal(
      context.affiliateLink.destinationUrl,
      `${sourceUrl}#tl5yyfu43dtnu`
    );
  }

  assert.equal(shouldShowAffiliateDisclosure(contexts), true);
});

test("a matéria W.A. mostra preços oficiais em USD e títulos sem duplicatas", async () => {
  const article = await readFile(
    new URL("../articles/wa-production-deals-december-2026.html", import.meta.url),
    "utf8"
  );
  const sections = [
    ...article.matchAll(
      /<section class="product-review">([\s\S]*?)<\/section>/g
    )
  ].map(([, html]) => ({
    heading: /<h2>([\s\S]*?)<\/h2>/.exec(html)?.[1]?.trim(),
    price: /Price shown: <strong>\$([0-9]+\.[0-9]{2})<\/strong>/.exec(html)?.[1]
  }));
  const expectedPrices = new Map([
    ["1. W. A. Production Cyber 2026 Bundle", "19.90"],
    ["2. Ultimate Synths Bundle", "36.00"],
    ["5. InstaChord 2 &amp; Expansions", "29.90"],
    ["7. MixBoss", "12.90"],
    ["8. KickShaper", "9.90"],
    ["9. BassShaper", "9.90"]
  ]);

  assert.match(article, /Prices below are shown in USD\b/);
  for (const [heading, price] of expectedPrices) {
    const matchingSections = sections.filter((section) => section.heading === heading);
    assert.equal(matchingSections.length, 1, `${heading} should appear once`);
    assert.equal(matchingSections[0].price, price, `${heading} official USD price`);
  }
});

const partnerData = {
  products: [
    { id: "wa-production-midiq", name: "MIDIQ", category: "plugin", status: "active" },
    { id: "wa-production-vocal-mega-pack-3", name: "Vocal Mega Pack 3", category: "bundle", status: "active" },
    { id: "wa-production-gone", name: "Gone", category: "bundle", status: "archived" }
  ],
  affiliatePrograms: [
    { id: "wa-production", name: "W.A. Production", status: "active", affiliateDisclosureRequired: true },
    { id: "dead-program", name: "Dead", status: "inactive", affiliateDisclosureRequired: false }
  ],
  affiliateLinks: [
    {
      id: "link-wa-production-midiq",
      productId: "wa-production-midiq",
      programId: "wa-production",
      destinationUrl: "https://www.waproduction.com/plugins/view/midiq#a_aid=tl5yyfu43dtnu&a_bid=8a8173be",
      fallbackUrl: "https://www.waproduction.com/plugins/",
      status: "active",
      requiresReview: false
    },
    {
      id: "link-wa-production-vocal-mega-pack-3",
      productId: "wa-production-vocal-mega-pack-3",
      programId: "wa-production",
      destinationUrl: "https://www.waproduction.com/bundles/view/vocal-mega-pack-3#a_aid=tl5yyfu43dtnu&a_bid=16a4868c",
      fallbackUrl: "https://www.waproduction.com/bundles/",
      status: "active",
      requiresReview: false
    },
    // Awaiting review: must never reach a banner.
    {
      id: "link-wa-production-gone",
      productId: "wa-production-gone",
      programId: "wa-production",
      destinationUrl: "https://www.waproduction.com/gone",
      status: "active",
      requiresReview: true
    },
    // Program inactive: must never reach a banner.
    {
      id: "link-dead-program-x",
      productId: "wa-production-midiq",
      programId: "dead-program",
      destinationUrl: "https://dead.example/x",
      status: "active",
      requiresReview: false
    }
  ]
};

test("o banner de parceiro so mostra destino utilizavel e programa ativo", () => {
  const offers = selectPartnerOffers(partnerData, { limit: 5 });
  assert.deepEqual(
    offers.map((offer) => offer.link.id),
    ["link-wa-production-midiq", "link-wa-production-vocal-mega-pack-3"]
  );

  // Archived product, review-pending link and inactive program are all excluded.
  assert.equal(offers.some((offer) => offer.link.id === "link-wa-production-gone"), false);
  assert.equal(offers.some((offer) => offer.link.id === "link-dead-program-x"), false);
});

test("o banner de parceiro filtra por categoria e respeita o limite", () => {
  assert.deepEqual(
    selectPartnerOffers(partnerData, { category: "bundle", limit: 5 }).map((offer) => offer.product.id),
    ["wa-production-vocal-mega-pack-3"]
  );
  assert.equal(selectPartnerOffers(partnerData, { limit: 1 }).length, 1);
  assert.equal(selectPartnerOffers(partnerData, { limit: 0 }).length, 0);
  assert.equal(selectPartnerOffers(partnerData, { category: "course" }).length, 0);
  assert.equal(selectPartnerOffers(null).length, 0);
});

test("o banner de parceiro aponta para /go/ e nunca para o link cru", () => {
  const [offer] = selectPartnerOffers(partnerData, { category: "plugin" });
  const html = renderPartnerBanner([offer], { showDisclosure: true });

  assert.match(html, /href="\/go\/link-wa-production-midiq"/);
  assert.match(html, /rel="sponsored noopener noreferrer"/);
  assert.match(html, /target="_blank"/);
  // The tracking URL must not appear in the markup at all.
  assert.equal(html.includes("a_bid="), false);
  assert.equal(html.includes("waproduction.com"), false);
  assert.match(html, new RegExp(AFFILIATE_DISCLOSURE.short));
});

test("o disclosure aparece uma vez por prateleira, nao uma vez por card", () => {
  const offers = selectPartnerOffers(partnerData, { limit: 5 });

  const html = renderPartnerBanner(offers, { showDisclosure: true });
  assert.equal((html.match(/affiliate-disclosure--short/g) ?? []).length, 1);
  // It sits after the grid, not inside a card.
  assert.match(html, /<\/div><p class="affiliate-disclosure/);
  assert.equal(needsPartnerDisclosure(offers, { showDisclosure: true }), true);
});

test("o banner de parceiro mostra disclosure quando o programa exige", () => {
  const [offer] = selectPartnerOffers(partnerData, { category: "plugin" });

  // Requested off, but the program requires it.
  const required = renderPartnerBanner([offer], { showDisclosure: false });
  assert.match(required, new RegExp(AFFILIATE_DISCLOSURE.short));
  assert.equal(needsPartnerDisclosure([offer], { showDisclosure: false }), true);

  // A program that does not require it, with the attribute off, gets none.
  const optionalOffer = {
    ...offer,
    program: { ...offer.program, affiliateDisclosureRequired: false }
  };
  const optional = renderPartnerBanner([optionalOffer], { showDisclosure: false });
  assert.equal(optional.includes("affiliate-disclosure"), false);
  assert.equal(needsPartnerDisclosure([optionalOffer], { showDisclosure: false }), false);

  // An empty shelf never claims a disclosure it does not show.
  assert.equal(needsPartnerDisclosure([], { showDisclosure: true }), false);
});

test("o banner de parceiro escapa o nome e recusa link nao utilizavel", () => {
  const [offer] = selectPartnerOffers(partnerData, { category: "plugin" });
  const html = renderPartnerBanner(
    [{ ...offer, product: { ...offer.product, name: '<img src=x onerror="alert(1)">' } }],
    { showDisclosure: true }
  );
  assert.equal(html.includes("<img"), false);
  assert.match(html, /&lt;img/);

  assert.equal(renderPartnerCard({ ...offer, link: { ...offer.link, requiresReview: true } }), "");
  assert.equal(renderPartnerCard({}), "");
});

test("o banner monta as proprias colunas do grid", () => {
  const offers = selectPartnerOffers(partnerData, { limit: 5 });
  const html = renderPartnerBanner(offers, { showDisclosure: true });

  // Exactly one wrapper. A page that adds its own .card-grid around the element
  // would put every card in a single grid cell and the second one would overflow.
  assert.equal((html.match(/class="card-grid/g) ?? []).length, 1);
  assert.equal(
    (html.match(/class="content-card partner-banner"/g) ?? []).length,
    offers.length
  );

  // The partner grid adapts to the card count instead of always reserving three
  // columns, which would leave a hole with two cards and squeeze the titles.
  assert.match(html, /class="card-grid card-grid--partners"/);
  assert.match(html, /^<div class="card-grid card-grid--partners"><article/);
  // Each card closes before the next one opens; the grid closes before the note.
  assert.match(html, /<\/article><\/div><p class="affiliate-disclosure/);

  assert.equal(renderPartnerBanner([], { showDisclosure: true }), "");
  assert.equal(renderPartnerBanner(undefined, { showDisclosure: true }), "");
});

test("o link de parceiro na pagina de disclosure carrega rel sponsored", async () => {
  const html = await readFile(
    new URL("../affiliate-disclosure.html", import.meta.url),
    "utf8"
  );
  const href = "https://www.waproduction.com/#tl5yyfu43dtnu";
  const index = html.indexOf(href);

  assert.ok(index > 0, "the partner link should be on the disclosure page");

  // A raw affiliate URL in markup is the exception here; the attributes are what
  // keep it honest, so they are asserted rather than assumed.
  const anchor = html.slice(html.lastIndexOf("<a", index), html.indexOf(">", index) + 1);
  assert.match(anchor, /rel="sponsored noopener noreferrer"/);
  assert.match(anchor, /target="_blank"/);
});

test("exibe disclosure junto de conteúdo afiliado", () => {
  const html = render({}, { showDisclosure: true });

  assert.match(html, new RegExp(AFFILIATE_DISCLOSURE.short));
});

test("escapa conteúdo textual vindo dos registros centrais", () => {
  const html = renderAffiliateOffer({
    promotion: {
      ...promotion,
      headline: "</article><script>alert(1)</script>"
    },
    product: {
      ...product,
      name: "<img src=x onerror=alert(1)>"
    },
    affiliateLink,
    program,
    currentDate: NOW
  });

  assert.doesNotMatch(html, /<script>|<img/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /&lt;img/);
});

test("não exibe disclosure em conteúdo sem link afiliado", () => {
  const html = render({}, { showDisclosure: false });
  assert.doesNotMatch(html, /This is an affiliate link/);
  assert.equal(shouldShowAffiliateDisclosure([]), false);
});

test("aceita copy pública afiliada em inglês e ignora comentário técnico", () => {
  const issues = findKnownPortuguesePublicCopy([
    {
      file: "assets/go-redirect.mjs",
      source: [
        "// Oferta is a technical note, not visitor copy.",
        'status.textContent = "Offer unavailable";'
      ].join("\n")
    }
  ]);

  assert.deepEqual(issues, []);
});

test("rejeita copy pública afiliada conhecida em português", () => {
  const issues = findKnownPortuguesePublicCopy([
    {
      file: "deals/index.html",
      source: "<h1>Oferta indisponível</h1>"
    }
  ]);

  assert.equal(issues.length, 1);
  assert.equal(issues[0].file, "deals/index.html");
  assert.equal(issues[0].line, 1);
  assert.equal(issues[0].term, "indisponível");
});

test("identifica disclosure necessário na coleção de ofertas", () => {
  const data = {
    affiliatePrograms: [program],
    affiliateLinks: [affiliateLink],
    products: [product],
    promotions: [promotion]
  };
  const context = buildAffiliateContext(
    promotion,
    data,
    new Date(NOW)
  );

  assert.equal(shouldShowAffiliateDisclosure([context]), true);
});

test("permite somente o exemplo anonimizado dentro do repositório público", () => {
  const publicRoot = path.resolve("asp-public-root");
  const examplePath = path.join(
    publicRoot,
    "data",
    "inbox",
    "promotion-candidate.example.json"
  );
  const realInboxPath = path.join(
    publicRoot,
    "data",
    "inbox",
    "real-candidate.json"
  );
  const mistakenRuntimePath = path.join(
    publicRoot,
    "data",
    "runtime",
    "asp_affiliate_candidates",
    "real-candidate.json"
  );
  const privateOdysseusPath = path.resolve(
    publicRoot,
    "..",
    "odysseus-private",
    "real-candidate.json"
  );

  assert.equal(
    classifyCandidateValidationPath(publicRoot, examplePath),
    "anonymized-example"
  );
  assert.equal(
    classifyCandidateValidationPath(publicRoot, realInboxPath),
    "forbidden-public-repository"
  );
  assert.equal(
    classifyCandidateValidationPath(publicRoot, mistakenRuntimePath),
    "forbidden-public-repository"
  );
  assert.equal(
    classifyCandidateValidationPath(publicRoot, privateOdysseusPath),
    "private-storage"
  );
});

test("detecta candidato privado colocado dentro do ASP", async (context) => {
  const temporaryRoot = await mkdtemp(
    path.join(tmpdir(), "asp-public-boundary-")
  );
  context.after(() => rm(temporaryRoot, {
    recursive: true,
    force: true
  }));

  const inboxDirectory = path.join(
    temporaryRoot,
    "data",
    "inbox"
  );
  const runtimeDirectory = path.join(
    temporaryRoot,
    "data",
    "runtime",
    "asp_affiliate_candidates"
  );
  await Promise.all([
    mkdir(inboxDirectory, { recursive: true }),
    mkdir(runtimeDirectory, { recursive: true })
  ]);
  await Promise.all([
    writeFile(
      path.join(inboxDirectory, "promotion-candidate.example.json"),
      "{}"
    ),
    writeFile(
      path.join(inboxDirectory, "real-candidate.json"),
      "{}"
    ),
    writeFile(
      path.join(runtimeDirectory, "real-candidate.json"),
      "{}"
    )
  ]);

  const violations = await inspectPublicCandidateBoundary(
    temporaryRoot
  );
  assert.equal(violations.length, 2);
  assert.ok(
    violations.some((violation) =>
      /data\/inbox\/real-candidate\.json/.test(violation)
    )
  );
  assert.ok(
    violations.some((violation) =>
      /data\/runtime/.test(violation)
    )
  );
});

test("a rota /go usa um destino de proxy fora do próprio padrão", async () => {
  const redirects = await readFile(
    new URL("../_redirects", import.meta.url),
    "utf8"
  );
  const goRule = redirects
    .split(/\r?\n/)
    .find((line) => line.startsWith("/go/* "));

  assert.equal(goRule, "/go/* /affiliate-redirect/ 200");
  assert.doesNotMatch(goRule, /\/go\/\S+\s+200$/);
});

test("a CSP permite o beacon oficial sem liberar scripts inseguros", async () => {
  const headers = await readFile(
    new URL("../_headers", import.meta.url),
    "utf8"
  );

  assert.match(
    headers,
    /script-src 'self' https:\/\/static\.cloudflareinsights\.com/
  );
  assert.match(
    headers,
    /connect-src 'self' https:\/\/cloudflareinsights\.com/
  );
  assert.doesNotMatch(headers, /'unsafe-inline'|'unsafe-eval'/);
});

test("todo arquivo revalida, para que uma remoção não fique presa no cache", async () => {
  const headers = await readFile(new URL("../_headers", import.meta.url), "utf8");

  // Cloudflare Pages gives non-HTML assets s-maxage=604800. Without this rule a
  // file removed from the output stays fetchable at the edge for a week, which
  // is exactly what happened to the source tree when the build moved to dist.
  assert.match(headers, /^\/\*\r?\n\s+Cache-Control: public, max-age=0, must-revalidate$/m);
});

test("explica VERDICT e STATUS na página Fire or Nah", async () => {
  const html = await readHtml("fire-or-nah.html");

  assert.match(html, /Verdict tells you what we think\./);
  assert.match(html, /Status tells you what is happening\./);
  assert.match(html, /Breaking, not bleeding\./);
  assert.match(html, /Call an Ambulance/);
  assert.match(html, /Last Chance/);
  assert.match(html, /Updated/);
  assert.match(html, /New Release/);
  assert.match(html, /Free/);
});

test("resume o modelo editorial no About", async () => {
  const html = await readHtml("about.html");

  assert.match(html, /Verdict tells you what we think\./);
  assert.match(html, /Status tells you what is happening\./);
  assert.match(html, /Breaking, not bleeding\./);
  assert.match(html, /Fire and Free/);
  assert.match(html, /Nah\s+and Breaking/);
});

test("as paginas aposentadas no reset nao voltam", async () => {
  const retired = [
    "articles/addict-some-plugins-001.html",
    "articles/addict-some-plugins-002.html",
    "articles/radar-setembro-22.html",
    "lab.html"
  ];

  for (const page of retired) {
    await assert.rejects(
      readFile(new URL(`../${page}`, import.meta.url), "utf8"),
      `retired page ${page} should not exist`
    );
  }
});
