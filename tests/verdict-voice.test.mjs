import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";

// A Verdict line states a position. Hedges turn it into a hypothesis: "it looks like
// a solid tool" is not what the reader came for, and six of them in one issue is a tic.
const HEDGES = [
  /\bseems?\b/i,
  /\blooks like\b/i,
  /\bappears to\b/i,
  /\bfeels? like\b/i,
  /\bgives the impression\b/i,
  /\breads like\b/i,
  /\bsounds like\b/i,
  /\bhas potential\b/i,
  /\bprobably\b/i,
  /\bpossibly\b/i,
];

const MONTHS = {
  janeiro: "01", fevereiro: "02", marco: "03", abril: "04", maio: "05", junho: "06",
  julho: "07", agosto: "08", setembro: "09", outubro: "10", novembro: "11", dezembro: "12",
};

function closedMonths() {
  const dir = "data/audits";
  if (!existsSync(dir)) return new Set();
  const closed = new Set();
  for (const file of readdirSync(dir).filter((name) => name.endsWith(".json"))) {
    const audit = JSON.parse(readFileSync(path.join(dir, file), "utf8"));
    // Any published audit finishes its month, whether or not it set closesMonth.
    if (audit.month) closed.add(audit.month);
  }
  return closed;
}

test("verdict lines in an open radar state a position, not a first impression", () => {
  const closed = closedMonths();
  const offenders = [];

  for (const article of readdirSync("articles").filter((name) => /^radar-/.test(name))) {
    const match = article.match(/^radar-([a-z]+)-(\d{2})\.html$/);
    if (match) {
      const month = `20${match[2]}-${MONTHS[match[1]] ?? "??"}`;
      // A closed month is frozen by design: its audit already stated what it stated.
      if (closed.has(month)) continue;
    }

    const html = readFileSync(path.join("articles", article), "utf8");
    for (const section of html.split('<section class="product-review">').slice(1)) {
      const title = (section.match(/<h2>([^<]+)<\/h2>/) ?? [])[1] ?? "(untitled)";
      const note = ((section.match(/class="editorial-note"[^>]*>([\s\S]*?)<\/(p|div)>/) ?? [])[1] ?? "")
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim();
      if (!note) continue;

      for (const hedge of HEDGES) {
        const hit = note.match(hedge);
        if (hit) offenders.push(`${article} · ${title} · "${hit[0]}"`);
      }
    }
  }

  assert.deepEqual(offenders, [], "a verdict line may not hedge");
});
