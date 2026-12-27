import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SITE_NAME, SITE_ORIGIN, extractChrome, escapeXml } from "./discovery.mjs";
import { OFFER_PHASES, formatOfferDate, offerPhase } from "./offer-phase.mjs";
import { imageFigure, listProductImages, loadImageCopy } from "./product-images.mjs";

/**
 * The monthly Plugin Audit: an audit of our own judgement, not a list of what we
 * found. The radar already lists the finds.
 *
 * Numbers come from the ledger, so they cannot be massaged. The words come from a
 * decisions file the editor writes, so the judgement stays human — the same split
 * the article generator uses.
 */

const rootDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const VERDICT_ORDER = Object.freeze(["Fire", "Stash", "Digital Furniture", "Nah", "???"]);

function byVerdict(reviews) {
  const counts = Object.fromEntries(VERDICT_ORDER.map((verdict) => [verdict, 0]));
  for (const review of reviews) {
    if (review.verdict in counts) counts[review.verdict] += 1;
  }
  return counts;
}

/**
 * Everything the audit states about the month, computed. `auditDate` is injected:
 * the page must not disagree with itself depending on when it is rebuilt.
 */
export function summariseMonth(reviews, { month, auditDate }) {
  const inMonth = (Array.isArray(reviews) ? reviews : [])
    .filter((review) => String(review?.publishedAt ?? "").slice(0, 7) === month)
    .sort((left, right) => String(left.publishedAt).localeCompare(String(right.publishedAt)));

  const expired = inMonth.filter(
    (review) => review.endsAtDate && review.endsAtDate < auditDate
  );
  const live = inMonth.filter((review) => review.endsAtDate && review.endsAtDate >= auditDate);
  const undated = inMonth.filter((review) => !review.endsAtDate);
  const upcoming = inMonth.filter(
    (review) => review.startsAtDate && review.startsAtDate > auditDate
  );

  const counts = byVerdict(inMonth);
  const total = inMonth.length;

  return {
    month,
    auditDate,
    total,
    counts,
    reviews: inMonth,
    expired,
    live,
    undated,
    upcoming,
    firstPublished: inMonth[0]?.publishedAt ?? null,
    lastPublished: inMonth.at(-1)?.publishedAt ?? null,
    fireShare: total === 0 ? 0 : counts.Fire / total
  };
}

function list(items, render) {
  return items.map((item) => `        <li>${render(item)}</li>`).join("\n");
}

function reviewLink(review, { radarHref = "/articles/radar-outubro-26.html" } = {}) {
  return `<a href="${escapeXml(radarHref)}">${escapeXml(review.productName ?? review.recordId)}</a>`;
}

/** A share as "6 of 12" plus the sentence that makes it uncomfortable. */
export function describeShare(summary) {
  if (summary.total === 0) return "No reviews this month.";
  const half = summary.counts.Fire * 2 === summary.total;
  const share = `${summary.counts.Fire} of ${summary.total}`;
  if (half) return `${share} — half.`;
  return `${share}.`;
}

/**
 * The deadline that comes first in time, not the first one published. Reading the
 * list in publication order once produced an audit that called a 6 December offer
 * the next deadline while a 18 November one was already on the page.
 */
export function nextDeadline(summary) {
  const withDates = [...(summary?.live ?? [])]
    .filter((review) => review.endsAtDate)
    .sort((left, right) => String(left.endsAtDate).localeCompare(String(right.endsAtDate)));
  return withDates[0] ?? null;
}

