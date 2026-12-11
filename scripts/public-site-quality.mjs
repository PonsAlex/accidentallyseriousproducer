import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const IGNORED_PAGES = new Set(["console.html"]);

function decodeEntities(value) {
  return String(value ?? "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&");
}

function readAttributes(tag) {
  const attributes = new Map();
  const pattern = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  for (const match of tag.matchAll(pattern)) {
    attributes.set(
      match[1].toLowerCase(),
      decodeEntities(match[2] ?? match[3] ?? match[4] ?? "")
    );
  }
  return attributes;
}

function textContent(markup) {
  return decodeEntities(
    String(markup ?? "")
      .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
      .replace(/<[^>]*>/g, " ")
  ).replace(/\s+/g, " ").trim();
}

function collectIds(html) {
  return new Set(
    [...html.matchAll(/\bid\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)]
      .map((match) => decodeEntities(match[1] ?? match[2] ?? match[3] ?? ""))
      .filter(Boolean)
  );
}

function hasAccessibleName(attributes, contents, idText) {
  if (attributes.get("aria-label")?.trim()) return true;
  if (attributes.get("title")?.trim()) return true;

  const labelledBy = attributes.get("aria-labelledby")?.trim();
  if (labelledBy) {
    const name = labelledBy
      .split(/\s+/)
      .map((id) => idText.get(id) ?? "")
      .join(" ")
      .trim();
    if (name) return true;
  }

  if (textContent(contents)) return true;
  for (const match of contents.matchAll(/<img\b[^>]*>/gi)) {
    if (readAttributes(match[0]).get("alt")?.trim()) return true;
  }
  for (const match of contents.matchAll(/<svg\b[\s\S]*?<\/svg>/gi)) {
    if (/<title\b[^>]*>[\s\S]*?\S[\s\S]*?<\/title>/i.test(match[0])) return true;
  }
  return false;
}

async function collectHtmlFiles(directory, relativeDirectory = "") {
  const results = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      results.push(
        ...(await collectHtmlFiles(
          path.join(directory, entry.name),
          path.join(relativeDirectory, entry.name)
        ))
      );
    } else if (
      entry.isFile() &&
      entry.name.endsWith(".html") &&
      !IGNORED_PAGES.has(entry.name)
    ) {
      results.push({
        absolutePath: path.join(directory, entry.name),
        relativePath: path.join(relativeDirectory, entry.name)
      });
    }
  }
  return results;
}

async function readRedirects(rootDirectory) {
  let contents;
  try {
    contents = await readFile(path.join(rootDirectory, "_redirects"), "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }

  return contents
    .split(/\r?\n/)
    .map((line) => line.trim().split(/\s+/))
    .filter(([from, to]) => from && to && !from.startsWith("#"))
    .map(([from, to]) => ({ from, to }));
}

function redirectedPath(pathname, redirects) {
  for (const redirect of redirects) {
    if (redirect.from === pathname) return redirect.to;
    if (redirect.from.endsWith("*")) {
      const prefix = redirect.from.slice(0, -1);
      if (pathname.startsWith(prefix)) {
        return redirect.to.replace("*", pathname.slice(prefix.length));
      }
    }
  }
  return null;
}

async function resolvePage(rootDirectory, pathname, redirects) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  const relativePath = decodedPath.replace(/^\/+/, "");
  let candidate = path.join(rootDirectory, relativePath);
  const relativeCandidate = path.relative(rootDirectory, candidate);
  if (
    relativeCandidate === ".." ||
    relativeCandidate.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativeCandidate)
  ) {
    return null;
  }
  try {
    if ((await stat(candidate)).isDirectory()) {
      candidate = path.join(candidate, "index.html");
    }
    await stat(candidate);
    return candidate;
  } catch (error) {
    if (error.code !== "ENOENT" && error.code !== "ENOTDIR") throw error;
  }

  const destination = redirectedPath(decodedPath, redirects);
  if (destination === null) return null;
  return resolvePage(rootDirectory, destination, []);
}

