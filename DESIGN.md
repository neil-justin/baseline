---
name: Career Readiness (v9 — the Google-school M3 console)
description: A dense official scoring console on cool white-grey ground — borderless white cards at M3 level-1 elevation, 16px radii, pill controls, Google Sans hierarchy over Roboto data, and a blue command economy where honest state washes (blue/green/amber/grey) verdict every reading.
colors:
  ground: "#F8F9FA"
  surface: "#FFFFFF"
  ink: "#202124"
  ink-2: "#5F6368"
  meta: "#80868B"
  primary: "#0B57D0"
  primary-hover: "#0842A0"
  primary-container: "#D3E3FD"
  on-primary-container: "#041E49"
  secondary-container: "#EEF3FC"
  green: "#188038"
  green-text: "#137333"
  green-wash: "#E6F4EA"
  amber: "#B45309"
  amber-text: "#96590A"
  amber-wash: "#FEF7E0"
  grey-text: "#3C4043"
  grey-wash: "#F1F3F4"
  border: "#DADCE0"
  rows: "#E8EAED"
  track: "#E8EAED"
  row-hover: "#F5F8FC"
typography:
  readout:
    fontFamily: "Roboto, system-ui, sans-serif"
    fontSize: "52px"
    fontWeight: 500
    lineHeight: 1
  kpi-score:
    fontFamily: "Roboto, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 500
    lineHeight: 1.1
  page-head:
    fontFamily: '"Google Sans", "Roboto", system-ui, sans-serif'
    fontSize: "26px"
    fontWeight: 400
    lineHeight: 1.3
  section-head:
    fontFamily: '"Google Sans", "Roboto", system-ui, sans-serif'
    fontSize: "16px"
    fontWeight: 500
    lineHeight: 1.3
  band-title:
    fontFamily: '"Google Sans", "Roboto", system-ui, sans-serif'
    fontSize: "17px"
    fontWeight: 500
    lineHeight: 1.35
  body:
    fontFamily: "Roboto, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  cell-name:
    fontFamily: '"Google Sans", "Roboto", system-ui, sans-serif'
    fontSize: "14.5px"
    fontWeight: 500
    lineHeight: 1.4
  row-title:
    fontFamily: '"Google Sans", "Roboto", system-ui, sans-serif'
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.4
  data:
    fontFamily: "Roboto, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
  meta-line:
    fontFamily: "Roboto, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.4
  caption:
    fontFamily: "Roboto, system-ui, sans-serif"
    fontSize: "11.5px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: '"Google Sans", "Roboto", system-ui, sans-serif'
    fontSize: "11.5px"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.08em"
  nav-caption:
    fontFamily: '"Google Sans", "Roboto", system-ui, sans-serif'
    fontSize: "11.5px"
    fontWeight: 500
    lineHeight: 1
rounded:
  chip: "8px"
  thumb: "6px"
  bar: "2px"
  panel: "16px"
  frame: "24px"
  control: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#FFFFFF"
    typography: '500 14px "Google Sans"'
    rounded: "{rounded.control}"
    padding: "0 24px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-tonal:
    backgroundColor: "{colors.primary-container}"
    textColor: "{colors.on-primary-container}"
    typography: '500 14px "Google Sans"'
    rounded: "{rounded.control}"
  button-ghost:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: '500 14px "Google Sans"'
    rounded: "{rounded.control}"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
  chip-blue:
    backgroundColor: "{colors.primary-container}"
    textColor: "{colors.on-primary-container}"
    typography: "500 12px Roboto"
    rounded: "{rounded.chip}"
    padding: "3px 8px"
  chip-green:
    backgroundColor: "{colors.green-wash}"
    textColor: "{colors.green-text}"
    typography: "500 12px Roboto"
    rounded: "{rounded.chip}"
    padding: "3px 8px"
  chip-amber:
    backgroundColor: "{colors.amber-wash}"
    textColor: "{colors.amber-text}"
    typography: "500 12px Roboto"
    rounded: "{rounded.chip}"
    padding: "3px 8px"
  chip-grey:
    backgroundColor: "{colors.grey-wash}"
    textColor: "{colors.grey-text}"
    typography: "500 12px Roboto"
    rounded: "{rounded.chip}"
    padding: "3px 8px"
  rail-active:
    backgroundColor: "{colors.primary-container}"
    textColor: "{colors.on-primary-container}"
    rounded: "{rounded.panel}"
  avatar-disc:
    backgroundColor: "{colors.primary}"
    textColor: "#FFFFFF"
  cta:
    backgroundColor: "{colors.primary}"
    textColor: "#FFFFFF"
    typography: '500 14px "Google Sans"'
    rounded: "{rounded.control}"
    height: "40px"
