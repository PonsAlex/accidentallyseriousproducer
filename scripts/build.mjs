import {
  copyFile,
  readdir,
  readFile,
  cp,
  mkdir,
  rm,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  formatValidationReport,
  readAffiliateData,
  validateAffiliateData
} from "./affiliate-validation.mjs";
import { assertPublicCandidateBoundary } from "./public-boundary.mjs";
import { applyExpiry } from "./expire-offers.mjs";
import { buildDiscovery } from "./discovery.mjs";
import { validatePublicSite } from "./public-site-quality.mjs";

const rootDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);
const outputDirectory = path.join(rootDirectory, "dist");

const productionFiles = [
  "404.html",
  "_headers",
  "_redirects",
  "about.html",
  "affiliate-disclosure.html",
  "classic-house-template.html",
  "console.html",
  "fire-or-nah.html",
  "favicon.svg",
  "index.html",
  "privacy.html",
  "styles.css"
];

const productionDirectories = [
  "affiliate-redirect",
  "articles",
  "assets",
  "deals",
  "downloads"
];

const publicDataFiles = [
  "affiliate-programs.json",
  "affiliate-links.json",
  "products.json",
  "promotions.json",
  "deal-radar.json"
];

async function main() {
  await assertPublicCandidateBoundary(rootDirectory);
  const data = await readAffiliateData(rootDirectory);
  const report = validateAffiliateData(data);
  console.log(formatValidationReport(report));

  if (report.errors.length > 0) {
    throw new Error(
      "Build interrompido por erros críticos nos dados afiliados."
    );
  }

  if (
    path.dirname(outputDirectory) !== rootDirectory ||
    path.basename(outputDirectory) !== "dist"
  ) {
    throw new Error("Diretório de saída inválido.");
  }

  await rm(outputDirectory, { recursive: true, force: true });
  await mkdir(outputDirectory, { recursive: true });

  await Promise.all(
    productionFiles.map((filename) =>
      copyFile(
        path.join(rootDirectory, filename),
        path.join(outputDirectory, filename)
      )
    )
  );

  await Promise.all(
    productionDirectories.map((directory) =>
      cp(
        path.join(rootDirectory, directory),
        path.join(outputDirectory, directory),
        { recursive: true }
      )
    )
  );

  const outputDataDirectory = path.join(outputDirectory, "data");
  await mkdir(outputDataDirectory, { recursive: true });
  // The deals page works in product ids; the image files are named after review
  // records. This derived file is the bridge, written at build time so the browser
  // never has to know about record ids at all.
  {
    const { listProductImages, loadImageCopy, recordProductIndex } = await import("./product-images.mjs");
    const images = listProductImages(rootDirectory);
    const copy = loadImageCopy(rootDirectory);
    const recordToProduct = recordProductIndex(rootDirectory);
    const forClient = {};
    for (const [recordId, image] of images) {
      const productId = recordToProduct.get(recordId) ?? recordId;
      forClient[productId] = {
        src: image.src,
        alt: copy[recordId]?.alt ?? null,
        credit: copy[recordId]?.credit ?? null
      };
    }
    await writeFile(
      path.join(outputDataDirectory, "product-images.json"),
      `${JSON.stringify(forClient, null, 2)}\n`,
      "utf8"
    );
  }

  await Promise.all(
    publicDataFiles.map((filename) =>
      copyFile(
        path.join(rootDirectory, "data", filename),
        path.join(outputDataDirectory, filename)
      )
    )
  );

  // Derived here, not remembered from the day the page was generated: an offer
  // whose end date has passed loses its Status and its button in the built page.
  const expiry = await applyExpiry({
    directory: outputDirectory,
    ledgerPath: path.join(rootDirectory, "data", "reviews.json")
  });
  if (expiry.patched.length > 0) {
    console.log(
      `Expiração: ${expiry.patched.length} oferta(s) marcada(s) como encerrada(s) — ${expiry.patched.join(", ")}.`
    );
  }
  if (expiry.pending.length > 0) {
    console.warn(
      `WARN ${expiry.pending.length} oferta(s) vencida(s) sem página publicada: ${expiry.pending.join(", ")}.`
    );
  }

  // The archive index, feed, sitemap and robots are derived from the pages just
  // copied, so a published post cannot be missing from them.
  const discovery = await buildDiscovery({ outputDirectory });

  // The hero button is the one link on the site that must never name a month
  // somebody forgot to update. The build already knows which article is newest, so
  // it rewrites every `data-latest-radar` link instead of warning that it is stale —
  // a warning nobody reads is the same as no check at all.
  if (discovery.home?.newest) {
    const indexPath = path.join(outputDirectory, "index.html");
    const home = await readFile(indexPath, "utf8");
    // The newest article could be an audit; the hero wants the newest radar. The date
    // each radar speaks from is in its own page, so read it rather than guess from a
    // filename that says "december" and sorts nothing.
    const radarDirectory = path.join(outputDirectory, "articles");
    let newestRadar = discovery.home.newest;
    let newestDate = "";
    for (const name of await readdir(radarDirectory)) {
      if (!/^radar-.*\.html$/.test(name)) continue;
      const html = await readFile(path.join(radarDirectory, name), "utf8");
      const match = html.match(/"datePublished":\s*"(\d{4}-\d{2}-\d{2})"/);
      if (match && match[1] > newestDate) {
        newestDate = match[1];
        newestRadar = `/articles/${name}`;
      }
    }
    const rewritten = home.replace(
      /(<a\b[^>]*\bdata-latest-radar\b[^>]*\bhref=")([^"]*)(")/g,
      (match, before, href, after) => `${before}${newestRadar}${after}`
    ).replace(
      /(<a\b[^>]*\bhref=")([^"]*)("[^>]*\bdata-latest-radar\b)/g,
      (match, before, href, after) => `${before}${newestRadar}${after}`
    );
    if (rewritten !== home) {
      await writeFile(indexPath, rewritten, "utf8");
      console.log(`  Home: botão do hero apontado para ${newestRadar}`);
    }
  }
  console.log(
    `Descoberta: ${discovery.articles} artigo(s) no arquivo, feed e sitemap gerados.`
  );
  if (discovery.home?.promoted === false) {
    console.warn(
      `WARN A home não aponta para o post mais recente (${discovery.home.newest}). ` +
        `O arquivo, o feed e o sitemap atualizam sozinhos; o index.html não.`
    );
  }

  const siteQualityErrors = await validatePublicSite(outputDirectory);
  if (siteQualityErrors.length > 0) {
    throw new Error(
      `Public site quality checks failed:\n${siteQualityErrors.join("\n")}`
    );
  }
  console.log("Qualidade pública: navegação interna e verificações semânticas aprovadas.");

  console.log(
    `Build de produção concluído em ${path.relative(rootDirectory, outputDirectory)}.`
  );
}

main().catch((error) => {
  console.error(`ERROR BUILD: ${error.message}`);
  process.exitCode = 1;
});
