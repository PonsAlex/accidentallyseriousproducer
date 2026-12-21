# Classic House — Production Playbook

Production Playbook (final edition, December 2026). Fourteen A4 pages in
the new `ASP | Production Playbook` identity:

- cover — the Playlist, 28 instrument tracks
- 03 · One project, three layers — the 28 + 23 name lists
- 03 · The rack is the track list — Channel Rack, instruments, channel settings inset
- 03 · Then the automation channels — Channel Rack, automation
- 04 · The arrangement map — vector energy map
- 04 · Bars 1–60 / 49–107 / 113–171 / 177–224 — four Playlist close-ups
- 06 · The curve is the sentence — an automation clip
- 07 · A slot has a name — pattern picker
- 07 · The mixer follows the names — Mixer + zoom
- 08 · Before you bounce — transport at 7:13:54 + checklist
- 04 · the full Playlist plate — 51 rows

## Real captures (FL Studio 26.2.2)

| file | what |
| --- | --- |
| `captures/playlist-instruments.png` (1527 × 1139) | ruler + the 28 instrument tracks — cover |
| `captures/playlist-full.png` (1527 × 2059) | 51 rows, whole project — the plate |
| `captures/playlist-risers-automation.png` (1527 × 1160) | rows 23–51 |
| `captures/channel-rack-instruments.png` (388 × 964) | Channel Rack, channels 1–28 |
| `captures/channel-rack-automation.png` (388 × 964) | Channel Rack, 23 automation channels |
| `captures/channel-settings-kick.png` (565 × 468) | Kick 4OTF settings, File: none |
| `captures/mixer-inserts.png` (1971 × 500) | Mixer, Master + 28 inserts |
| `captures/mixer-zoom.png` (600 × 500) | inserts 1–9 |
| `captures/pattern-picker-kick.png` (166 × 325) | the eight Kick 4OTF patterns |
| `captures/pattern-picker-full.png` (166 × 3720) | all 117 pattern names, stitched |
| `captures/automation-clip-intro.png` (544 × 137) | `INTRO - bars 1-16 - Disco Pads filter cutoff - exponential rise` |
| `captures/section-04-A.png` … `-D.png` (1380 × 980) | bars 1–60, 49–107, 113–171, 177–224 |
| `captures/transport-minsec.png` (1983 × 113) | transport, Min:Sec at 0:00:00 |
| `captures/transport-bar.png` (540 × 46) | crop of the start counter |
| `captures/transport-end.png` (445 × 44) | 124.000 BPM, 7:13:54 (≈7:14) at the end |
| `captures/fl-window-instruments.png` (1920 × 1040) | full FL window |

Stitching notes: the Playlist came in three pieces (aligned by the vertical grid, 4 px
and 2 px, and by the 40 px row rhythm); the pattern picker in six pieces, aligned by
the bullets and the 31 px row rhythm. The sixth picker piece arrived at a 40 px row
zoom and was rescaled to 31 px for the two rows #83 `BREAKDOWN - Strings` and #84
`DROP 2 - Strings`; the full list is now 117 rows.

The arrangement map is vector and real: ten sections, bars 1–224, energy percentages
from the template README.

Captures pending: none. `capture-brief.md` holds the original shot list.

## Rebuild the playbook

Print `production-playbook.html` from Chromium or Edge with A4, margins none and background
graphics on — or from the command line:

```bash
msedge --headless --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="guides/classic-house/production-playbook.pdf" \
  "file:///<absolute-path-to>/guides/classic-house/production-playbook.html"
```

The HTML is the source: A4 portrait, 210 × 297 mm, dark theme, Inter / IBM Plex Mono
with system fallbacks. No build step and no dependency — the PDF is the print of the
page.

## Template facts (read from the revised project)

Checked against `Classic House - 124 BPM#0.flp` saved by **FL Studio 26.2.2**:

