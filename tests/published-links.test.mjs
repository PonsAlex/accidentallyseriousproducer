import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

// A published card whose button leads nowhere is the worst kind of broken: the reader
// has already decided to click. This happened four times in one week because the
// catalogue writes and the article generation were separated by a `git reset`, and
// nothing checked the one against the other.
test("every /go/ link in a published article resolves to an active programme", () => {
  const links = JSON.parse(readFileSync("data/affiliate-links.json", "utf8"));
  const programs = JSON.parse(readFileSync("data/affiliate-programs.json", "utf8"));
  const byId = new Map(links.map((link) => [link.id, link]));
  const programById = new Map(programs.map((program) => [program.id, program]));

  const articles = readdirSync("articles").filter((name) => name.endsWith(".html"));
  const broken = [];

  for (const article of articles) {
    const html = readFileSync(path.join("articles", article), "utf8");
    const ids = new Set([...html.matchAll(/href="\/go\/([^"]+)"/g)].map((match) => match[1]));

    for (const id of ids) {
      const link = byId.get(id);
      if (!link) {
        broken.push(`${article} → ${id} (no such link)`);
        continue;
      }
      if (link.status !== "active") {
        broken.push(`${article} → ${id} (link status ${link.status})`);
        continue;
      }
      const program = programById.get(link.programId);
      if (!program || program.status !== "active") {
        broken.push(`${article} → ${id} (programme ${link.programId} is not active)`);
        continue;
      }
      if (!/^https?:\/\//.test(String(link.destinationUrl ?? ""))) {
        broken.push(`${article} → ${id} (destination is not a URL)`);
      }
    }
  }

  assert.deepEqual(broken, [], "published cards must not point at dead /go/ targets");
});
