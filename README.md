# SheetShow

SheetShow is a browser-based variable-data design and print tool. Create an individual item, connect its content to spreadsheet fields, arrange copies on a physical page, and preview the result across records.

## What's shipped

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
- Button pins: round templates (trim, safe area and bleed drawn as circles) in the common sizes, packed onto letter paper, with a "Vote for Pedro" sample; a canvas switch for Bleed, Face and a physical "finish" view (button bevel, card edge, glossy rounded-corner sticker, badge with lanyard slot) chosen automatically for Avery sheets and drawn in the app, with no pictures needed
- Text on a curve: around a circle, outward or inward, hang from the top or bottom of the text, shifted to any angle, with mixed colors and styles, and one-click conversion to and from straight text
- Print order: pick the pages that print and turn on **Collate by record** to print each record's pages together; Print and Save as PDF buttons; the Output tab shows every sheet
- A Shapes menu (rectangle, circle, line, arrow) and keyboard shortcuts (copy, paste, duplicate, select all, undo, group…) listed in Help, opened from anywhere with `?`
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

What is still ahead. Everything above under "What's shipped" is done.

### Next
- [ ] **Save your work anywhere** (the most important gap): start on a phone, finish on a computer. Today projects autosave in the browser and download as a single `.sheetshow` file (optionally with pictures inside)
  - The hooks are in place: `src/lib/locations.ts` lists the places a project can be saved to, and Google Drive shows as "coming soon" in the project menu and the Save dialog. A new place is one more entry there
  - Either save to the person's own Google Drive (sign in with Google; needs a Google Cloud OAuth client ID; no accounts or storage to run) or create user accounts with projects stored on a server. See the notes below the list
  - Autosave to the cloud with a visible saved/unsaved state, a project list (rename, duplicate, delete, recent), offline-friendly with sync when the connection returns
  - Sharing a read-only link or a copy of a project (later)
- [x] Code 128 barcodes (shipped alongside QR codes; encoder in `lib/code128.ts`, verified against a real decoder). QR codes: see `lib/codeContent.ts` for what a code says and `lib/qr.ts` for drawing it)
- [x] SVG artwork imports, places on the canvas, and is listed with the other formats (print and QR-logo use still to be checked)
- [ ] Print-ready PDF export with embedded fonts (today Save as PDF uses the browser's print window)
- [ ] “My templates”: save your own designs into the gallery from inside the app
- [ ] **More Avery templates** (labels, cards, badges, tags, plus a few other brands' equivalents), searchable by number and by size
- [ ] **Icon library**: pick from a library of icons and set their color; icons can be driven by data like any other object
- [ ] **UI cleanup**: one name per concept everywhere, consistent button and section patterns, fewer places to look, the summary line and "Ready to print?" check, the "next step"
- [ ] Linked text boxes and continuation pages for longer documents
- [ ] **Named styles** (to look at later): define styles such as "Title" and "Subheading", like InDesign or Google Docs, but for more than text: a style can hold a shape's fill, border and rounding, a picture's fit and effects, spacing and shadows, so changing the style updates every object that uses it. Most useful for longer documents and page layouts with a lot of text; less needed for a one-template badge or business card where the single template already makes everything variable. Open questions: how styles show in Properties and Layers, overriding one object without breaking the link, importing a style set from a template, and how rules and per-record overrides combine with a style
- [ ] **Designs without data** (to look at later): make it clear that a data source is optional, so a plain design with no variables never feels like it is missing a step. Keep the data features discoverable but out of the way: say "cards" or "copies" instead of records when there is no data, tuck records-per-sheet and numbering away, offer "Just a design, no data" next to the data choices in the new-project dialog, and keep one clear "Add data later" entry point. Do not hide the data feature completely
- [ ] **Which records print** (to look at later): an advanced filter on the records themselves (every second record, odd or even, every n-th from a starting record), separate from alternating templates, which only chooses the design

### Later
- [ ] **Responsive layout with pinning**: pin an object to another (or to the template edge) with a gap, so when text grows or wraps the object below it moves with it; stretch, hug-contents and fill behaviors, working with groups, auto-fit and conditions
- [ ] **BirdBox integration**: embed SheetShow inside BirdBox while the standalone app keeps improving. One shared core, two thin shells: the editor ships as a package with host adapters (data source, project storage, user, image storage, theme, navigation), and customizations live in BirdBox's adapters, never in editor files. See [docs/parallel-development.md](docs/parallel-development.md)
- [ ] Hierarchical data adapters and **BirdBox action codes**: codes that deep-link to a BirdBox record or trigger an action (log a cage cleaning, a feeding). Designed as a general "action code" concept so the editor stays app-agnostic

### Smaller leftovers
- [ ] Focus-point cropping and picture thumbnails in the data table
- [ ] Rules that swap a picture, or compare one field to another
- [ ] Conditions on a whole layer or group; nested groups
- [ ] Curved text: autoscale between a start and end angle
- [ ] Cut guides and crop marks for round cards
- Deliberately not planned: multi-point lines, polygons or Bézier editing. Anything more elaborate is drawn in a design app and brought in as a picture or PDF

## License

To be determined.
