# SheetShow

SheetShow is a browser-based variable-data design and print tool. Create an individual item, connect its content to spreadsheet fields, arrange copies on a physical page, and preview the result across records.

## Current foundation

- React + TypeScript + Vite
- CSV and TSV data import
- PNG, JPG/JPEG, and SVG artwork import
- PDF artwork import (first page rasterized at high resolution)
- Inch-based document dimensions (96 CSS pixels per inch internally)
- Template canvas with text and shape objects
- Drag a data field onto the canvas to create a bound text object
- Select a text object and click a field to bind or replace its data source
- Live record preview and record navigation
- Page layout with repeated-record and sequential-record modes
- Rotation (drag the handle, Shift or Snap for 15° steps) and auto-scaling text/images to their box
- Resize handles, multi-select (shift-click or box-select), align and distribute
- Multi-line, wrapping text with Google Fonts, installed fonts (Chromium) or any typed font name
- Data table: edit cells in place, paste from a spreadsheet, add/rename/sort columns, and choose which records print (checkboxes, range select, “only these”)
- Text that stays readable and fits: outline, shrink-to-fit (box or one line) with a minimum size, truncate with “…”, and a text-fit audit
- Alternating templates (“odd/even”, every n-th, or by a field’s value) combined into one output, with output sorting by any field
- Override mode on the printed sheets: change a name, drop in a different photo or restyle one item for a single record. Overridden records are flagged and can be switched back to the template
- Web pictures are checked before printing and can be saved into the library
- Printer calibration: nudge the whole page in thousandths of an inch, save named printer settings on this device, and print a calibration sheet
- Template gallery (File menu → New from template…) with live thumbnails; drop your own `.json` projects into `src/templates/` to add more
- Groups: select several objects and group them (Ctrl/⌘+G). A group moves, turns, resizes (text included), aligns and copies as one; Alt-click or double-click picks a single member; collapsible rows in Layers
- Conditional objects: show, hide or restyle any object by rule (e.g. a ribbon only for VIPs, a symbol by meal choice), with AND / OR / NOT conditions
- Merge fields inside text in double braces, e.g. `{{city}}, {{state}} {{zip}}` or `${{price}}`, with conditions (`{{?title}}, {{title}}{{/}}`, `=`, `!=`, `contains`, `starts`, `ends`, `and`/`or`, `{{else}}`) and automatic space tidying
- Picture color effects (hue, saturation, brightness, black and white, tint, fill, and cutting black or white out), All caps text, and renamable layers
- Sortable, movable data columns (click a heading to sort, click again to reverse, drag to reorder); tracking and pair-kerning controls for text
- A token-aware text editor: `{{tokens}}` show as chips (the one under the caret turns into editable text) or as color-coded plain text, switchable from a corner icon
- Double-tap a text object to edit it right on the canvas (linked text switches to its `{{field}}` tokens while you edit)
- Styling inside a text box: select some words (in the Content box or on the canvas) and Properties › Typography restyles just that selection (font, size, color, weight, italic, underline, all caps, tracking; alignment and line height apply to the selection’s whole paragraphs); with nothing selected a change applies to the whole text. Styling a `{{field}}` styles whatever it expands to. Mixed values show the usual dot
- Movable, dockable tool palettes (edit, align, arrange) and stacking-order shortcuts (Ctrl/⌘+[ and ])
- One full sheet per record ("return address page for everyone in the class")
- Scrubbable number fields (drag a label), stepper arrows, corner radius by % or px with per-corner values, text boxes and photo placeholders
- One undo history for everything, an alignment bar on the canvas, a records drawer with a live linked-data preview, and a field-names view
- Importing data asks whether to replace, add to, or merge (with duplicate removal and column matching)
- Help dialog (user guide in `src/help/help.md`)
- Picture library with drag-and-drop, folder and zip import; data-driven pictures matched from a column or filename pattern
- Import a new CSV/TSV and auto-match its columns to the template's linked fields
- Autosave in the browser, plus save/open project files
- Drag fields onto the design with mouse, pen or touch (long-press)
- Crop marks in the page margins and printing of every sheet
- Browser print support (use “Save as PDF” in the print dialog for a PDF)

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Source layout

