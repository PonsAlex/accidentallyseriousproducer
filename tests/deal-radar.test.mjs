import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

// The Deal Radar is editorial: entries are written by the editor and keyed by a
// promotion id. A dead id, a missing picture or a duplicate entry is a broken card.
test("deal radar entries point at published promotions and existing files", () => {
  const radar = JSON.parse(readFileSync("data/deal-radar.json", "utf8"));
  const promotions = JSON.parse(readFileSync("data/promotions.json", "utf8"));
  assert.ok(Array.isArray(radar.entries), "deal-radar.json must have an entries array");

  const ids = new Set(promotions.map((promotion) => promotion.id));
  const seen = new Set();
  const problems = [];

  for (const entry of radar.entries) {
    if (seen.has(entry.promotionId)) {
      problems.push(`duplicate entry for ${entry.promotionId}`);
    }
    seen.add(entry.promotionId);

    if (!ids.has(entry.promotionId)) {
      problems.push(`${entry.promotionId}: no such promotion`);
      continue;
    }
    if (typeof entry.title !== "string" || entry.title.trim() === "") {
      problems.push(`${entry.promotionId}: missing title`);
    }
    if (entry.image?.src) {
      const file = path.join(process.cwd(), entry.image.src.replace(/^\//, ""));
      if (!existsSync(file)) {
        problems.push(`${entry.promotionId}: image not found at ${entry.image.src}`);
      }
      if (!entry.image.alt) {
        problems.push(`${entry.promotionId}: image without alt text`);
      }
    }
    if (entry.link?.href && !/^(https?:\/\/|\/)/.test(entry.link.href)) {
      problems.push(`${entry.promotionId}: link is not a URL or a root-relative path`);
    }
  }

  assert.deepEqual(problems, [], "deal radar entries must be sound");
});
