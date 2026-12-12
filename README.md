# Accidentally Serious Producer

**Accidentally Serious Producer (ASP)** is an independent editorial project covering music-production tools, free offers, promotions, product discoveries and practical knowledge for producers.

The public site is a static website deployed with Cloudflare Pages. This repository also contains the editorial data model, a local editorial console, validation tools, tests and supporting technical workflows.

> **Editorial first. Affiliate second. Human judgment always.**

## What ASP publishes

ASP currently works across three editorial streams:

| Stream | Role | Production approach |
| --- | --- | --- |
| **Freebies & Deals** | Regular coverage of free plugins, limited offers, discounts, bundles and affiliate promotions. | The main recurring output. Curated manually and published when the information is verified and ready. |
| **Plugin Audit** | A monthly editorial review of selected products and discoveries. | Published on the last Sunday of each month. Hands-on testing is used when practical; the article must distinguish tested experience from source-based assessment. |
| **Tutorials & practical knowledge** | Installation guides, workflows, explanations and useful production techniques. | Developed gradually as time and testing capacity allow. |

The project values useful coverage over a fixed publishing quota. A quiet period is preferable to publishing incomplete, misleading or low-value material.

## How the editorial process works

ASP is a human-led publication supported by AI tools. The current workflow is intentionally straightforward:

1. **Research and curation — editor.** The editor explores vendors, developers, marketplaces and other relevant sources, then submits selected links, screenshots, observations and an initial editorial verdict.
2. **Editorial preparation — GPT.** ChatGPT is the primary editorial assistant. It organizes the evidence, checks source material where possible, identifies missing facts, proposes the article structure and drafts reader-facing copy using ASP's standards.
3. **Optional second pass — DSH.** DeepSeek Harness (DSH) is a limited, optional resource. It may be used for a specific second opinion, a task that benefits from it, or when the primary assistant is unavailable or has reached a usage limit. It is not a required stage.
4. **Human review.** The editor checks the draft, requests corrections or approves it. Editorial verdicts and publication decisions remain human responsibilities.
5. **Preview and publication.** Changes are reviewed in the preview. The editor performs the final manual merge and controls publication.

No agent may merge to `main`, publish autonomously, invent evidence, or turn an unverified claim into a fact.

## Editorial principles

- **Evidence before copy.** Source links and screenshots are supplied as research material. Official vendor or developer sources take priority for product, price, availability, dates and terms.
- **The editor owns the verdict.** ASP's Verdict and Status are separate editorial dimensions. An AI suggestion is never a human decision.
- **Supplier material is not independent testing.** For Deals and affiliate coverage, use the supplier's supplied product and offer information accurately. Preserve prices, dates, eligibility rules and limitations; do not invent specifications, discounts or endorsements.
- **Add value without padding.** ASP may add concise context that helps readers understand what an offer is and who may find it useful. Do not rewrite supplier claims into stronger claims.
- **Be transparent.** Affiliate relationships must be disclosed near eligible links. Commercial relationships do not buy positive coverage.
- **Respect capacity.** Automation is optional and should save meaningful time. It is not a publishing goal in itself.

## Verdict and Status

Verdict answers **what ASP thinks**. Status answers **what is happening**. They are independent.

### Verdict

- **Fire**
- **Stash**
- **Digital Furniture**
- **Nah**

### Status

- **Breaking**
- **New Release**
- **Free**
- **Call an Ambulance**
- **Last Chance**
- **Updated**

The editor assigns the final values. See [Fire or Nah?](fire-or-nah.html) for the public taxonomy.

## Current operating status

| Component | Current role |
| --- | --- |
| Manual research and curation | Active |
| GPT / ChatGPT | Primary editorial assistant |
| DSH | Optional, restricted use |
| GitHub preview and manual merge | Active human-controlled publication gate |
| Freebies & Deals | Regular editorial priority |
| Plugin Audit | Monthly feature; last Sunday |
| Tutorials and hands-on tests | Gradual development |
| NoteLM | Not currently used |
| Odysseus | Paused; may be reconsidered later |
| JEV | Not part of the current operating workflow |
| Automation | Secondary; retain useful code, but do not make it a dependency |

Paused or unused tools are not required to research, draft, review or publish current ASP content. Existing scripts and contracts remain in the repository for reference and possible future use.

## Repository map

```text
/
├── index.html, about.html, fire-or-nah.html
├── deals/                    # Public Deals index
├── articles/                 # Published articles and audits
├── affiliate-redirect/       # Reviewed affiliate redirect route
├── assets/                   # Shared components and editorial console modules
├── data/                     # Reviewed public products, links, promotions and audits
├── docs/                     # Editorial and technical documentation
├── scripts/                  # Validation, generation, lint and build tools
├── tests/                    # Node.js test suite
├── worker/                   # Separate Cloudflare Worker project
├── package.json
├── _headers
└── _redirects
```

### Public data model

Public affiliate and promotion information is separated into:

- `data/affiliate-programs.json`: merchants and program rules;
- `data/products.json`: reusable product and service records;
- `data/affiliate-links.json`: reviewed destinations and fallbacks;
- `data/promotions.json`: time-bounded offer facts and publication state;
- `data/audits/`: monthly Plugin Audit source data.