```
src/App.tsx              state + wiring (document, per-workspace view state, shortcuts, print)
src/components/Viewport  pan / pinch / wheel zoom, rulers, guides (page is centered; pan 0,0 = centered)
src/components/*Stage    template editor (SVG) and page layout (true physical slot positions)
src/components/Inspector properties, layers, template + page setup
src/lib, src/hooks       presets and data helpers, undo/redo history
```

Shortcuts: Ctrl/⌘ + Z / Shift+Z undo/redo, C / X / V / D copy, cut, paste, duplicate; arrows nudge (Shift = 0.1″); Delete removes.

## Product architecture

The application keeps three concepts separate:

1. **Data source** — imported records and their fields.
2. **Template** — the design of one printed item.
3. **Page layout** — how instances of the template are arranged on physical sheets.

The initial CSV/TSV adapter is intentionally replaceable. Future data adapters can expose hierarchical BirdBox entities and relationships without coupling the editor to BirdBox.

## Importing data

- **File:** a CSV or TSV, from the Data tab or the Fields drawer.
- **Paste:** copy cells in Google Sheets, Excel or Numbers and paste them into the Paste data box. Tabs, commas, semicolons and bars are detected. A plain list with no headings comes in as one column, which you name. A block can also be pasted straight into the data table, starting at any cell.
- **Google Sheets by address:** a sheet shared as “anyone with the link can view” is read directly. A private sheet is brought in by copying its cells and pasting them; there is no sign-in.

All of these finish with the same choice: replace your records, add to them, or merge without duplicates. While the data is still only the built-in sample (or nothing has been typed), that question is skipped and the new data simply arrives; the untouched sample card adapts to the new columns, or is cleared if it cannot.

## Roadmap

- [x] App foundation and visual workspace
- [x] CSV/TSV import and field binding
- [x] Inch-based template canvas
- [x] Record preview and page layout modes
- [x] Editable data table with per-record include/exclude
- [x] Column mapping when importing a new data file
- [x] **Variable images**
  - [x] Image library: drop / browse / folder / zip / multi-select (stored in the browser), download all as a ZIP
  - [x] Picture objects bound to a column or a filename/URL pattern, with `{{field|transform}}` variables and `||` fallbacks
  - [x] Exact → normalized → fuzzy matching, a match-review screen with manual overrides, placeholder picture
  - [x] Web sources via URL patterns (hotlinked, falling back to library pictures if a download fails)
  - [x] Single-file projects (`.sheetshow`, JSON) that can carry the pictures inside them (optional, with shrinking); older .zip bundles still open; pre-print warning for pictures with no match
  - [x] Download web pictures into the library (when the site allows it) and a print-time check that every web picture loads
  - [ ] Focus-point cropping, picture thumbnails in the data table
- [x] Corner radius (circles), frames, opacity, drop shadow and glow on pictures and shapes (shadow and opacity on text too)
- [x] Text outline, overflow policies (shrink / truncate), and a text-fit audit
- [x] Alternating templates and rule-based assignment; sort output by a field
- [x] Per-record overrides on the page layout, with flags and revert
- [x] Bleed: per-template bleed amount, automatic (half the gap) on Avery sheets, and limit-or-widen choice on custom layouts
- [x] Hand-arranged pages: drag templates onto the sheet, numbered cards (same number = same record), order arrows
  - [x] Turn cards in quarter turns
  - [x] Several page designs and a print plan: packets of mixed pages per person or per set, odd/even alternation, front and back for duplex
- [ ] Scannable codes (QR, Code 128) generated from data fields
- [x] Printer calibration offset with saved printer settings and a calibration sheet
- [x] Template gallery with built-in examples
- [x] **Conditional objects and formatting** — rules on individual objects, in the spirit of conditional formatting in a spreadsheet
  - [x] Show or hide any object based on a field; “Show only when…”, “Hide when…” and “Change its look when…” quick starts
  - [x] Change color, fill, frame, opacity, bold/italic, font size, corner radius or replace the text based on a field
  - [x] Conditions: is / is not / contains / doesn't contain / starts with / ends with / is one of / is empty / is not empty / greater, less (numbers, dates), combined with all (AND), any (OR) or none (NOT)
  - [x] Several rules per object, “first match wins” or “all matches apply”, and “Otherwise”; live “applies to N of M records” counts
  - [x] An override on one record beats a rule; renaming or re-mapping a column keeps rules connected
  - [ ] Rules that swap a picture, or compare one field to another
  - [ ] Conditions on a whole layer or group (when groups exist)