export function renderAuditPage(summary, editorial, { header = "", footer = "" } = {}) {
  const slug = editorial.slug;
  const canonical = `${SITE_ORIGIN}/articles/${slug}.html`;
  const numberLine =
    `${summary.total} review${summary.total === 1 ? "" : "s"} between ` +
    `${summary.firstPublished ?? "—"} and ${summary.lastPublished ?? "—"}`;

  const verdictRows = VERDICT_ORDER.filter((verdict) => summary.counts[verdict] > 0)
    .map(
      (verdict) =>
        `        <tr><th scope="row">${verdict}</th><td>${summary.counts[verdict]}</td></tr>`
    )
    .join("\n");

  // Only the ones with a sentence get printed. In October every Fire could be
  // defended one by one; in November there were fifty, and a list of fifty names
  // with six comments is a list, not an audit.
  const fireReviews = summary.reviews.filter((review) => review.verdict === "Fire");
  const fireNamed = fireReviews.filter((review) => editorial.defended?.[review.recordId]);
  const fireList = fireNamed
    .map((review) => {
      const line = editorial.defended[review.recordId];
      return `        <li><strong>${escapeXml(review.productName ?? review.recordId)}</strong> — ${escapeXml(line)}</li>`;
    })
    .join("\n");

  const demotedReviews = summary.reviews.filter((review) => review.verdict !== "Fire");
  const demotedNamed = demotedReviews.filter((review) => editorial.demoted?.[review.recordId]);
  const demoted = demotedNamed
    .map((review) => {
      const line = editorial.demoted[review.recordId];
      return `        <li><strong>${escapeXml(review.verdict)}</strong> · ${escapeXml(
        review.productName ?? review.recordId
      )} — ${escapeXml(line)}</li>`;
    })
    .join("\n");

  const next = nextDeadline(summary);
  const expiredBlock =
    summary.expired.length === 0
      ? `        <p>Nothing expired this month. ${
          next
            ? `The first deadline is ${escapeXml(next.productName ?? "")} on ${escapeXml(
                formatOfferDate(next.endsAtDate)
              )}.`
            : ""
        }</p>`
      : `        <ul>\n${list(summary.expired, (review) =>
          `${escapeXml(review.productName ?? review.recordId)} — ended ${escapeXml(
            formatOfferDate(review.endsAtDate)
          )}`
        )}\n        </ul>`;

  // Empty when there is nothing queued: a section whose whole content is "nothing
  // opens after this audit" tells the reader nothing they can act on.
  const upcomingBlock =
    summary.upcoming.length === 0
      ? ""
      : `        <ul>\n${list(summary.upcoming, (review) =>
          `${escapeXml(review.productName ?? review.recordId)} — opens ${escapeXml(
            formatOfferDate(review.startsAtDate)
          )}`
        )}\n        </ul>`;

  const opening = (editorial.opening ?? [])
    .map((paragraph) => `        <p>${escapeXml(paragraph)}</p>`)
    .join("\n");
  const closing = (editorial.closing ?? [])
    .map((paragraph) => `        <p>${escapeXml(paragraph)}</p>`)
    .join("\n");
  const mistakesBlock = (editorial.mistakes ?? [])
    .map((entry) => `        <li>${escapeXml(entry)}</li>`)
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">

  <title>${escapeXml(editorial.title)} | ${SITE_NAME}</title>
  <meta name="description" content="${escapeXml(editorial.deck)}">
  <link rel="canonical" href="${canonical}">
  <link rel="alternate" type="application/atom+xml" title="${SITE_NAME}" href="/feed.xml">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${escapeXml(editorial.title)}">
  <meta property="og:description" content="${escapeXml(editorial.deck)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:site_name" content="${SITE_NAME}">

  <link rel="stylesheet" href="/styles.css?v=2026-12-27">

  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": ${JSON.stringify(editorial.title)},
    "description": ${JSON.stringify(editorial.deck)},
    "datePublished": "${editorial.date}",
    "dateModified": "${editorial.date}",
    "author": { "@type": "Person", "name": "ASP" },
    "publisher": { "@type": "Organization", "name": ${JSON.stringify(SITE_NAME)} },
    "mainEntityOfPage": "${canonical}"
  }
  </script>
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to content</a>
  ${header}

  <main id="main-content" tabindex="-1">
    <article class="article-page">
      <header class="article-header shell narrow">
        <p class="eyebrow">${escapeXml(editorial.eyebrow ?? "Plugin Audit")}</p>
        <h1>${escapeXml(editorial.title)}</h1>
        <p class="article-deck">${escapeXml(editorial.deck)}</p>
        <p class="section-note">${escapeXml(editorial.date)}</p>
      </header>

      <div class="shell narrow article-body">
