# ASP Editorial Workflow

This document describes the **current operating workflow** for Accidentally Serious Producer. It supersedes older descriptions of automated editorial pipelines as the day-to-day process. Existing scripts and contracts remain available for technical reference.

## 1. Operating model

ASP is a small, human-led editorial operation. The editor performs research and curation; GPT is the primary editorial assistant; DSH is optional; the editor approves the final content and controls publication.

The process should reduce the time between a useful discovery and a trustworthy publication. It should not create extra administration merely to keep tools or automations busy.

## 2. Research handoff

The editor may submit a discovery as a short message containing any useful combination of:

- source URL(s), preferably the official product, developer or vendor page;
- screenshot(s) showing information that may be missing from page text, such as prices, deadlines, coupon terms, bundles or eligibility;
- the editor's notes about why the item is interesting;
- the editor's initial verdict or intended treatment;
- any known limitations, doubts or details that need checking.

A complete dossier is not required to begin. If an important fact is missing, GPT should identify the gap and ask for the smallest useful clarification rather than guessing.

### Suggested handoff note

```text
Item:
Source link(s):
Screenshots:
My notes:
My verdict / intended treatment:
What I want produced (Deal, Freebie, article, tutorial, Audit candidate):
Questions or uncertainties:
```

## 3. GPT: primary editorial assistant

GPT owns the first editorial pass:

1. identify the item, vendor, product and type of opportunity;
2. inspect the supplied sources and screenshots;
3. distinguish confirmed facts from assumptions, promotional language and missing information;
4. verify time-sensitive facts against the official source where possible;
5. flag inconsistencies in price, currency, dates, coupon, eligibility, licensing or destination;
6. organize the item into the appropriate ASP format;
7. draft concise English copy consistent with the site's tone and standards;
8. report unresolved questions and any source that could not be checked.

GPT may recommend a structure, headline, context or provisional classification. It must preserve the editor's verdict and must not silently replace it. If the editor has not supplied a verdict and one is required, ask or clearly mark any suggestion as provisional.

## 4. DSH: optional second pass

DeepSeek Harness (DSH) is not a required stage and should not receive every item by default.

Use it selectively when:
- GPT has reached a usage limit;
- a task benefits from a second independent opinion;
- a specific technical or editorial question warrants another pass;
- the editor explicitly asks for a comparison.

Avoid sending the same full task to multiple agents without a clear reason. The editor should not have to reconcile competing drafts routinely. GPT remains the default first pass unless the editor changes this policy.

## 5. Human review and revision

The editor checks the proposed content and may:
- approve it;
- request a factual correction;
- request a different angle, length or tone;
- provide missing evidence;
- reject or defer the item.

GPT applies the requested corrections and returns a revised draft. The editor's approval is explicit; silence or a generated checklist is not approval.

## 6. Preview and publication

For repository changes, the approved content is implemented on a focused branch and made available for preview where the repository's deployment integration supports it.

The editor:
1. opens the preview;
2. checks the actual rendered page, images, links, layout and disclosure;
3. requests corrections or approves;
4. reviews the pull request diff;
5. performs the manual merge.

No assistant or automation may merge to `main` or publish autonomously. A passing test suite does not replace visual review or editorial approval.

### Item verification before publication

A passing build says the page rendered, not that the page is correct. Before a post goes up, **every item in it is checked one by one** — not a sample of it. The editor reviews by sampling, so a broken item that nobody sampled is a broken item that stays broken.

For each item:

1. **The link resolves.** The button goes where the card says it goes, and it lands on the product, not on a holding page. `tests/published-links.test.mjs` fails the build when a `/go/` identifier has no active link or programme behind it, but a link can exist and still point at the wrong page.
2. **The price is the vendor's, today.** Free means free at checkout, and the currency is the one the vendor charges.
3. **The deadline is the vendor's, or there is none.** A date read off a counter belongs to that product, not to the campaign around it. When the page does not say, the card says the offer has no stated end — it does not get an invented one.
   **And the deadline is rarely only on the product page.** A campaign banner on the store's home page, a slider image, a "Free until" badge baked into the hero artwork — all of them carry dates the product page's text does not. GForce's OB-EZ read "$ 0.00 — One-time purchase" on its product page and "Free until January 12th" on the store banner above it; the permanent-free card came from reading only one of the two. Treat a product page alone as half the evidence: check the home page, the offers/sale page and the hero image, or ask for the print.
