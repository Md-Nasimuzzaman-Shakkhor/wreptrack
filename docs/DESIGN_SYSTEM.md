# WRepTrack — Design System

**Direction:** industrial luxury · hardcore gym · premium strength technology. Dark, heavy, bold, precise.

## Colour tokens (strictly monochrome)

| token        | hex     | use                                               |
| ------------ | ------- | ------------------------------------------------- |
| `--obsidian` | #08090B | app background                                    |
| `--carbon`   | #151719 | cards, panels, nav                                |
| `--gunmetal` | #343A40 | borders, dividers, inactive surfaces              |
| `--steel`    | #929BA5 | secondary text, icons, axis labels                |
| `--titanium` | #C8CDD3 | active states, highlights, chart line, focus ring |
| `--platinum` | #F4F4F4 | headings, primary text, primary button fill       |

Derived: `--metal-gradient: linear-gradient(180deg, #F4F4F4 0%, #C8CDD3 45%, #929BA5 100%)` for wordmark and
hero numbers; brushed-steel texture as a tiny inline SVG noise (≤ 1 KB) at 3–5% opacity.
**Never** red, green, neon, pastel, purple. Up/down is shown with ▲ ▼, signs and words, not colour.
Contrast: body text Platinum or Titanium on Obsidian/Carbon (≥ 7:1); Steel only for ≥ 14 px secondary text (≥ 4.5:1).

## Typography (`next/font/google`, self-hosted)

| role              | font                                   | sizes (mobile → desktop)                         |
| ----------------- | -------------------------------------- | ------------------------------------------------ |
| Hero              | Anton, uppercase, tracking 0.01em      | 44 → 96 px                                       |
| Section           | Bebas Neue, uppercase, tracking 0.04em | 24 → 40 px                                       |
| Numbers / weights | Teko 500–600, tabular                  | stat 40 → 64 px; input 56 px                     |
| UI / body         | Inter 400/500/600                      | 14–16 px; labels 12 px uppercase tracking 0.12em |

## Shape & surface

- Radius: 2 px (inputs, chips), 4 px (cards), 6 px max. No pill-shaped cards (badges may be 2 px).
- Signature detail: **cut corner** (8 px chamfer via `clip-path`) on primary cards and buttons.
- Borders: 1 px Gunmetal; active = 1 px Titanium. Hairline "rivet" separators (`— · —`) between sections.
- Elevation by border and inner highlight (`inset 0 1px 0 rgb(255 255 255 / 0.04)`), not soft shadows.
- No glassmorphism except an 8 px blur on the sticky mobile header.

## Components

- **Button** primary: Platinum fill, Obsidian text, Bebas Neue 20 px, 48 px tall (56 px for SAVE). Secondary: outline Gunmetal.
- **Stat block:** label (Inter 12 uppercase Steel) + value (Teko) + unit (Bebas Steel).
- **Delta chip:** `▲ +5 KG` / `▼ −2.5 KG` / `= SAME`, monochrome; assisted exercises invert wording ("LESS ASSIST").
- **Exercise card:** square illustration on Carbon with steel grid, name (Bebas), group · equipment (Inter 12 Steel),
  recorded state = Titanium corner tab "LOGGED".
- **Community badge:** `[users icon] 1,284 MEMBERS` — Teko number, Bebas label, 1 px Gunmetal border, 28 px tall,
  mobile shows `1,284` + icon only (label hidden visually, kept for screen readers).
- **Calendar cell:** completed = Titanium filled square with notch; today = Platinum outline; rest/unrecorded = Gunmetal dot.
- **Chart:** Titanium line, Steel grid dashed 4/4, PB point = Platinum diamond, latest point = ringed; value labels on points.
- **MotivationLine:** small caps line with a leading steel bar; one per page, never above the main action on Workout pages.
- **Status chip (sync):** SAVED / SAVING / OFFLINE DRAFT / SYNC FAILED — icon + text, monochrome.

## Brand assets (Phase 1)

- Wordmark "WREPTRACK" in condensed heavy caps with metal gradient; the "W" and "R" bridged by a barbell bar.
- WR monogram: W and R sharing a central vertical, a horizontal barbell bar with two plates crossing it.
- App icon (maskable 512/192), favicon (32/16 simplified monogram), Apple touch icon.
- Signature7 Tech lockup: "A SIGNATURE7 TECH PRODUCT" — small Inter caps with a thin signature-style stroke mark.

## Layout

- Mobile (< 1024 px): sticky 56 px header (monogram · counter · bell · avatar), content, fixed 64 px bottom nav
  (Home · Workout · Progress · Friends · Profile) with safe-area padding.
- Desktop (≥ 1024 px): 248 px left sidebar (wordmark, nav, Signature7 Tech lockup), top header with counter at right.
- Max content width 1200 px; 16 px mobile gutters, 32 px desktop.

## Motion

Motion library, used sparingly: 150–250 ms ease-out; save confirmation (number "stamps" in), page fade/slide 8 px,
PR celebration = brief metallic sheen sweep. All disabled under `prefers-reduced-motion`.

## Voice

Short uppercase headlines, confident, never shouting paragraphs. Page lines (from `src/content/motivation.ts`):
Login "YOUR NEXT MILESTONE STARTS HERE." · Register "EVERY STRONG JOURNEY STARTS SOMEWHERE." ·
Home "CONSISTENCY BUILDS STRENGTH." · Workout "EVERY LIFT COUNTS." · Exercise "REMEMBER YOUR LAST LIFT. BEAT IT." ·
Progress "SMALL IMPROVEMENTS. EXTRAORDINARY RESULTS." · Friends "TRAIN TOGETHER. PUSH EACH OTHER FORWARD." ·
Profile "YOUR JOURNEY. YOUR DISCIPLINE. YOUR SIGNATURE."

## Exercise illustrations (Phase 4)

Original, faceless, side-view figures drawn from code: `tools/exercise-art/` (`figure.py` = body + equipment kit, `poses_a.py` / `poses_b.py` = the 72 poses, `generate.py` = writes the SVGs). Run `python tools/exercise-art/generate.py` from the repo root. Square 400×400, palette colours only (a test enforces it), steel figure on a carbon grid, the trained muscle lit in Platinum, equipment in Titanium/Gunmetal, a small grip icon (wide / close / neutral / reverse / diamond) in the corner where the grip is the whole point. Each file is about 3–7 KB and lazy-loaded. They are deliberately stylised and angular rather than anatomical; a commissioned set can replace any file as long as the path stays `/exercises/<muscle>/<slug>.svg`.

## Signature7 Tech mark

A pen-stroke "S" and an angular "7" with a signature underline (`SignatureMark` in `src/components/brand/signature-tech.tsx`). Legible down to 14 px tall. It is a hand-drawn placeholder mark; replace it if a designer supplies a final logo.

## Progress chart (as built, Phase 6)

Straight titanium line (no smoothing), dashed steel grid with horizontal lines only, 4 real workout dates on the X axis, padded Y axis. Personal best = platinum diamond, latest = ringed point, others = small hollow points. Value labels on every point up to 10 points (only best and latest beyond that, and where two workouts share a date). Range buttons are 44px tall, one row of five. The history list is the text alternative to the chart, and the chart has a spoken summary.