function inspectPage(relativePath, html) {
  const errors = [];
  const allIds = [
    ...html.matchAll(/\bid\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)
  ].map((match) => decodeEntities(match[1] ?? match[2] ?? match[3] ?? ""));
  const ids = new Set(allIds);
  for (const id of new Set(allIds.filter((value, index) => allIds.indexOf(value) !== index))) {
    errors.push(`${relativePath}: duplicate id "${id}".`);
  }
  const title = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1];
  if (!/<html\b[^>]*\blang\s*=\s*["'][^"']+["']/i.test(html)) {
    errors.push(`${relativePath}: missing document language.`);
  }
  if (!textContent(title)) {
    errors.push(`${relativePath}: missing or empty page title.`);
  }

  const mainLandmarks = [...html.matchAll(
    /<(?:main\b|[a-z][\w:-]*\b(?=[^>]*\brole\s*=\s*["']main["']))[^>]*>/gi
  )];
  if (mainLandmarks.length !== 1) {
    errors.push(`${relativePath}: expected exactly one main landmark.`);
  }
  if ([...html.matchAll(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi)].length !== 1) {
    errors.push(`${relativePath}: expected exactly one page-level heading.`);
  }

  const idText = new Map();
  for (const match of html.matchAll(/<([a-z][\w:-]*)\b([^>]*)>([\s\S]*?)<\/\1>/gi)) {
    const attributes = readAttributes(match[0].slice(0, match[0].indexOf(">") + 1));
    const id = attributes.get("id");
    if (id) idText.set(id, textContent(match[3]));
  }

  const skipLink = [...html.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/gi)]
    .map((match) => ({ tag: match[0], attributes: readAttributes(match[0].slice(0, match[0].indexOf(">") + 1)) }))
    .find(({ attributes }) =>
      (attributes.get("class") ?? "").split(/\s+/).includes("skip-link")
    );
  if (!skipLink) {
    errors.push(`${relativePath}: missing skip link.`);
  } else {
    const target = skipLink.attributes.get("href")?.match(/^#(.+)$/)?.[1];
    if (!target || !ids.has(target)) {
      errors.push(`${relativePath}: skip link target does not exist.`);
    }
  }

  for (const match of html.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/gi)) {
    const openingTag = match[0].slice(0, match[0].indexOf(">") + 1);
    const attributes = readAttributes(openingTag);
    if (!hasAccessibleName(attributes, match[0].slice(openingTag.length, -4), idText)) {
      errors.push(`${relativePath}: link has no accessible name.`);
    }
  }

  for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
    if (!readAttributes(match[0]).has("alt")) {
      errors.push(`${relativePath}: image is missing alt text.`);
    }
  }

  for (const match of html.matchAll(/<nav\b[^>]*>/gi)) {
    const attributes = readAttributes(match[0]);
    if (!hasAccessibleName(attributes, "", idText)) {
      errors.push(`${relativePath}: navigation landmark has no accessible name.`);
    }
  }

  return errors;
}

/**
 * Check built or source HTML pages for broken local destinations and key
 * landmark, link-name, image-alt and document-language regressions.
 */
export async function validatePublicSite(rootDirectory) {
  const pages = await collectHtmlFiles(rootDirectory);
  const redirects = await readRedirects(rootDirectory);
  const errors = [];
  const idByPath = new Map();

  for (const page of pages) {
    const html = await readFile(page.absolutePath, "utf8");
    idByPath.set(page.absolutePath, collectIds(html));
    errors.push(...inspectPage(page.relativePath, html));
  }

  for (const page of pages) {
    const html = await readFile(page.absolutePath, "utf8");
    for (const match of html.matchAll(/<a\b[^>]*>/gi)) {
      const attributes = readAttributes(match[0]);
      const href = attributes.get("href")?.trim();
      if (href === undefined) continue;
      if (href === "") {
        errors.push(`${page.relativePath}: link has an empty destination.`);
        continue;
      }
      if (href.startsWith("#")) {
        if (href.length > 1) {
          let fragment;
          try {
            fragment = decodeURIComponent(href.slice(1));
          } catch {
            fragment = href.slice(1);
          }
          if (!idByPath.get(page.absolutePath).has(fragment)) {
            errors.push(`${page.relativePath}: link fragment "${href}" does not exist.`);
          }
        }
        continue;
      }
      if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(href)) continue;

      let destination;
      const currentPath = page.relativePath.split(path.sep).join("/");
      try {
        destination = new URL(
          href,
          `https://asp.invalid/${currentPath}`
        );
      } catch {
        errors.push(`${page.relativePath}: invalid link URL "${href}".`);
        continue;
      }
      if (destination.origin !== "https://asp.invalid") continue;

      const target = await resolvePage(rootDirectory, destination.pathname, redirects);
      if (target === null) {
        errors.push(`${page.relativePath}: internal link "${href}" has no destination.`);
        continue;
      }

      if (destination.hash) {
        let fragment;
        try {
          fragment = decodeURIComponent(destination.hash.slice(1));
        } catch {
          fragment = destination.hash.slice(1);
        }
        if (fragment && !idByPath.get(target)?.has(fragment)) {
          errors.push(`${page.relativePath}: link fragment "${href}" does not exist.`);
        }
      }
    }
  }

  return errors;
}
