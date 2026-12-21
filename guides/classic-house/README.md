# Classic House — Production Playbook

Design proof for the rebuilt Classic House guide (December 2026). Three A4 pages in the
new `ASP | Production Playbook` identity: cover, `03 Understanding the Template`,
`04 The Macro Timeline` (vector arrangement map).

Everything marked **PLACEHOLDER · NOT A CAPTURE** is a reserved slot for an FL Studio
screenshot yet to be taken. The arrangement map is vector and real: ten sections,
bars 1–224, energy percentages from the template README.

## Rebuild the proof

Print `design-proof.html` from Chromium or Edge with A4, margins none and background
graphics on — or from the command line:

```bash
msedge --headless --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="guides/classic-house/design-proof.pdf" \
  "file:///<absolute-path-to>/guides/classic-house/design-proof.html"
```

The HTML is the source: A4 portrait, 210 × 297 mm, dark theme, Inter / IBM Plex Mono
with system fallbacks. No build step and no dependency — the PDF is the print of the
page.

## Template facts (read from the revised project)

Checked against `Classic House - 124 BPM#0.flp` saved by **FL Studio 26.2.2**:

- **28 instrument tracks** (Kick 4OTF … Vocal Sample) and **23 automation rows**
  (`AUTO Piano Cutoff Drop 1` … `AUTO Lead Delay Mix Drop 2`) — 51 named Playlist rows.
- **224 bars**, 124 BPM, 96 PPQ; 117 patterns; 51 Channel Rack channels (one per row).
- The older README in the paused ZIP said 24 named tracks (13 + 11) and is superseded.

## Open questions before the full playbook

- Captures must be taken in FL Studio 2026.2 or later (the template is paused since
  15/12 because of the Image-Line security advisory).
