# UI and CSS audit

Measured on the style sheets in `src/styles/` (about 1,500 dense lines in 11 files). Numbers are from a script that reads the CSS, so they can be re-run after each cleanup.

## What was done in this pass

- **Dead declarations removed.** 42 declarations that a later rule for the same selector (same specificity, later in the cascade) always overrode were deleted, plus one empty rule. Rules that use fallbacks (`dvh`, `clip`, `env()`, `var()`, `calc()`) were left alone on purpose.
- **Near-identical colors merged.** 85 hex colors that sat within 4 points of another color (for example `#e5e6df` and `#e3e5de`, `#b86e46` and `#b76f46`) were mapped to the more common one. Distinct colors went from 319 to 233.
- **Checked by screenshot.** Template, Data, Page layout and Output at desktop width, and Template, Data and Page layout at 390 px, were captured before and after. Desktop was pixel-identical. Phone differed by about 100 pixels, the same as two runs of the same build differ from each other.
- Hover rules for the media library were moved inside `@media(hover:hover)` to follow the policy in `index.css`.

## Findings still open

### Color
- 233 distinct hex values across 890 uses, but only 134 uses of `var(--...)`. The tokens in `01-tokens.css` (`--ink`, `--line`, `--accent` and so on) are used by a minority of rules. About 70 places hard-code the orange family instead of `--accent`.
- Grays and greens drift by one or two steps (`#78847a`, `#8f968d`, `#9aa198`, `#778279` all mean "secondary text"). The tokens `--ink-2`, `--ink-3` and `--ink-4` should absorb them.
- Recommended: define about 8 neutrals, 3 accent steps, danger, success and warning tokens, then replace hex values with `var()` by family. Add one dark-mode block once colors are tokens (there is currently a single `prefers-color-scheme: dark` rule).

### Spacing and the grid
- Gaps use 15 different values (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 16, 22, 24, 28 px) and there are 117 different `padding` declarations. There is no spacing scale.
- Recommended: a 4 px base scale (`--s-1: 4px` through `--s-6: 24px`, with 2 px allowed for hairline gaps), and a rule that layout uses CSS grid or flex with those gaps and no margins between siblings.
- Controls use fixed heights of 24 to 36 px in 118 places. The project rule is 44 px touch targets on phones, but only one `pointer: coarse` rule (rotation buttons) enforces it. Recommended: a shared `--hit` token set to 44 px under `(pointer: coarse)`, applied to `.button`, `.icon-button`, `.tool-button`, `.mini-button`, `.select` and `.property-input`.

### Type
- Font sizes: 8, 9, 10, 10.5, 11, 12, 13, 14, 15 and 16 px. 66 rules use 10 px or smaller, which is hard to read on a phone.
- Recommended: a scale of 11, 12, 13, 15 and 18 px, with 11 px as the smallest text, and inputs at 16 px on phones (to stop iOS zooming in on focus).

### Radius, elevation and layers
- 15 different border radii (2 to 20 px, 50% and 999 px). Recommended: 4, 8, 12 and pill.
- Z-index values run from 1 to 520 with no named layers (several dialogs sit at 300, 310, 400, 450, 500 and 520). Recommended: named layers (`--z-drawer`, `--z-menu`, `--z-dialog`, `--z-toast`, `--z-tour`).

### Duplicate selectors
- 97 top-level selectors are declared in more than one place; 28 of them set the same property to different values (the later file wins). The ones most worth merging: `.number-input input` (4 places), `.drawer-toggle`, `.field-row` (heights 34 and 36 px, border added later), `.topbar-center` (gap 28 vs 22), `.mini-button` (color), `.zoom-control` and `.zoom-percent`, `.library-dialog` (max-height set, then unset), `.convert-row`.
- Several files hold overrides that belong in the first definition (`09-editing-tokens.css` redefines shell and canvas rules). Recommended: fold each override into its original rule, one rule per selector.

### Responsive policy
- `index.css` says only three widths are used (620, 850, 1000). The code also uses 420, 520, 700 and 1100 px. Recommended: collapse to the three documented widths.

### Focus and accessibility
- Several inputs remove the outline (`outline:0`) and substitute a border color. Keep a visible 2 px focus ring for every control (`:focus-visible`), including buttons in dialogs and the new media library.

## Suggested order

1. Tokens: colors, spacing, type, radius, layers (no visual change; replace values with `var()`).
2. One rule per selector: merge the 28 conflicting duplicates.
3. Touch targets: one `--hit` token, applied everywhere.
4. Type scale and the 11 px floor.
5. Focus rings and a dark theme, once colors are tokens.