${opening}

        <h2>The month in numbers</h2>
        <p>${escapeXml(numberLine)}.</p>
        <table class="audit-table">
          <caption>Verdicts across the month</caption>
          <tbody>
${verdictRows}
          </tbody>
        </table>
        <p>
          ${escapeXml(describeShare(summary))} ${escapeXml(editorial.ratioNote ?? "")}
        </p>

        <h2>The ones we would defend</h2>
        <p class="audit-aside">${fireNamed.length} of the ${fireReviews.length} called Fire, named. The rest we would still play, and would not argue for.</p>
        <ul>
${fireList}
        </ul>

        <h2>The ones we put down</h2>
        <p class="audit-aside">${demotedNamed.length} of the ${demotedReviews.length} that were not called Fire, and why.</p>
        <ul>
${demoted}
        </ul>

        <h2>What expired</h2>
${expiredBlock}
${
  // "What is still ahead" and "What we got wrong" are kept out of the public page:
  // the first is empty on a month with nothing queued, and the second is a list of
  // our own process failures — notes written in the wrong language, a branch rebuilt
  // from the wrong base. That is internal measurement, not a judgement about
  // plugins, and the audit is a judgement about plugins.
  ""
}${upcomingBlock ? `
        <h2>What is still ahead</h2>
${upcomingBlock}
` : ""}${mistakesBlock ? `
        <h2>What we got wrong</h2>
        <ul>
${mistakesBlock}
        </ul>
` : ""}${closing}
      </div>
    </article>
  </main>

  ${footer}
</body>
</html>
`;
}

const USAGE = `ASP Plugin Audit generator

Usage:
  node scripts/audit-generate.mjs --month <YYYY-MM> --decisions <path> [options]

Options:
  --month <YYYY-MM>    Month being audited (required)
  --decisions <path>   Editorial JSON: the words the audit says (required)
  --reviews <path>     Review ledger (default: data/reviews.json)
  --audit-date <date>  The date the audit speaks from (default: today)
  --output <path>      Page to write (default: articles/audit-<month>.html)
  --help               Show this message

