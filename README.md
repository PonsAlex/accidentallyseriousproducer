# Accidentally Serious Producer

**Accidentally Serious Producer (ASP)** is an independent editorial project about
music-production tools: the free ones, the ones on offer, and the ones worth
ignoring on purpose.

The public site is a dependency-free static application deployed with Cloudflare
Pages. This repository holds the site, the editorial data and the pipeline that
turns a vendor page into a published review.

> Editorial first. Affiliate second.

## What the site is

Four kinds of page, and they answer different questions.

| Page | Question it answers | Rhythm |
| --- | --- | --- |
| **Radar** (`articles/radar-<month>-<yy>.html`) | What did we find this month? | One per month, growing daily |
| **Deals** (`/deals/`) | What is on offer right now? | Continuous, expires by itself |
| **Plugin Audit** (`articles/audit-<month>-<yy>.html`) | What did we actually think? | One per month, closes the radar |
| **Guide** (`/fire-or-nah.html`) | What do the words mean? | Fixed |

Everything is HTML, CSS, ES modules, Web Components, JSON and localStorage. No
framework, no build tool, no database, no server. `npm run build` writes `dist/`.

## Who decides what

Four responsibilities, kept apart on purpose:

1. **Evidence collection** — read the vendor's page and record what it says.
2. **Interpretation** — what the thing is, in one paragraph a reader can use.
3. **Editorial judgment** — the Verdict, and whether it ships at all.
4. **Publication** — the merge.

The pipeline does 1 and 2. It does not do 3 or 4, ever. A script may validate that
a fact is present; it may not decide the fact is unimportant.

**The editor owns three things no automation may touch:** the Verdict, the merge,
and urgency. Everything else is negotiable in a way those are not.

## The vocabulary

**Verdict — what we think.**

- **Fire** — install it now.
- **Stash** — worth keeping, for a specific job.
- **Digital Furniture** — works, and occupies space on the screen and in the mind.
- **Nah** — skip it, and the review says why.
- **???** — not a judgment. An admission: the radar may publish something whose
  name is not public yet, and calling that Fire or Stash would be inventing an
  opinion about a product nobody has seen.

**Status — what is happening.** `Free`, `Breaking`, `New Release`, `Last Chance`,
`Updated`, `Call an Ambulance`. Status describes the offer; Verdict describes the
plugin. They are independent, and a card carries both.

Automation may propose a Status from the offer facts. It never sets a Verdict.

## The rules

Written down because each one was learned the hard way, and a rule that lives only
in a conversation does not survive the next session.

### Publishing

**The queue grows until 20:00 BRT.** Findings accumulate during the day; at 20:00
whatever is ready and cleared goes up in one cut.

**Nothing ready, nothing published.** A quiet day produces no page, and saying so
in one line is the whole output. The schedule is a rhythm, not a quota.

**A furo ships in its own pull request, merged on the spot.** Not bundled into the
evening cut, not held behind a pending change. The word is the editor's, and it
means the finding is time-sensitive enough that the delay is the damage.

**Published and buried is not published.** A furo is only shipped when it is at the
top of the page it lands on. This was misunderstood twice, both times the same way:
the item merged promptly into a page that still ordered reviews oldest-first, and
went live in fifty-fifth place. The radar now reads newest first precisely so that
this cannot happen again.

**Partner promotions are the standing exception.** Items from **W. A. Production**,
**Carbonated**, **Sound Morph**, **Plugin Boutique**, **Gumroad** and the rest of
the partner shelf ship the moment they are verified, without waiting for 20:00 and
without the editor saying so each time. A sale that runs for a week and appears on
our page on day three is worth less to them and to the reader. The exception is per
partner, not per feeling.

### Review

**Nothing is merged without the editor reading it.** The pull request is the
deliverable: the writer opens it, the editor reviews and authorises publication.
Automatic merge is off. It saved minutes and cost credibility — a correction
published live reads as carelessness, whatever the correction was for.

**The editor sends the link and a print of the whole page; the writer extracts the
facts and the picture.** The print is the source of record: it is what the vendor
actually shows, including what the HTML hides — a countdown rendered by script, a
price inside a tag, a format list in a tab. Three separate corrections in one week
came from a print contradicting the text.

**The picture comes out of the print whole and uncropped.** The card holds it and
centres it; clicking opens it at its own resolution. Cropping happens in the
container, never in the file — the first six images were ruined by resizing them to
fit before they ever reached a browser.

**The second pass is part of the method, not a failure of it.** The editor reviews
the result and sends back whatever came out badly. Eight of the first ten pictures
needed it.

**When the fact is not on the page, ask for the screen before changing anything.**
Some vendors put the price, the deadline or the tier on an image rather than in the
text. A text reader cannot see either. The rule is not "guess and correct later" and
not "publish without it" — it is to stop and ask, because the editor is looking at
it.