- [x] Group and ungroup objects (single-level groups; resize scales text proportionally)
  - [ ] Nested groups, and conditional rules that apply to a whole group
- [ ] **Responsive layout with pinning** — objects that react to each other
  - Pin an object to another (or to the template edge) with a gap, so when text grows or wraps the object below it moves down with it, and a short name pulls its neighbors in
  - Stretch, hug-contents and fill behaviors for boxes, similar to auto-layout / constraints in design tools
  - Pins respect groups and work together with text auto-fit and conditions
- [x] **Basic drawing shapes**: circle (a box with round corners, switchable back) and a straight line with two draggable ends, thickness, solid/dashed/dotted, and arrow or dot ends; same effects, conditions and multi-select editing as other objects
  - Deliberately not planned: multi-point lines, curves, polygons or Bézier editing. Anything more elaborate is drawn in a design app and brought in as a picture or PDF
- [ ] **Icon library**: pick from a library of icons and set their color; icons can be driven by data like any other object
- [x] Smart guides (snap to other objects' edges, centers and equal gaps)
- [ ] “My templates”: save your own designs into the gallery from inside the app
- [ ] Print-ready PDF export with embedded fonts
- [ ] **Accounts and cloud projects** (the next big missing piece: start on a phone, finish on a computer)
  - [x] Single-file save and open (`.sheetshow`), with an option to include pictures (and shrink them)
  - [ ] Save to your own Google Drive: sign in with Google, save and reopen the same file from anywhere (needs a Google Cloud OAuth client ID)
  - Sign in, and save projects to your account instead of downloading a zip; open the same project on any device
  - A single-file project format: one self-contained text file (JSON or XML) with no zip, for download, backup and sharing. Pictures are the catch: either embed them in the file (small ones, as data) or keep them in account storage and reference them
  - Autosave to the cloud with a visible saved/unsaved state, and a project list (rename, duplicate, delete, recent)
  - Offline-friendly: keep working with no connection and sync when it returns; today's browser autosave stays as the fallback
  - Sharing a read-only link or a copy of a project (later)
- [ ] **BirdBox integration** (aviary management app): embed SheetShow inside BirdBox while the standalone app keeps improving
  - One shared core, two thin shells: the editor ships as a package/module with host adapters (data source, project storage, user, image storage, theme, navigation), so BirdBox supplies its own versions of those and never forks the editor
  - Customizations live in BirdBox's adapters and configuration, never in editor files, so updates to SheetShow flow in with a version bump
  - See [docs/parallel-development.md](docs/parallel-development.md)
- [ ] Hierarchical data adapters and **BirdBox action codes**
  - Codes and special fields that deep-link to a specific BirdBox record, or trigger an action
    (log a cage cleaning, a feeding, opening the last bag of pellets).
  - Designed as a general “action code” concept — a code carries a record reference plus an optional
    action — so the editor stays app-agnostic and BirdBox is one adapter among several.
- [ ] **More Avery templates** (labels, cards, badges, tags, plus a few other brands' equivalents), searchable by number and by size
- [ ] **UI cleanup** for a simpler, more consistent experience: one name per concept everywhere, consistent button and section patterns, fewer places to look, the summary line and "Ready to print?" check, the "next step" pill, a mobile-first audit at 390px, and a fuller wording sweep
- [ ] **Rework the per-record override interface** (the data is fine; the UI for finding, making and reviewing overrides needs a rethink)
- [x] Page view showing every sheet in a scrolling column or a grid, as well as one sheet at a time
- [x] Output tab: every sheet that will print, grouped by packet
- [ ] Curved text (low priority)

## License

To be determined.