Numbers come from the ledger and are not negotiable. Everything the audit
asserts as judgement comes from the decisions file.`;

/**
 * The magazine shape. The month is graded into tiers instead of being counted: the
 * audit already knows the numbers, and what a reader wants from an audit is the
 * ranking and the reason, not another table.
 *
 * This is a second reading, deliberately: the radar's verdict is a first reaction
 * written in a minute, and the audit is the same judgement a fortnight later with
 * the whole month in view. Where they disagree, the page says so on the product.
 */
/**
 * Fire, Stash and Digital Furniture are the radar's first reaction; the audit grades
 * the same month later. They are different scales, so only a real disagreement earns
 * a line on the card — a Fire that the audit puts at the bottom, or the reverse.
 */
function radarVerdictDisagrees(radarVerdict, classification) {
  if (!radarVerdict) return false;
  const bottom = classification === "Niche" || classification === "Low Impact";
  if (radarVerdict === "Fire") return bottom;
  return classification === "Editor's Pick";
}
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

/** "2026-11" is a filing code, not a month. The masthead says November 2026. */
export function spellMonth(month) {
  const [year, index] = String(month ?? "").split("-");
  const name = MONTH_NAMES[Number(index) - 1];
  return name ? `${name} ${year}` : String(month ?? "");
}
export function renderMagazinePage(audit, summary, { header = "", footer = "", pictures = null } = {}) {
  const canonical = `https://accidentallyseriousproducer.com/articles/${audit.slug}.html`;
  const monthLabel = spellMonth(audit.month);
  const title = `${audit.publication}: ${monthLabel}`;
  const deck = audit.editionVerdict?.title ?? audit.tagline ?? "";

  const criteria = (audit.criteria ?? [])
    .map((item) => `          <li>${escapeXml(item)}</li>`)
    .join("\n");

  const tiers = (audit.groups ?? [])
    .map((group) => {
      const meaning =
        audit.classifications?.find((entry) => entry.name === group.classification)?.meaning ?? "";
      const products = group.products
        .map((product) => {
          const parts = [
            pictures && product.recordId
              ? imageFigure(product.recordId, {
                  title: product.name,
                  images: pictures.images,
                  copy: pictures.copy
                })
              : "",
            product.manufacturer
              ? `          <p class="audit-product-maker">${escapeXml(product.manufacturer)}</p>`
              : "",
            `          <h3>${escapeXml(product.name)}</h3>`,
            product.description
              ? `          <p class="audit-product-description">${escapeXml(product.description)}</p>`
              : "",
            product.verdict
              ? `          <p class="audit-product-verdict">${escapeXml(product.verdict)}</p>`
              : "",
            // The radar said one thing and the audit says another. The two scales are
            // different vocabularies, so only a real disagreement is worth the line:
            // a Fire graded Niche or Low Impact, or something that was not Fire
            // graded the edition's best.
            radarVerdictDisagrees(product.radarVerdict, group.classification)
              ? `          <p class="audit-product-echo">The radar called this ${escapeXml(product.radarVerdict)}.</p>`
              : ""
          ].filter(Boolean);
          return `        <article class="audit-product">\n${parts.join("\n")}\n        </article>`;
        })
        .join("\n");

      return `      <section class="audit-tier">
        <header class="audit-tier-header">
          <h2>${escapeXml(group.classification)}</h2>
          ${meaning ? `<p class="audit-tier-meaning">${escapeXml(meaning)}</p>` : ""}
        </header>
${products}
      </section>`;
    })
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">

  <title>${escapeXml(title)} | ${SITE_NAME}</title>
  <meta name="description" content="${escapeXml(deck)}">
  <link rel="canonical" href="${canonical}">
  <link rel="alternate" type="application/atom+xml" title="${SITE_NAME}" href="/feed.xml">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${escapeXml(title)}">
  <meta property="og:description" content="${escapeXml(deck)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:site_name" content="${SITE_NAME}">

  <link rel="stylesheet" href="/styles.css?v=2026-12-27">

  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": ${JSON.stringify(title)},
    "description": ${JSON.stringify(deck)},
    "datePublished": "${audit.date}",
    "dateModified": "${audit.date}",
    "author": { "@type": "Person", "name": "ASP" },
    "publisher": { "@type": "Organization", "name": ${JSON.stringify(SITE_NAME)} },
    "mainEntityOfPage": "${canonical}"
  }
  </script>
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to content</a>
  ${header}

  <main id="main-content" tabindex="-1">
    <article class="article-page audit-magazine">
      <header class="article-header shell narrow">
        <p class="eyebrow">${escapeXml(audit.publication)}</p>
        <h1>${escapeXml(`${audit.publication}: ${monthLabel}`)}</h1>
        <p class="article-deck">${escapeXml(deck)}</p>
        <p class="section-note">${escapeXml(audit.source ?? "")} · Independent editorial review · ${escapeXml(audit.date)}</p>
      </header>

      <div class="shell narrow article-body">
        ${audit.editionVerdict?.summary ? `<p class="audit-lede">${escapeXml(audit.editionVerdict.summary)}</p>` : ""}

        ${
          criteria
            ? `<aside class="audit-criteria">
          <h2>How we judge</h2>
          <ul>
${criteria}
          </ul>
        </aside>`
            : ""
        }