**A bot block is the same case, not a rejection.** When a site answers a scripted
request with Cloudflare's "just a moment" or a press-and-hold, the page is not
empty, it is unreadable from here. Two items were logged as rejected for most of a
day while the editor had the page open.

**A record that cannot be dated cannot be published.** Every offer carries an end
date or a declared absence of one. Inventing a plausible deadline is the one error
this project treats as fatal, and it happened twice in a single week — once by
extrapolating one product's countdown to a whole campaign, which the vendor's own
screenshots then contradicted one product at a time.

### Cards

**Plugin Boutique's brand sales get one card each, priced from the bottom.** A brand
sale is a catalogue, not an offer: "up to 87% off" describes a shelf. The card names
the cheapest item, its real price, its discount, its own deadline, and puts **from**
in front of the number because it is saying where that brand's sale starts.

```
FabFilter Micro   from US$ 26   was US$ 35   25% off until 1 December
```

**A bundled gift is described as "buy x, get x + y", priced at the cheapest entry.**
The card leads with the smallest purchase that unlocks the gift, because the
reader's question is "how little do I have to spend to get it".

**A zero price prints "Free", and a historical price is not a current one.** A
plugin that used to cost $189 and is now permanently free does not show a struck
price: the history belongs in the sentence, not in the data.

### The month

**One radar per month.** It accumulates until the audit closes it.

**The audit closes the month it audits.** Once `data/audits/<month>.json` is
published, that radar is finished: nothing else lands in it, and the count is frozen
at whatever the audit stated. The check is mechanical — the test suite fails if a
review carries a publication date later than its month's audit, unless the audit
declares `closesMonth: true` and is right about it.

October is the exception that named the rule: its audit went out on the 25th and the
radar kept running for six more days, so the page said twelve while the month said
eighteen. From November on it does not happen.

**The audit's shape is the November 2026 edition.** `data/audits/2026-11.json` is
the template, and later months copy it unless the editor asks for something else:

```
masthead        Plugin Audit: <Month> <Year>, decked with the edition's verdict
lede            one paragraph: what the month argued, not what it counted
criteria        the five we judge by, stated once
five tiers      Editor's Pick · Worth Exploring · Interesting · Niche · Low Impact,
                each with its meaning and its products
product         maker in small caps, name, what it is, the sentence giving the grade
divergence      where the audit and the radar disagree in a way a reader would
                notice, the card says so — "The radar called this Fire."
colophon        the editorial note and the tagline
```

It is a judgement about plugins, not a report on the pipeline: no numbers table, no
list of what expired, and nothing about how the site is built. Those live in the
deals page, the radar and the commits.

## What is running today

```
radar       November 2026   104 reviews   closed by its audit
            December 2026    33 reviews   open, images on every card
audits      October 2026     counted form (12 reviews, the old shape)
            November 2026    graded form (104 reviews, 25 products, 6 tiers entries)
deals       50 promotions · 7 active · the rest expired and filtered out
catalogue   215 products · 215 links · 147 programmes
images      33 files in assets/products/, one per December card
tests       350
```

## Repository

```text
/
├── index.html                     # Homepage, hero points at the newest radar
├── fire-or-nah.html               # The guide: what the verdicts mean
├── about.html · privacy.html · affiliate-disclosure.html · 404.html
├── console.html                   # Visual editorial console (local editing)
├── styles.css
├── articles/                      # radar-<month>-<yy>.html · audit-<month>-<yy>.html
├── deals/                         # Public promotion index
├── affiliate-redirect/            # Safe /go/ intermediary
├── assets/
│   ├── products/                  # Product pictures, one file per review record
│   ├── content-blocks.mjs         # Versioned editorial state and transitions
│   ├── editorial-console.mjs      # Console editing and local persistence
│   ├── affiliate-*.mjs            # Cards, data loading, /go/ resolution
│   ├── product-lightbox.mjs       # Click to open a product picture full size
│   └── discovery.mjs              # Archive index, feed, sitemap
├── data/
│   ├── affiliate-programs.json    # Merchants and programme rules
│   ├── products.json              # Reusable product records
│   ├── affiliate-links.json       # Reviewed destinations and fallbacks
│   ├── promotions.json            # Time-bounded offer facts
│   ├── reviews.json               # The ledger: every published review
│   ├── product-images.json        # Alt text and credit, keyed by review record
│   └── audits/<month>.json        # The editorial words of each audit
├── docs/                          # Contracts: data, evidence package, Jev, console
├── scripts/                       # Validation, generation, build
└── tests/                         # Node test suite
```

## Data model

Production data is separated into sources, and each one answers one question:

- `affiliate-programs.json` — who the merchant is and what the programme allows;
- `products.json` — the durable object, independent of any offer;
- `affiliate-links.json` — the reviewed destination, with an explicit fallback;
- `promotions.json` — the offer: price, dates, confidence, publication state;
- `reviews.json` — the ledger of what was published, when, with which verdict;
- `product-images.json` — alt text and credit, keyed by review record id.

A product picture is a file in `assets/products/` named after the review's record
id. Dropping the file is the whole act of adding a picture — there is no manifest to
keep in sync with a folder, because the two would drift within a week. The build
derives `data/product-images.json` for the browser, mapping review records to
product ids so the deals page never has to know what a record is.

The renderer withholds drafts, records that still require review, and anything with
an inconsistent shape. Registering a programme does not authorise a product, a link
or an offer to be published.

See [the affiliate and promotion data contract](docs/affiliate-data-contract.md).

## Pipeline

The order a finding travels, from a vendor page to a published card:

```text
vendor page
  → evidence package JSON        written by hand or by an intake tool
  → npm run validate:input       refuses editorial authority, credentials, redaction
  → npm run jev:adapt            package → editorial records + a review checklist
  → npm run publish:scaffold     writes programme, product and link; --apply to keep
  → npm run jev:fill             facts and copy into the console state
  → article:generate --decisions renders the page from the state
  → npm run build                expiry pass, archive, feed, sitemap, dist/
```

Commands worth knowing:

```bash
npm run validate:data       # affiliate catalog invariants
npm run expire:check        # what has expired and what is pending
npm run audit:generate      # the monthly Plugin Audit page
npm run build               # validate, apply expiry, write dist/
npm test                    # 350 tests, the contract included
npm run lint
```

`article:generate` refuses to render a block without a Verdict: the site's premise
is that a human decided. Decisions travel in one small file:

```json
{
  "product-review-epica-audio-denoiser": {
    "verdict": "Fire",
    "status": "Free",
    "note": "One sentence that becomes the Verdict line on the page."
  }
}
```

`--only` publishes a subset; `--state-out` writes the state back with the decisions
applied so both stay in step. Regeneration is idempotent: running it again with one
more review produces the same page, larger.

`/go/*` resolves through `/affiliate-redirect/`. It is not an open redirect and does
not bypass link review.

## Build and deployment

`npm run build` validates the public boundary and the affiliate data, applies expiry
to the published pages, and writes a deployable static copy to `dist/`.

GitHub Actions runs lint, tests and build on every pull request and every push to
`main`. Cloudflare Pages deploys separately and is slower than CI: a merge is not a
deployment until the page has been fetched and checked.

Security headers and route behaviour live in `_headers` and `_redirects`.

## Change policy

1. Create a focused branch from the current `main` — fetch first, always.
2. Change only the intended files.
3. Run lint, tests and build.
4. Open a pull request whose body explains what changed and why.
5. The editor reviews and authorises the merge. Nobody merges their own work
   unreviewed.

Two habits that cost real time and are now rules: **never stack a pull request on
another open branch** — a squash merge rewrites the commits and the child conflicts
— and **verify the artefact, not the command output**: section counts, image counts
and the served page, never the exit code alone.

Editorial article bodies must not be rewritten as a side effect of infrastructure,
taxonomy or affiliate changes.

## Private boundary

This is a public repository. Real candidates, sender information, email subjects,
extracted links and review material stay in private runtime storage outside it.
`data/inbox/` contains anonymised examples only.

The repository must never contain tokens, passwords, cookies, private keys, complete
email bodies, subscriber or payout data, or unsanitised review material. Lint,
validation and build fail if candidate or runtime files appear inside the project.

## Dormant, not deleted

`.github/workflows/editorial-advance.yml` still listens for an exact `/advance`
comment on an issue and moves items between stages on a project board. It has not
been used since the pipeline moved to the command line, it fires and skips on every
issue comment, and it does nothing else. It is left in place rather than deleted
because removing it is a decision about the board, not about the site.

## Open questions

Recorded rather than quietly carried:

- **The audit date sits before the month ends.** The last Sunday of November was the
  29th, which leaves the 30th belonging to a month already closed. The audit should
  probably move to the last day of the month.
- **December is on pace for ~150 reviews.** A format built for 25 graded products
  will not hold that many without a second tier or a longer page.
- **The shelf empties when partners go quiet.** After 7 December the deals index
  falls to a handful of cards unless new campaigns arrive, and nothing about the
  site is wrong when that happens — it just looks thin.
- **Older radars have no pictures.** The image pipeline arrived in December; the 104
  November cards and the October set still have none.

## Legal note

The privacy and affiliate disclosure pages are practical project documents, not legal
advice. A verified contact method and appropriate legal review are required before
collecting form submissions, newsletter subscriptions, account data or other
personal information.
