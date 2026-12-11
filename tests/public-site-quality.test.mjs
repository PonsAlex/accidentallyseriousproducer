import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { validatePublicSite } from "../scripts/public-site-quality.mjs";

const VALID_PAGE = `<!doctype html>
<html lang="en">
  <head><title>Campaign</title></head>
  <body>
    <a class="skip-link" href="#main-content">Skip to content</a>
    <header><nav aria-label="Primary navigation"><a href="/">Home</a></nav></header>
    <main id="main-content">
      <h1>Campaign</h1>
      <a href="/articles/campaign.html">Read the campaign</a>
      <a href="/go/offer">Visit offer</a>
      <img src="/cover.webp" alt="Campaign cover">
    </main>
  </body>
</html>`;

async function createSite() {
  const root = await mkdtemp(path.join(tmpdir(), "asp-site-quality-"));
  await mkdir(path.join(root, "articles"), { recursive: true });
  await mkdir(path.join(root, "affiliate-redirect"), { recursive: true });
  await writeFile(path.join(root, "index.html"), VALID_PAGE, "utf8");
  await writeFile(
    path.join(root, "articles", "campaign.html"),
    VALID_PAGE.replace(
      'href="/articles/campaign.html"',
      'href="campaign.html#main-content"'
    ),
    "utf8"
  );
  await writeFile(path.join(root, "affiliate-redirect", "index.html"), VALID_PAGE, "utf8");
  await writeFile(path.join(root, "_redirects"), "/go/* /affiliate-redirect/ 200\n", "utf8");
  return root;
}

test("public site accepts named landmarks and valid internal and redirect links", async (t) => {
  const root = await createSite();
  t.after(() => rm(root, { recursive: true, force: true }));

  assert.deepEqual(await validatePublicSite(root), []);
});

test("public site reports broken links and accessible-name or landmark regressions", async (t) => {
  const root = await createSite();
  t.after(() => rm(root, { recursive: true, force: true }));

  await writeFile(
    path.join(root, "index.html"),
    VALID_PAGE.replace(
      '<a href="/articles/campaign.html">Read the campaign</a>',
      '<a href="/missing.html#missing">Read the missing page</a>' +
        '<a href="/articles/campaign.html#missing">Read the missing section</a>'
    ),
    "utf8"
  );
  await writeFile(
    path.join(root, "articles", "campaign.html"),
    `<!doctype html>
<html><head><title></title></head><body>
  <a class="skip-link" href="#missing-main">Skip</a>
  <nav><a href="/">Home</a></nav>
  <img src="/cover.webp">
  <a href="/"><img alt=""></a>
  <div id="duplicate"></div><div id="duplicate"></div>
</body></html>`,
    "utf8"
  );

  const errors = await validatePublicSite(root);
  assert.ok(errors.some((error) => error.includes('internal link "/missing.html#missing"')));
  assert.ok(errors.some((error) => error.includes('link fragment "/articles/campaign.html#missing"')));
  assert.ok(errors.some((error) => error.includes("missing document language")));
  assert.ok(errors.some((error) => error.includes("missing or empty page title")));
  assert.ok(errors.some((error) => error.includes("main landmark")));
  assert.ok(errors.some((error) => error.includes("page-level heading")));
  assert.ok(errors.some((error) => error.includes("skip link target")));
  assert.ok(errors.some((error) => error.includes("link has no accessible name")));
  assert.ok(errors.some((error) => error.includes("image is missing alt text")));
  assert.ok(errors.some((error) => error.includes("navigation landmark has no accessible name")));
  assert.ok(errors.some((error) => error.includes('duplicate id "duplicate"')));
});