---

# Design System: Career Readiness (v9 — the Google-school M3 console)

**This file is the single design law.** One language: v9. There is no second
register to fall back to, mix in, or treat as current. (Class names like
`.v7*` in CSS are legacy hooks kept so markup/e2e selectors don't churn —
they are not a design language. The pre-v9 "Index" system in
`app/globals.css` and the Navy Console are rejected anti-references; do not
build new surfaces on them, and do not consult them as style.)

## Overview

**Creative North Star: "The Google-school official console — an honest scoring instrument, our name."**

The signed-in app reads as real product software running a scoring
instrument in today's Google Material 3 idiom (Gmail/Drive 2025-26): a cool
white-grey ground (#F8F9FA), borderless white cards drawn by tone + M3
level-1 shadow at a 16px radius, full-pill controls, a 56px top bar and a
left sidebar with the tonal active state (desktop) that folds to a Material
bottom nav at ≤720px. **Google Sans** carries hierarchy (page/section/band
heads, buttons, chips, nav labels, brand); **Roboto** carries body, prose,
and *every numeral* (tabular). Both are self-hosted woff2 with
`font-display: block` — the venue runs offline; zero hosted-font runtime
refs, and Roboto is the enforced floor if a Google Sans file is missing.
Material Symbols is self-hosted as a **7-glyph subset** (`space_dashboard`,
`work`, `checklist`, `description`, `account_circle` + ledger's
`verified`/`task_alt`) — no glyph expansion without re-subsetting.

One command economy: **Primary #0B57D0 owns action and in-progress**;
Primary Container #D3E3FD is the tonal register (active nav, tonal
buttons, in-progress chips); a semantic wash family (blue / green #188038 /
amber #B45309 / grey) states every verdict as a chip or text tint — never
red, never a region fill. Density carries the story: header band →
channels → ranked plan → ledger fits a 1440×900 frame.

**The Element-budget rule (every surface):** every on-screen element maps
to a real feature or data need — no search bars, no notification bells, no
invented affordances. Sign-out is ratified chrome (sidebar tail + bottom
nav). Prune, don't dress.

Honesty is the material: numbers are computed (`lib/engines/*`), never
painted; verified state reads solid, self-report hatched, unmeasured empty
with an honest "not yet measured"/"—", and nothing is ever red. Motion
follows the M3 Motion Rule below.

## Colors

The neutral family is cool and disciplined; the semantic family is
quiet-but-real. Wash chips state verdicts; washes never fill regions.

### Primary
- **Primary** (#0B57D0): the one CTA fill, active-nav glyph, in-progress
  fills and the SP channel bar. Hover/press deepens to **Primary Hover**
  (#0842A0), the same value that reads as text on white (4.5:1+).
- **Primary Container** (#D3E3FD, ink #041E49): tonal moments — active
  sidebar pill, tonal buttons, in-progress chips. **Secondary Container**
  (#EEF3FC) is a quiet tonal card tint, legal where a card must separate
  from white siblings.

### Semantic family
- **Verified Green** (#188038 · text #137333 · wash #E6F4EA):
  verified/checked evidence, closed evidence bars, "Complete" chips.
- **Pending Amber** (#B45309 · text #96590A · wash #FEF7E0): pending
  evidence (TP before an internship datum or assessment).
- **Unmeasured Grey** (text #3C4043 on white; wash #F1F3F4, optionally
  grey-hatched): not-yet-measured, self-report, "no resource cataloged",
  "—".

### Neutral
**Ground** #F8F9FA · **Surface** #FFFFFF · **Instrument Ink** #202124 ·
**Softened Ink** #5F6368 (secondary ≥4.5:1) · **Meta Grey** #80868B
(decorative non-state fine print only) · **Hairline** #DADCE0 (legacy
alias; cards are borderless — see Surface-Tone Rule) · **Row Rules
#E8EAED** (inner dividers + idle rail hover) · **Bar Track** #E8EAED ·
**Row Hover** #F5F8FC.

### Named Rules
**The Wash Rule.** A verdict is stated by a chip or a text tint from the
semantic family. A wash never colors a region, and the family contains no
red — partial is blue, evidence-closed is green, waiting-for-evidence is
amber, not-yet is grey.

**The Blue Command Rule.** Blue is action's color — one primary CTA per
view, the active nav state, in-progress fills. Blue never masquerades as
"success"; verified is green's meaning. The single-blue economy holds on
every signed-in surface.

**The Honest Fraction Rule.** Bar fills render at their computed fraction
at rest: solid green/blue for earned/verifiable portions, the self-report
portion hatched (45°, blue 16% or grey 9%), unmeasured empty track. Never
a full-length tint, never a painted number.

## Typography

**Families:** Google Sans (hierarchy only — page heads, section/band
heads, buttons, chips, nav labels, brand, marketing display) · Roboto
(body, prose, and every numeral) · Roboto Mono (code/receipts where mono
reads). All self-hosted; never a hosted sheet.

### Hierarchy (v9 console scale)
- **Readout** (Roboto 500, 52px, lh 1, tabular): the composite score, one
  per page, min-width 2ch. **KPI score** (500, 22px) with its "of N"
  companion.
- **Page head** (Google Sans 400, 26px) · **Band title** (500, 17px) ·
  **Section head** (500, 16px) · **Cell name** (Google Sans 500, 14.5px).
- **Body** (Roboto 400, 15px/1.5): prose, rationales (≤62ch), notes.
  Buttons 14–14.5px Google Sans 500; chips 12px.
- **Data** (Roboto 400, 12px, tabular): table cells, cost/time. **Row
  title** (500, 13px). Receipts/fine print at **Meta line** (12px) and
  **Caption** (11.5px).
- **Label** (Google Sans 500, 11.5px, +0.08em, uppercase, #5F6368):
  tracked instrument counters — sparingly, at most one per instrument
  block. **Nav captions** (11.5px) under bottom-nav icons.
- Marketing display (exempt from the console scale): hero clamp(40–64px)
  400, section heads 28px, card heads 22–24px.

### Named Rules
**The Tabular Rule.** `font-variant-numeric: tabular-nums` on every
number-bearing element; numerals stay Roboto even inside Google Sans
hierarchy. Readout and table numerals are min-width–guarded.

**The Sparing Label Rule.** Tracked uppercase is calibration, not
decoration — one per block; a numeral without its label or chip is
uncalibrated.

**The Floor Rule.** Minimum UI text = 11.5px (labels/captions), 12px meta.
State-bearing grey text uses ink-2 #5F6368 or darker (≥4.5:1); Meta Grey
#80868B is decorative non-state fine print only, always adjacent to a
labeled instrument.

## Layout

The shell is a fixed grid: 56px header band full-width (brand mark +
wordmark, nothing else), left sidebar column (icon+name tabs stacked,
Profile pinned at the bottom edge, tonal active state), content beside it
(`.v7` root in `app/(app)/v7.css` — legacy hook name, v9 values). Shell
chrome runs edge-to-edge; the **content column caps at 1240px** centered
with shared gutters (`.v7-main`). Surface content runs 16–24px page
padding, cards stacked on a 12px rhythm; 24–28px between instrument
levels.

Responsive: 1180px KPI cells fold; 1020px decks collapse to one column;
860px queue rows fold their CTA under content; **720px the sidebar becomes
a Material bottom nav** (64px, captions on) and bands/tables stack; 560px
tables fold their least-critical column. Verification includes the
intermediate widths 1024 + 1200 (breakpoint seams fire only there) —
always alongside 1440/720/390.

**The Route-Stable Viewport Rule.** `html { scrollbar-gutter: stable; }`
(+ `overflow-y: scroll` fallback) — document height varies per route and
must never shift the capped frame between navigations.

## Elevation & Depth

**The Surface-Tone Rule.** Structural surfaces are drawn by *tone + M3
level-1 shadow*, borderless; the 1px #DADCE0 hairline retires from cards,
panels, tables, and the shell (tables keep their #E8EAED *inner row
rules*). Hover/press states are state-layer tints (#F5F8FC; tonal hover via
`--v-blue-hover`), not baked shadows; depth never grows on hover except
the CTA's ≤2px press-forward under the Motion Rule.

### Shadow Vocabulary
**card** (M3 level-1) `0 1px 2px 0 rgba(60,64,67,.30), 0 1px 3px 1px rgba(60,64,67,.15)`
— the one structural shadow. Buttons and pills carry **no baked shadow**
(state tints instead). Nothing else; no zero-offset halos, no hard
offsets.

## Shapes

**The Radius Ladder.** Cards/panels 16px · large frames/hero media 24px ·
controls full pill (999px) · non-interactive wash chips 8px · thumbs 6px ·
bars 2px. Children never exceed their container's rung. The rail pill,
avatar, and step numerals are the only circles. Table inner row rules are
#E8EAED 1px (external hairlines retired). Step numerals and chevrons are
CSS-drawn — glyphs come only from the 7-glyph subset.

## Components

- **App Shell** — 56px header band across the top (brand mark + wordmark,
  nothing else); left sidebar spanning vertically (`.sidenav` tabs:
  Google Sans, 12px radius, ink-2 idle, Primary Container + inked active,
  transparent hover), Profile pinned to the sidebar's bottom edge.
  ≤720px → bottom nav (its own register; locators stay strict:
  `aside a[href=…]` / `nav[aria-label=…]`).
- **Buttons** — Primary (filled Primary pill, white Google Sans 500 14px,
  hover Primary Hover + state layer), Tonal (Primary Container pill — the
  "ghost" register), Ghost (surface pill, Primary text), Text (no fill,
  Primary text, pill hover wash). One primary per view; it is the plan's
  next step.
- **Wash Chips** — blue/green/amber/grey 500 12px, 8px radius; grey chip
  optionally grey-hatched for self-report. Chips-as-controls are pills.
- **Honest bars** — 4px (KPI) / 8px (ledgers) tracks at 2px radius;
  solid/hatched/empty per the fraction rules.
- **The One-Progress-Visual Rule.** Each page carries exactly ONE
  computed-state progress visual (dashboard = readiness gauge; my plan =
  130px ring; prep = readiness ring). A second numeric readout of the same
  fact is redundant. Header imagery is never shared across pages — each
  hero owns a metaphor semantically its own (self-drawn SVG).
- **Dense tables** — plan + resource catalogs render as REAL `<table>`s:
  tracked 11.5px heads, #E8EAED row rules, row hover, wash chips in the
  State cell, tabular numerals, honest "—". Prose is never force-tabled.
  Long ledgers paginate at 10/page via the shared pager (absolute
  ranks/indices, true SHOWING range, hidden when single-page).
- **The Ordered-Fit Rule.** In ranked lists, fit lives in the ORDER and
  its rank markers — never a derived fit column or in-list fit readout.
- **Skill ledgers** render as tonal-chip lists keyed to state color
  (filled where bars overlap, outline otherwise) — no counts lines, no
  detail legends (**The Ledger-Register Rule**; retired band furniture is
  never replaced with invented furniture — **The Furniture-Retirement
  Rule**: facts fold into the meta line or a sanctioned carrier).
- **Tab strips** — Material segmented on grey-wash: white thumb, M3
  shadow, roving arrow-key tablist, hash deep-links.
- **Skeletons** — state language, permitted: #E8EAED blocks pulsing to
  #F1F3F4, M3-shaped to the block they stand in, never a spinner
  (**The Skeleton Rule**). **The Skeleton-Contract Rule:** a restructure
  re-mirrors its skeleton in the SAME commit; a stale-mirrored skeleton
  renders as a bug. Every sidebar tab mirrors its content layout (band →
  instruments → cards) text-free, reserving final heights (CLS).

## Motion

**The M3 Motion Rule.** Durations 150–450ms; standard easing
`cubic-bezier(0.2, 0, 0, 1)`, emphasized `cubic-bezier(0.16, 1, 0.3, 1)`.
Animate **only transform / opacity / filter** — never layout properties;
entrances reserve final space (the CLS contract holds). Sanctioned:
fade-through entrances (≤14px translateY or scale 97→100%), 40–80ms
stagger, tab/dialog/drawer transitions, bar fills on reveal, hover lift
≤2px, press scale ≤0.97, count-ups, skeleton pulse. Still banned:
parallax, autoplaying media, fake numbers, layout-shifting motion, and
anything not honoring `prefers-reduced-motion` (final state renders
immediately). Tokens live once in `app/(app)/v7.css` (`--ob-dur-*`,
`--ob-ease-*`); surfaces consume, never re-derive.

## Rules (binding, one list)

1. **Element budget** — every element maps to a real feature/data need.
2. **Wash Rule** — verdicts by chip/tint only; no red; no region fills.
3. **Blue Command Rule** — one primary per view; blue = action, never success.
4. **Surface-Tone Rule** — borderless tone + M3 level-1 shadow; no hairline cards.
5. **Pill Rule** — every interactive control is a full pill; non-interactive chips 8px.
6. **Radius Ladder** — 16/24/pill/8/6/2; children never exceed their container.
7. **Honest Fraction Rule** — fills at computed fraction; hatched self-report.
8. **Tabular Rule** — numerals Roboto tabular, min-width guarded.
9. **Sparing Label Rule** — one tracked label per instrument block.
10. **Floor Rule** — ≥11.5px UI text; state grey ≥4.5:1.
11. **Effort-Number Rule** — ranked/queued/next-step items carry the number
    they move (e.g. `SP 19 → 22 · +3`), computed, never painted.
12. **Named-Surface Rule** — every surface opens with a header band naming
    itself and carrying its instrument counters.
13. **Sidebar-Nav Rule** — full-height left sidebar, Profile pinned bottom;
    56px brand-only header across the top; bottom nav ≤720px only.
14. **Gutters-Cap Rule** — chrome edge-to-edge; content caps at 1240px centered.
15. **Route-Stable Viewport Rule** — `scrollbar-gutter: stable` on the root.
16. **Ledger-Table Rule** — rows×fixed-columns render as real tables; paginate 10/page.
17. **Ordered-Fit Rule** — rank lives in order + rank markers, not columns.
18. **Ledger-Register Rule** — skill ledgers are tonal-chip lists, no counts lines.
19. **Furniture-Retirement Rule** — cut band furniture is not replaced by invented furniture.
20. **One-Progress-Visual Rule** — one computed progress visual per page; heroes unshared.
21. **Skeleton Rule + Contract** — M3-shaped pulse skeletons; re-mirror in the same commit as any restructure.
22. **Tail-Block Cascade Rule** — any appended override of a shell-responsive
    rule carries its own media guard (unscoped tail blocks once squeezed
    every page's main at ≤720px).
23. **Mid-Width Sweep Rule** — verify 1024 + 1200 alongside 1440/720/390.
24. **Marketing-Four-Color Exception** — the four-color palette is legal
    ONLY as decoration on the marketing landing; never on signed-in
    surfaces (auth included), never as verdicts.
25. **Offline Font Rule** — self-hosted woff2 only; Roboto is the floor.
26. **M3 Motion Rule** — tokens above; transform/opacity only; reduced-motion honored.

## Do's and Don'ts

**Do**
- Start from the `--v-` tokens in `app/(app)/v7.css` (v9 values);
  scope new surface CSS under its own root class. Read the file's tail
  override blocks before adding rules — they win the cascade.
- State every verdict with the wash family; keep one CTA per view.
- Keep content strings and e2e hooks verbatim through presentation changes.
- Draw structural glyphs in CSS; keep the Material subset frozen until a
  deliberate re-subset.
- Restructure a surface → re-mirror its skeleton in the same commit.
- Sweep once token-by-token per surface in the gated screen order; run
  captures at 1440/1200/1024/720/390 before calling a surface done.

**Don't**
- Don't add search, bells, or invented affordances on student chrome.
- Don't paint a number or confirm a claim the engine didn't compute; no red.
- Don't fill regions with wash colors; don't exceed the radius ladder.
- Don't use hosted font sheets; don't expand glyphs beyond the subset.
- Don't consult superseded worlds as reference: the Index
  (`app/globals.css`, retired) and the Navy Console are rejected
  directions. `globals.css` survives only as Tailwind preflight + the
  auth framework hooks — build nothing new on it.
- Don't rely on the network or an LLM during the demo — fallbacks everywhere.
- Don't reintroduce a second register: no 8px card radii, no hairline card
  borders, no square controls, no whisper-shadow cards, no #1A73E8. If a
  stylesheet declares otherwise, the stylesheet is wrong — fix it, don't
  copy it.

## Superseded (one paragraph, then forget it)

The v7 base law (hairline cards, 8px radii, #1A73E8, 13.5px body, whisper
shadows, no-motion) was superseded point-wise by v9 (2026-11-04) and its
amendment rounds; those rulings survive only as the single rule list
above. The Index register (green hairline instrument, Archivo/Fragment
Mono, 6px ceiling) is rejected. When in doubt: v9 tokens in
`app/(app)/v7.css`, this file for law, the surface's tail blocks for its
current cascade.
