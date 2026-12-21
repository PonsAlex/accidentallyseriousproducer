# 07 · Production Workflow

**Five stages. Each one has an exit.**

You have the map (04), the block (05) and the curves (06). This is the order in
which you touch them. Work the stages in sequence and do not leave one until
its exit condition is true — the point of the template is that the decision is
already made when you get to it.

## Before the first stage

- **FL Studio 2026.2 or newer.** The template is an FL 26.2.2 project.
- Open the template and **Save As** your own copy before you change a note.
- Confirm the header: **124 BPM, 4/4, 224 bars**.
- Do not rename tracks, rows or patterns. The names are the map: a clip
  called `DROP 1 - Kick 4OTF` already tells you where you are and what it is.
- Play the empty project once, top to bottom. Nothing will sound. That is the
  correct start — the 51 rows and the named slots are the arrangement.

## 1 · Arrange — state the thesis, then subtract

**You are done when every section holds the clips its energy asks for and
nothing else.**

1. **Fill the seats as you need them.** The Channel Rack has 28 instrument
   channels, one per Playlist track. Load an instrument into a channel when you
   need that voice; keep the name. Leave a seat empty rather than deleting it.
2. **Write the block.** The top of the map is Drop 1B, bars 81–112. In the
   pattern names this state is called `MAIN GROOVE`. Fill it first: the fullest
   version of every idea the track will use (chapter 05).
3. **Carry it across the timeline.** Duplicate the block over the 224 bars —
   Playlist Duplicate (Ctrl + B) or Shift-drag, as you prefer. Every row, every
   section.
4. **Subtract.** Section by section, delete the clips the section does not
   need. Deleting a clip does not change the pattern: the idea stays in its
   slot; the slot is simply not asked to play here.
5. **Mind the state names.** Each instrument has its own set of named states.
   For the Kick 4OTF row the eight pairs are:

   | Pattern name | Section | Bars |
   | --- | --- | --- |
   | `INTRO VARIATION` | Intro 2 | 17–32 |
   | `BUILD-UP` | Build 1 | 33–48 |
   | `DROP 1` | Drop 1A | 49–80 |
   | `MAIN GROOVE` | Drop 1B | 81–112 |
   | `BUILD-UP 2` | Build 2 | 129–144 |
   | `DROP 2` | Drop 2 | 145–176 |
   | `GROOVE VARIATION` | Outro 1 | 177–208 |
   | `OUTRO` | Outro 2 | 209–224 |

   Other rows add their own: `INTRO - …` for bars 1–16, `BREAKDOWN - …` for
   the Harmonic Break (113–128). Not every instrument has a state for every
   section — that is the subtraction already written in the template.

## 2 · Groove — fill the states

**You are done when you can follow the 224 bars without looking at the
Playlist.**

- Every pattern is an empty slot until you write into it. A slot is named for
  the state it has to be capable of, not for a loop you should repeat.
- Start from the `MAIN GROOVE` version of the instrument and work outwards:
  simpler shapes for the intros, a variation for the groove, a turnaround for
  the builds.
- **Micro-breaks.** The map marks where the low end is cut for one beat to one
  bar before a section turns over. Get them in at the end of the groove stage:
  they are what makes the next downbeat land.
- Ghost Snare, Drum Fills, Risers, Impacts and Downlifters have their own rows.
  Use them where their state names put them, not everywhere.
- The clock is fixed: 4/4, 124 BPM. Groove comes from the pattern and the
  accents, not from moving the tempo.

## 3 · Automate — write the movement

**You are done when every curve makes something you can hear at the boundary.**

- The template carries **23 automation rows** and 23 native automation clips.
  Each channel's long title is a full instruction — the section, the bars, the
  target and the shape. Example: `DROP 1 - bars 49-80 - Piano House filter
  cutoff - LFO sine`.
- The shapes you will meet: *rising ramp* (builds), *exponential rise / fall*
  (pads and sweeps), *LFO sine* (filter cycles), *step gate* (arpeggio),
  *duck* (House Bass volume), *linear fade* (outros), *drive swell*, *rate
  curve*, *dense motion*.
- **Retune by ear.** The curves are generic: the numbers that move a bright
  pad will do nothing to a dark one. Move the range, not the clip (chapter 06).
- Do not add a 24th curve before the 23 existing ones do something.

## 4 · Balance — let it through

**You are done when the mix has room and the master has 3–6 dB of headroom.**

- The Mixer has **28 named insert channels** plus Master, the same names and
  colours as the Channel Rack. Playlist → rack → mixer: one name all the way.
- The effect slots ship empty. The template gives you the routing frame, not a
  chain: put your own EQ, dynamics and space there.
- Start from the automation that is already there: the `AUTO Bass Duck …` rows
  are the template's sidechain pattern. Shape your own duck to your kick.
- Fix the arrangement before you fix the mix. If a section is crowded with
  clips, EQ will not make it less crowded (chapter 02).

## 5 · Validate — the last pass

**You are done when the checklist of chapter 08 passes.**

- Playhead at bar 224: the `M:S:CS` counter reads **7:13:54** — 7 min 13.54 s,
  the "7:14" the guide rounds to.
- Every instrument track that should play has its instrument loaded; nothing is
  muted by accident.
- Every tail decays to silence by bar 224; master peaks leave 3–6 dB of
  headroom; export the stems or the master as unclipped 24-bit WAV.
- If a check fails, go back to the stage it belongs to. Do not "fix" it in the
  master.

## The five stages at a glance

| # | Stage | You are done when |
| --- | --- | --- |
| 1 | Arrange | every section has the clips its energy asks for — and nothing else |
| 2 | Groove | you can follow the 224 bars without the Playlist |
| 3 | Automate | every curve makes something audible at the boundary |
| 4 | Balance | the mix has room; 3–6 dB of headroom at the master |
| 5 | Validate | the chapter 08 checklist passes; counter at 224 reads 7:13:54 |