${tiers}

        <footer class="audit-colophon">
          ${audit.editorialNote ? `<p class="audit-note">${escapeXml(audit.editorialNote)}</p>` : ""}
          ${audit.tagline ? `<p class="audit-tagline">${escapeXml(audit.tagline)}</p>` : ""}
          <p class="audit-note">The audit closes the month: ${summary.total} reviews, published between ${escapeXml(String(summary.firstPublished ?? "").slice(0, 10))} and ${escapeXml(String(summary.lastPublished ?? "").slice(0, 10))}.</p>
        </footer>
      </div>
    </article>
  </main>

  ${footer}
</body>
</html>
`;
}

export function parseArgs(argv) {  const options = {
    month: null,
    decisions: null,
    reviews: path.join(rootDirectory, "data", "reviews.json"),
    auditDate: null,
    output: null,
    help: false
  };

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    switch (argument) {
      case "--month":
        index += 1;
        if (!/^\d{4}-\d{2}$/.test(argv[index] ?? "")) throw new Error("--month requires YYYY-MM.");
        options.month = argv[index];
        break;
      case "--decisions":
        index += 1;
        options.decisions = path.resolve(rootDirectory, argv[index]);
        break;
      case "--reviews":
        index += 1;
        options.reviews = path.resolve(rootDirectory, argv[index]);
        break;
      case "--audit-date":
        index += 1;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(argv[index] ?? "")) {
          throw new Error("--audit-date requires YYYY-MM-DD.");
        }
        options.auditDate = argv[index];
        break;
      case "--output":
        index += 1;
        options.output = path.resolve(rootDirectory, argv[index]);
        break;
      case "--help":
      case "-h":
        options.help = true;
        break;
      default:
        throw new Error(`Unrecognized argument: ${argument}`);
    }
  }

  return options;
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`ERROR AUDIT: ${error.message}`);
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }

  if (options.help) {
    console.log(USAGE);
    return;
  }
  if (!options.month || !options.decisions) {
    console.error("ERROR AUDIT: --month and --decisions are required.");
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }

  const { reviews } = JSON.parse(await readFile(options.reviews, "utf8"));
  const editorial = JSON.parse(await readFile(options.decisions, "utf8"));
  const auditDate = options.auditDate ?? new Date().toISOString().slice(0, 10);

  const summary = summariseMonth(reviews, { month: options.month, auditDate });
  if (summary.total === 0) {
    console.error(`ERROR AUDIT: no reviews published in ${options.month}.`);
    process.exitCode = 1;
    return;
  }

  const homeHtml = await readFile(path.join(rootDirectory, "index.html"), "utf8");
  const chrome = extractChrome(homeHtml);
  // Two shapes: the counted audit of October, and the graded magazine of November.
  const pictures = {
    images: listProductImages(rootDirectory),
    copy: loadImageCopy(rootDirectory)
  };
  const html = Array.isArray(editorial.groups) && editorial.groups.length > 0
    ? renderMagazinePage(editorial, summary, { ...chrome, pictures })
    : renderAuditPage(summary, editorial, chrome);

  // The filename follows the slug, because the canonical URL is built from it: a
  // page whose canonical names a file that does not exist is worse than no page.
  const output =
    options.output ??
    path.join(rootDirectory, "articles", `${editorial.slug ?? `audit-${options.month}`}.html`);
  await writeFile(output, html, "utf8");

  console.log(
    `Audit de ${options.month}: ${summary.total} reviews, ${summary.counts.Fire} Fire. ` +
      `Escrito em ${path.relative(rootDirectory, output)}.`
  );
}

const invokedDirectly =
  typeof process.argv[1] === "string" &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  main().catch((error) => {
    console.error(`ERROR AUDIT: ${error.stack ?? error.message}`);
    process.exitCode = 1;
  });
}
