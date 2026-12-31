# UI and CSS audit

Measured on the style sheets in `src/styles/` with scripts that read the CSS. The rules that came out of it are written at the top of `src/styles/index.css` and enforced by `tests/css.test.ts`.

## Before and after

| | Before | After |
|---|---|---|
| Distinct hex colors | 319 | 37, all in the palette block of `01-tokens.css` |
| Selectors declared in more than one rule | 97 (28 with conflicting values) | 0 |
| Media queries | 22 scattered blocks, 7 different widths | one file, one block per query, 5 documented widths |
| Font sizes | 8, 9, 10, 10.5, 11, 12, 13, 14, 15, 16 px | 6 steps: 10, 11, 12, 13, 15, 16 |
| Corner radii | 15 values | 3 steps and a pill |
| Gaps, padding and margins | 16 gaps, 27 paddings, 22 margins | 8 steps (plus 1 px hairlines) |
| Box shadows | 52 different | 4 elevation steps plus a few special rings |
| Layers (z-index) | 1 to 520, unnamed | named layers above the work area |
| Touch targets under 44 px on a phone | 187 elements | 0 (small controls get an invisible 44 px hit area) |
| Secondary text contrast | 2.6 to 3.9 : 1 | 4.5 : 1 or better on every surface |
| Focus ring | removed on several inputs | one visible ring for every control |

## The palette (`01-tokens.css`)

- **Neutrals** (a faintly green gray): `--ink`, `--ink-2`, `--ink-3`, `--ink-4`, `--line-strong`, `--line`, `--line-2`, `--panel`, `--canvas`, `--surface`.
- **Accent** (burnt orange): `--accent`, `--accent-ink`, `--accent-deep`, `--accent-edge`, `--accent-line`, `--accent-soft`, `--accent-wash`.
- **Data** (slate blue): `--data`, `--data-ink`, `--data-mid`, `--data-line`, `--data-soft`.
- **Amber** `--amber` and **guide pink** `--guide` (smart guides only).
- **Teal** (override mode): `--teal`, `--teal-ink`, `--teal-line`, `--teal-soft`.
- **Status**: `--danger`, `--danger-soft`, `--ok`, `--ok-mid`, `--ok-line`, `--ok-soft`.
- **Channels** for transparent tints and shadows: `--ink-rgb`, `--accent-rgb`, `--teal-rgb`, used as `rgb(var(--ink-rgb) / 12%)`.
- **Token editor** syntax colors (`--tk-*`) are a separate small set on purpose: field green, condition orange, string blue.

### What each color means

| Color | Means | Use it for | Never for |
|---|---|---|---|
| Gray-green neutrals | Structure | Text, borders, panels, resting icons, hover fills | Emphasis |
| Orange | Where you are, what to do next | The primary button, current tab, selection, keyboard focus, drop targets | Decoration, hover fills, informational labels |
| Blue | Data | Fields, linked objects, the data source, `{{field}}` tokens, the Data tab | Buttons, selection |
| Green | Good news | Saved, matched, loaded, success messages | Data, selection, active states |
| Teal | One record only | Override mode | Anything else |
| Amber | Needs attention | Warnings | |
| Red | Problem or destructive | Errors, delete | |

Hover fills are neutral (`--panel`); only fields hover blue.

The interface itself needs about a dozen of these (the neutrals and the accent); the rest are states.

## Other scales

- Spacing `--s-1` to `--s-8` (2, 4, 6, 8, 10, 12, 16, 24 px). Layout uses flex or grid with `gap`; avoid margins between siblings.
- Type `--fs-1` to `--fs-6` (10, 11, 12, 13, 15, 16 px). Phone inputs use 16 px so iOS does not zoom.
- Corners `--r-1` (4), `--r-2` (8), `--r-3` (12), `--r-pill`.
- Elevation `--shadow-1` to `--shadow-4`: hairline lift, card or popover, menu or drawer, dialog.
- Layers `--z-drawer`, `--z-menu`, `--z-drag`, `--z-dialog`, `--z-popover`, `--z-tour`.
- Touch `--hit` (44 px), applied in the `(pointer: coarse)` block at the end of `90-responsive.css`.

## File layout

`01-tokens` (palette and scales) → `02` to `10` (components by area) → `11-presets` (template gallery, new-design dialog, label stock browser, button sizes) → `90-responsive` (everything that depends on pointer, width or motion) → `99-print`.

## Decisions worth knowing

- **Contrast over exact match.** The old secondary gray (`#78847a`) was 3.9 : 1 on white, and the 8 to 10 px labels were set in an even lighter gray. `--ink-3` is now `#667268` and every real text label uses it; `--ink-4` is kept for icons, placeholders and disabled states. `--accent-ink` was darkened for the same reason.
- **Pure black stays in print.** Crop marks keep `#000`, since print registration needs true black.
- **The 1100 px width stays.** Below it the Picture PDF button drops its label; at 1024 px the label made the tabs wrap and overlap, so it is documented as a fourth width instead of being folded into 1000.
- **Dead rules were removed, not "fixed".** A narrow-screen `.drawer-slot { position: absolute }` rule had never applied (a later base rule always won), so it was deleted instead of changing the drawers.
- **A hover rule now works.** `.title-input:hover` used to be overridden by a later base rule; with all hover rules in one block at the end it now shows its border on hover.
- **Stepper hover stays where it was** (`07-controls.css`) so a pressed stepper keeps the pressed color while the pointer is over it.

## How it was verified

Computed styles of every element were recorded before and after at 390, 700, 760, 1024 and 1400 px (template, selected, data and page layout views), plus the first-run welcome and gallery, the new-design dialog and the label stock browser. After the duplicate-rule merge the only differences were sub-pixel rounding. After the palette, scale and touch changes the differences are the intended ones: slightly different grays, 2 px spacing shifts, 44 px touch sizes on touch screens, and a 10 px type floor.

## Still open

- **Colors in the TSX files: done.** Design content colors (what a new object starts with, the sample card, print black and white, the shirt) are in `src/lib/designColors.ts`. Colors for selection handles, guides and placeholders drawn on the canvas are CSS variables listed in `src/lib/uiColors.ts`. The sample templates keep their own colors in `src/templates/`, and the logo is a brand mark. A test fails if a component adds a hex of its own.
- **Margins between siblings.** About 140 margin declarations remain. Replacing them with `gap` changes nothing you can see, and each one depends on its parent's layout (and on `:first-child` tricks), so it is not worth a bulk rewrite. New code uses `gap`; convert old margins when a rule is touched anyway.
- **Dark theme.** Colors are tokens now, so a dark palette is one block in `01-tokens.css`; the interface has not been designed for it yet.
- **Phone check**: Template, Data, Page layout, Auto layout, template gallery and the picture library were checked at 390 px. The Auto layout dialog was squeezed to 163 px by a leftover panel measurement; it now uses the full width on phones.
