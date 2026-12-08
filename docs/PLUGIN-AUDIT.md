# ASP Plugin Audit

## Purpose

Plugin Audit is ASP's monthly editorial feature for looking back at selected music-production products and discoveries with more perspective than a short offer or radar entry allows.

The target publication date is **the last Sunday of each month**. The date is a recurring editorial commitment, not a reason to publish unsupported conclusions. If hands-on testing is not possible for a product, the article must make the evidence boundary clear.

## What the Audit is — and is not

Plugin Audit is a considered editorial assessment of selected products. It is not simply a list of everything discovered during the month, a vendor roundup, or a report about ASP's internal workflow.

Freebies and Deals remain the regular publishing focus. Audit candidates can come from that research, but inclusion in a Deal or Freebie does not automatically qualify a product for a positive Audit grade.

## Evaluation criteria

The current audit data model lists five criteria:

1. **Innovation** — does the product introduce a distinctive idea or approach?
2. **Technical quality** — does the implementation appear coherent, reliable and well executed based on the available evidence?
3. **Practical usefulness** — does it solve a real production or sound-design problem?
4. **Originality** — does it offer meaningful differentiation from familiar tools?
5. **Relevance to the music-production market** — is there a clear audience or use case?

Use these criteria as lenses, not as a fabricated numeric score. Explain the reasons behind a classification.

## Editorial classifications

The current audit source data uses five classifications:

| Classification | Meaning |
| --- | --- |
| **Editor's Pick** | An exceptional highlight of the edition. |
| **Worth Exploring** | Worth trying or investigating further. |
| **Interesting** | An interesting proposition, with caveats. |
| **Niche** | Relevant to a specific audience or workflow. |
| **Low Impact** | Limited differentiation from existing alternatives. |

These classifications belong to Plugin Audit. They are not replacements for the separate Radar Verdict taxonomy (Fire, Stash, Digital Furniture, Nah).

## Hands-on testing and evidence

The editor should test products when access, time and equipment make it practical. A meaningful test may include installation, compatibility, workflow fit, usability, stability and listening in a relevant production context.

Record enough context to make the observation understandable:
- product version and test date;
- operating system and DAW, when relevant;
- format and compatibility actually checked;
- the task or signal chain used;
- what worked, what did not, and any limitations;
- whether the conclusion is based on direct use, official documentation or secondary sources.

Do not claim that a product was tested when it was only researched. If no hands-on test was possible, label the assessment accordingly and avoid conclusions about sound quality, CPU performance, stability or workflow behavior that require direct use.

## Monthly editorial structure

A useful edition can follow this shape:

1. **Masthead and edition verdict** — the month and the main editorial conclusion.
2. **Opening** — what stood out and why the edition matters.
3. **Evaluation criteria** — briefly remind readers what the classifications mean.
4. **Classified products** — grouped by the five tiers, with maker, product name, concise description and the reason for its classification.
5. **Radar divergence** — mention a difference between the initial Radar Verdict and the later Audit classification when readers would notice it.
6. **Closing note** — a concise editorial conclusion.

Do not add a product merely to fill a tier. Empty tiers are acceptable. Avoid padding the article with process metrics or expired offers unless they directly help the reader understand the editorial conclusion.

## Source data and implementation

The repository contains a sample/current audit record at `data/audits/2026-11.json` and an audit page generator at `scripts/audit-generate.mjs`.

The root `package.json` exposes `audit:generate`, which invokes that script. The script's documented CLI shape is:

```bash
node scripts/audit-generate.mjs --month YYYY-MM --decisions path/to/decisions.json
```

Optional arguments include `--reviews`, `--audit-date` and `--output`. Consult the script's usage text and current tests before relying on a command or changing the input schema.

The JSON audit data and the generator are implementation details. Do not change their schema as part of an editorial copy task. Any schema or rendering change should be handled as a separate code change with tests.

## Approval

The editor selects the candidates, owns the final classifications and approves the finished article. GPT may organize evidence, draft explanations and identify inconsistencies. DSH may be used for an optional second opinion. Neither agent can approve or publish the Audit.
