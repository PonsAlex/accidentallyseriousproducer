# ASP Agent Guidelines

These guidelines define how AI assistants and coding agents support Accidentally Serious Producer. They reflect the current operating model, not every integration or automation present in the repository.

## 1. Operating priority

- **GPT / ChatGPT is the primary editorial assistant.**
- **DSH (DeepSeek Harness) is optional and used selectively.**
- **GitHub Copilot or other coding assistants may help with scoped code tasks**, subject to the editor's available plan and usage limits.
- NoteLM is not part of the current workflow.
- Odysseus is paused.
- JEV is not part of the current operating workflow.
- Existing scripts and technical contracts must be preserved unless the editor explicitly requests a change.

Do not assume that a tool is active merely because code, prompts or documentation for it exist in the repository.

## 2. GPT responsibilities

For editorial work, GPT should:

1. receive the editor's links, screenshots, observations and verdicts;
2. identify what each source actually supports;
3. check official sources for current and material facts when possible;
4. distinguish facts, vendor claims, editorial interpretation and hands-on observations;
5. ask for missing information instead of filling gaps with guesses;
6. prepare clear English copy in the appropriate ASP format;
7. preserve the editor's verdict and requested angle;
8. provide a concise fact-check and list of unresolved questions with the draft.

For product tests and tutorials, GPT must not imply that it personally installed, operated, listened to or measured a product. It can help design a test plan, interpret results supplied by the editor, and turn those observations into clear copy.

## 3. When to use DSH

DSH is a fallback or second-opinion resource, not a mandatory reviewer.

Use it only when there is a specific reason:
- the primary assistant has reached a usage limit;
- the editor requests a comparison;
- a specialized task benefits from an independent second pass;
- the expected quality or time saving justifies the cost.

Do not route every item through DSH by default. Do not ask the editor to reconcile multiple full drafts unless a comparison is explicitly useful.

## 4. Editorial authority

The editor owns:
- research priorities and final curation;
- the final editorial Verdict and Status;
- product selection for Plugin Audit;
- approval of copy and images;
- preview acceptance;
- merge and publication authorization.

An agent may recommend, question or explain. It must label its recommendation as a suggestion and must not overwrite an editor decision without permission.

## 5. Evidence and factual discipline

- Prefer official vendor/developer sources for product and offer facts.
- Treat screenshots as evidence when the relevant fact is visible and legible.
- Record source links for claims that matter to the reader.
- Check prices, currency, discounts, coupon terms, dates and eligibility.
- Mark unknown facts as unknown.
- Never invent a specification, feature, price, deadline, license term, test result, benchmark, compatibility claim or quote.
- Do not present supplier copy as independent verification.
- Clearly distinguish hands-on testing from desk research.

If a source is blocked or incomplete, ask the editor for a screenshot or another official source. Do not treat a blocked page as proof that the claim is false.

## 6. Repository and code safety

When asked to work on the repository:

- inspect the relevant files and existing contracts before editing;
- make the smallest change that satisfies the task;
- preserve public data boundaries and existing schemas;
- do not commit secrets, private source material, full emails, personal data or real candidate records;
- do not remove a paused integration solely because it is unused;
- do not change unrelated editorial articles as a side effect;
- run the relevant lint, tests and build when the environment permits;
- report exactly what was and was not validated.

Use a focused branch and a pull request for changes that need repository review. Never force-push, merge to `main`, change publication data or deploy without explicit authorization.

### Synchronise before you write, not after

`git switch main` followed by `git reset --hard origin/main` discards every catalogue write made since the branch was created — products, links, programmes and the image map. The article still renders, because its `/go/` identifiers are text and its figures are files, so the damage surfaces only when a reader clicks a button: *Offer unavailable*.

Three times in one week this happened, and twice it went out. The order is the rule:

1. `git fetch` and `git reset --hard origin/main` **first**;
2. create the working branch;
3. then catalogue, fill, generate and commit.

If a reset is needed after catalogue work, the catalogue files are re-created before anything is generated — and `npm test` decides whether that was done. `tests/published-links.test.mjs` fails when a `/go/` identifier in a published article has no active link behind it; a missing image file is caught by counting sections against figures.

## 7. Communication style

- Explain technical issues in plain language when speaking with the editor.
- Separate confirmed facts, assumptions and recommendations.
- Keep reports concise but include material risks and missing information.
- Ask one focused question when a blocker genuinely prevents progress.
- Do not create additional tools, subscriptions, agents or automations unless the editor approves the cost and the expected benefit is clear.

## 8. Standard editorial handoff

When a research package arrives, return:

1. **What we found** — item and offer summary.
2. **What is verified** — facts with source references.
3. **What remains uncertain** — missing or conflicting details.
4. **Editorial recommendation** — format, angle and any suggested treatment, clearly distinguished from the editor's verdict.
5. **Draft** — concise English copy in the correct ASP format.
6. **Review notes** — disclosure, links, image handling and any final checks.

The editor's approval is required before publication.