Articles should reference central product or promotion records rather than independently duplicating changing prices, dates or destinations. Drafts and records requiring review are withheld by the public renderer and validation process.

See [the affiliate and promotion data contract](docs/affiliate-data-contract.md) before changing public catalog data.

## Editorial workspace and technical workflows

The ASP Editorial Console is available at `/console/` (also `/console.html`). It is a local browser workspace for editing representations of existing site components. State is stored in the current browser and can be exported to or imported from JSON. It is **not** a shared server-side CMS and does not publish changes by itself.

The repository also contains evidence-package, candidate, JEV and other automation-related scripts. They are retained as technical assets, not as mandatory steps in the current editorial process. Older documents may describe earlier or proposed integrations; consult them as implementation references and verify whether a tool is currently in use before treating it as an operational dependency.

Useful technical references:

- [Editorial Console](docs/editorial-console.md)
- [Editorial Flow](docs/editorial-flow.md)
- [Affiliate and promotion data contract](docs/affiliate-data-contract.md)
- [Evidence package documentation](docs/evidence-package.md)
- [Evidence package contract](docs/evidence-package-contract.md)
- [JEV integration reference](docs/jev-integration.md)

## Development

### Requirements

- Node.js 20 or newer.
- No root-project runtime dependencies are declared in `package.json`.
- The public site is a static application; the root build does not require a front-end framework.

### Install and validate

There are no root runtime packages to install for the documented checks. With Node.js 20 or newer:

```bash
npm run lint
npm test
npm run build
```

The available root scripts are defined in `package.json`. Common additional checks include:

```bash
npm run validate:data
npm run validate:candidate -- /absolute/path/to/private-candidate.json
npm run validate:input -- --input docs/examples/evidence-package.example.json
npm run expire:check
```

Use the exact input and environment requirements documented by each script before running candidate or integration commands. Never place real private candidate material, credentials, email bodies or personal information in this public repository.

### Build output

`npm run build` validates public data and repository boundaries, then creates a deployable static copy in `dist/`.

GitHub Actions runs lint, tests and build for pull requests targeting `main` and pushes to `main`, as defined in `.github/workflows/ci.yml`.

## Documentation

The current editorial operating model is documented separately from the technical contracts:

- [Editorial Workflow](docs/EDITORIAL_WORKFLOW.md) — from research handoff to reviewed publication.
- [Editorial Standards](docs/EDITORIAL_STANDARDS.md) — evidence, language, offers, affiliate transparency and editorial decisions.
- [Plugin Audit](docs/PLUGIN-AUDIT.md) — monthly feature, evaluation criteria and testing boundaries.
- [Agent Guidelines](docs/AGENT-GUIDELINES.md) — responsibilities and limits for GPT, DSH and future assistants.

## Agent quality workflow

This contract applies equally to GitHub Copilot, GPT/Codex and DeepSeek Harness. It does not change their documented roles or give any agent editorial or publication authority.

### Editorial freshness (Atualidade editorial)

Before a post is ready for review, check every item against its current official source. Confirm the product and destination, price and currency, offer dates and terms, and whether the offer is still available. Keep items in the right order and make the page's title, deck, item sections, figures and resolving links agree. The full item-by-item checklist is in [Editorial Workflow](docs/EDITORIAL_WORKFLOW.md#item-verification-before-publication); a passing build is not a substitute for that review.

### Offer data (Dados de ofertas)

Use the existing public data model: product facts in `data/products.json`, approved destinations in `data/affiliate-links.json`, and offer terms and publication state in `data/promotions.json`. Preserve the data contract and run `npm run validate:data`. The example under `data/inbox/` is a fixture, not an inbox: private or unreviewed candidates, credentials, email bodies and personal information must stay outside the repository, including untracked and ignored worktree files. A checkout or worktree is a staging area, not private storage or a publication channel.

### Quality coverage (Cobertura de qualidade)

Run all repository checks from the root before handing off a change:

```bash
npm run lint
npm test
npm run validate:data
npm run build
git diff --check
```

The test suite includes published `/go/` link checks. The build checks the public candidate boundary, affiliate data and generated public-site quality. Report failures or checks not run; passing automation does not verify each offer or approve publication.

### Checkout hygiene (Higiene do checkout)

Check `git status --short --branch` before and after the change. Work on a focused branch, preserve pre-existing and unrelated changes, and edit source files rather than generated `dist/` output. Keep private candidate material outside the repository; do not use ignored files to bypass the public-data boundary. A branch or worktree is not a live publication: the editor must inspect the rendered preview and diff, approve the result, and perform the manual merge. No agent or automation publishes or merges on the editor's behalf.

## Change and publication policy

For repository changes:

1. create a focused branch;
2. keep the change scoped to its purpose;
3. run relevant validation;
4. open a pull request and inspect its preview when available;
5. review the diff and rendered result;
6. merge manually only after the editor approves.

The editor retains final control over editorial decisions, preview approval, merge and publication.

**Every item in a post is verified before it is published, not a sample of it** — link, price, deadline, picture, verdict, position and counts. The checklist is in [the editorial workflow](docs/EDITORIAL_WORKFLOW.md#item-verification-before-publication); the link check is also enforced by `tests/published-links.test.mjs`.

## Legal note

The privacy and affiliate disclosure pages are practical project documents, not legal advice. Review them before enabling new data collection, advertising products or reader-facing services.