4. **The picture is the vendor's own.** Saved whole and uncropped, with alt text that describes what the image actually shows.
5. **The verdict is the editor's.** No assistant sets a Verdict or a Status.
6. **The item is in the right month, in the right place.** Inside a cut, the editor's priority is the order — highest first, so the item the editor marked "very high" leads the page. Newest first governs the month; priority governs a day's batch. A time-sensitive item goes to the top.
7. **The counts agree.** Sections, figures and resolving links match the number of items the post claims to contain; a figure count below the section count means a missing or misnamed image file.

Two of those seven are checked by the test suite. The other five are the reason a person reads the post before it is merged.

### Project files we distribute

A `.flp` is not a document. In December 2026 Image-Line disclosed a code-execution flaw in the bitmap parser used by FL Studio 2.7 through 2026.1: **opening** a crafted project or ZIP was enough to run code on the machine that opened it. The fix arrived in 2026.2, and older installers are no longer distributed.

That changes what ASP may hand to a reader:

1. **Never open a project file from a vendor during review.** The card describes what the vendor says about it. Nothing about a review requires executing the file, and executing it makes our own process the attack vector.
2. **Never distribute a project built on an unpatched version.** The Classic House template is paused for this reason: it was produced before 2026.2 and now carries a risk we cannot ask a reader to take.
3. **A project returns to distribution only when** it is rebuilt on FL Studio 2026.2 or later, saved with a checksum, and published with the minimum version stated next to the download.
4. **The page never contradicts the button.** If the download is paused, the note beside it says so — a disabled button above a line describing the ZIP as available is the same failure as a dead `/go/` link.

See [Image-Line's advisory](https://support.image-line.com/action/knowledgebase?ans=1020).

For a content draft that is only being prepared in chat, do not create or modify repository files unless the editor asks for implementation.

## 7. Content streams

### Freebies

Verify whether the item is genuinely free and identify any conditions: account registration, newsletter signup, code, minimum purchase, trial period, subscription, limited license or regional restriction. Do not label a paid-with-purchase bundle or a trial as unconditionally free.

### Deals and affiliate promotions

Use the supplier's own materials as the factual source for product details and offer terms. Preserve the supplied price, currency, discount basis, dates, coupon and eligibility rules accurately. ASP may add concise context, but must not invent product specifications, scarcity, savings or endorsements.

Verify the destination URL and affiliate relationship. Keep the required disclosure visible near eligible links. If a screenshot contains a material fact that is not available in text, cite it in the editorial notes and ask the editor to reconfirm it if the image is ambiguous.

**The deals page is a Deal Radar.** Two kinds of thing share the page, and the editor's shorthand names them:

- **PF — Partner Feature**: the card that links to a partner's feature article with its own lists (the W.A. Production and Plugin Boutique cards at the top). A PF is a link to a list, not a deal.
- **DR — Deal Radar**: the curated card stream. One card per promotion named in `data/deal-radar.json` — launches, good deals, the things the editor chose to write about. A DR card uses the monthly radar's card shape but carries **no Verdict**: a deal is the deal, and the price and the date are the argument.

Partner cards sit at the top, then the Deal Radar, then the expired list. A curated promotion moves out of the partner shelf, so it never appears twice on the page. Every other active campaign stays in the partner feature articles, with their lists, and is not exploded into radar cards. This is the model; changes to it are agreed with the editor first.

### Tutorials and practical articles

Prefer a focused problem and a reproducible outcome. Distinguish steps personally tested by the editor from steps summarized from official documentation. Do not claim that a workflow was tested if it was not.

### Plugin Audit

Follow the monthly process in [Plugin Audit](PLUGIN-AUDIT.md). The monthly feature is scheduled for the last Sunday of the month. The schedule is a planning target, not permission to invent tests or conclusions.

## 8. Records and privacy

Only sanitized, publication-ready facts belong in public repository files. Never commit credentials, private email bodies, personal data, payment information, private candidate records or unredacted correspondence.

Keep the current data contracts and validation scripts intact. If a proposed workflow conflicts with an existing contract, stop and explain the conflict rather than bypassing validation.

## 9. Continuous improvement

A process change is worth adopting when it demonstrably:
- saves the editor time;
- improves factual accuracy or editorial quality;
- reduces recurring correction work;
- improves reader usefulness; or
- supports sustainable revenue without compromising editorial independence.

Do not add an automation just because it is technically possible.
