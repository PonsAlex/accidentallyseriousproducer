# Classic House — Production Playbook

Design proof for the rebuilt Classic House guide (December 2026). Fourteen A4 pages in the
new `ASP | Production Playbook` identity: cover, `03 Understanding the Template`
(the two lists), `03 The rack is the track list` (Channel Rack, instruments),
`03 Then the automation channels` (Channel Rack, automation), `04 The Macro Timeline`
(vector arrangement map), `06 The curve is the sentence` (an automation clip),
`07 A slot has a name` (pattern picker), `07 The mixer follows the names` (Mixer),
`08 Before you bounce` (final validation) and the full Playlist plate.

Real captures in place (FL Studio 26.2.2):

- the Playlist, stitched from the three pieces the editor sent — `captures/playlist-instruments.png`
  on the cover, `captures/playlist-full.png` on the plate page (51 rows);
- the Channel Rack, `captures/channel-rack-instruments.png` and
  `captures/channel-rack-automation.png`, cropped from the full-desktop captures
  (the original 3360 × 1080 on two screens is in the attachments only);
- the empty channel: `captures/channel-settings-kick.png` (Kick 4OTF, File: none);
- the Mixer: `captures/mixer-inserts.png` (1971 × 500) and its zoom `captures/mixer-zoom.png`;
- the pattern picker: `captures/pattern-picker-kick.png` (the eight Kick 4OTF patterns)
  and `captures/pattern-picker-full.png` — the five pieces stitched (166 × 3658, 115
  rows). **Two rows are missing from the capture**: #83 `BREAKDOWN - Strings` and
  #84 `DROP 2 - Strings` (the editor's piece 4 starts at `OUTRO - Strings`);
- the automation clip: `captures/automation-clip-intro.png` — `INTRO - bars 1-16 -
  Disco Pads filter cutoff - exponential rise`.

The arrangement map is vector and real: ten sections, bars 1–224, energy percentages
from the template README.

Captures pending: the bar close-ups (04-A–D) and the transport readout (08-A, bar 224
in Min:Sec → ≈7:14 — optional). `capture-brief.md` lists them.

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