- **28 instrument tracks** (Kick 4OTF … Vocal Sample) and **23 automation rows**
  (`AUTO Piano Cutoff Drop 1` … `AUTO Lead Delay Mix Drop 2`) — 51 named Playlist rows.
- **224 bars**, 124 BPM, 96 PPQ; 117 patterns; 51 Channel Rack channels (one per row).
- 224 bars at 124 BPM = 7:13:54, the "7:14" the guide rounds to.
- The older README in the paused ZIP said 24 named tracks (13 + 11) and is superseded.

## Open questions before the full playbook

- Captures must be taken in FL Studio 2026.2 or later (the template is paused since
  15/12 because of the Image-Line security advisory).

## Review pass (21/12) and the final edition

- 04-A now reads **bars 1–48** (capture cropped at bar 48) and 04-D **bars 177–224**
  (cropped at the end of bar 224). The page titles of 04-B and 04-C carry the
  section limits **49–112** and **113–176**; their captures stop at 107 and 171
  (captions say "of 49–112" / "of 113–176").
- The cover now says **28 instrument tracks** (the template also has 23 automation rows).
- 08 explains the clock: the display is **M:S:CS** — minutes, seconds, centiseconds;
  7:13:54 = 7 min 13.54 s ≈ 7:14.
- The edition is final: `<html data-edition="final">` hides the proof marks
  (running heads, cover note). The proof variant is one attribute away
  (`data-edition="proof"`).

## Sync before publishing

The site guide (`classic-house-template.html`) and the paused ZIP still describe the
older template (24 named tracks: 13 + 11). They must be rewritten from the same facts
as the playbook: 28 instrument tracks, 23 automation rows, 117 patterns, 51 Channel
Rack channels, 224 bars, 124 BPM, 96 PPQ, 7:13:54. One source of truth before either
goes public.

## Method block — draft (21/12)

The approved proof (#236) is merged. This branch starts the content rewrite in the
agreed order: method → step by step → validation.

- `facts.md` — the single source of truth: 224 bars, 124 BPM, 96 PPQ, 7:13:54
  (M:S:CS), 51 named rows = 28 instrument tracks + 23 automation rows, 117 patterns,
  the ten sections, and the clips-active-per-section counts read from the FLP.
- `drafts/01-introduction.md` — the problem and the proposal.
- `drafts/02-arrangement-philosophy.md` — vertical vs. horizontal, the energy score,
  the thesis.
- `drafts/05-subtractive-method.md` — write the thesis, carry it, erase.

**Open editorial question.** The revised FLP has **14 instrument tracks active in
Drop 1B**, 18 in Drop 1A and 19 in Drop 2 (automation: 6 / 4 / 4). The old sentence
"Drop 1B, all channels active" is retired. The proof page 04-B has been corrected
("every row is at work" → the block sentence) and its alt text says "most instrument
rows". The map still puts 100% at Drop 1B and Drop 2: decide whether that scale is
about more than the number of rows, or whether the map is re-read.

## The package (21/12)

`downloads/classic-house-template.zip` — 2,201,327 bytes (2.1 MB), three files at the root; the editor’s `guides/classic-house/Classic House - 124 BPM#0.zip` is the same archive:

- `Classic House - 124 BPM#0.flp` — the revised FL Studio 26.2.2 project (301,182 bytes;
  identical to the file in MyTemplates).
- `production-playbook.pdf` — the final edition (14 pages).
- `README.txt` — source: `guides/classic-house/zip-readme.txt` (NOT the internal `README.md`).

The download is live again on the guide page (`/downloads/classic-house-template.zip`);
the security note now only states the FL Studio 2026.2+ requirement.

## Workflow block — draft (21/12)

- `drafts/07-production-workflow.md` — the five stages: Arrange → Groove → Automate
  → Balance → Validate, with an exit condition per stage; the named states table
  (`INTRO VARIATION` 17–32 … `OUTRO` 209–224) read from the FLP; 23 automation rows.

Next: 08 Final Validation (draft).
