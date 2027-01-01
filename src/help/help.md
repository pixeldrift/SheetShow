# SheetShow

SheetShow turns a spreadsheet into printed labels, cards, badges and tags. You design **one** card (or label, or badge), connect parts of it to your data, and SheetShow fills in a copy for every record and lays the copies out on sheets.

> New here? Open the **Project menu** (the pill at the top left) and choose **New blank project** for a blank design (you pick a paper size, a label stock, or your own size) or **New from template…** to start from a ready-made business card, address label, conference badge, cage card or price tag.

## The four views

The tabs at the top switch between four views of the same project.

- **Data**: your records as an editable table. Type in any cell, paste a block from a spreadsheet, and tick which records should print. **Click a column heading to sort by it, click again to reverse it, and drag a heading to move the column**, which is handy when the column you use most (a last name, say) isn't first. The records list under the canvas has the same sortable, movable headings.
- **Template**: the design of one card. This is where you add text, shapes and pictures and link them to your data.
- **Page layout**: how cards (copies of the template) are arranged on sheets of paper. This is where you pick your label stock, preview every sheet and print.
- **Output**: everything that will print, together. Every sheet appears as a thumbnail, grouped by record and labeled with its page template and records, under a one-line summary of what prints. Search for a person's sheets, show just one page template, tap a sheet to open it in Page layout, and print from here.

The **Project menu** (a pill with an arrow, left of the tabs) is different: it isn't a view. It holds New blank project, New from template, Open and Save.

## Quick start

1. Open the **Data** tab and import a CSV or TSV file, or edit the sample records.
2. Switch to **Template** and set the size of one card (or pick an Avery sheet).
3. Open the **Fields** drawer and tap a field to add it as linked text, or drag it onto the design.
4. Switch to **Page layout**, choose your label stock, and check the preview.
5. Press **Print**.

## Working with data

### Importing

Use the upload button in the Data tab (or **Change** in the Fields drawer). You can also **paste cells** copied from Google Sheets, Excel or Numbers into the Paste data box (the clipboard button), or import a **Google Sheet** by its address (the sheet button). A sheet shared with “anyone with the link” comes straight in; for a private one, copy its cells in Google Sheets and paste them. A plain list with no headings comes in as a single column that you name.

You can also paste straight into the table: click a cell and paste. A whole **column** (lines) pastes downward and a whole **row** (tabs) pastes across, adding records or columns as needed. While the data is still only the built-in sample (or nothing has been typed), the first import simply arrives. After that, SheetShow asks what to do with the new records:

- **Replace** uses only the new file.
- **Add** puts the new records after your current ones.
- **Merge** combines both lists and keeps a record once if it appears in both.

If the new file's columns don't match yours, SheetShow lines up the ones that look the same (for example *Bird Name* and *name*) and lets you correct them. Columns it can't match become new columns; you can skip any you don't want. When merging, you choose which columns identify a duplicate (an ID, email or band number works best) and whether to keep your values, fill in blanks, or update with the new ones.

### Choosing what prints

Each row has a checkbox. Unticked records are skipped everywhere: the preview, the page layout and the printout. Click row numbers (Shift or Ctrl/⌘ for several) to select rows, then use **Include**, **Exclude**, **Only these**, **Duplicate** or **Delete**.

### Previewing records

The bar at the bottom of the canvas shows the current record's values on one line, so you can see that the template is really linked to your data. Tap the bar to open the full list of records, then tap a row to preview it. You can **drag a cell** from that list onto the template to add it as a linked text.

The **field names** button at the right of the bar swaps every linked text for its field name, such as `{{name}}`, so you can see at a glance what is variable and what is typed text.

## Designing a template

- **Add things** with the toolbar: **Text**, **Rectangle**, **Image** and **Reference image**. Select a rectangle and use **Convert to…** in Properties to turn it into a text box or a photo placeholder, ready to link to your data. On a narrow screen the add buttons collapse into one **Add** menu.
- **Link text to data**: drag a field from the **Fields** drawer. Over an existing text object it highlights with a link badge, and dropping links it; over empty canvas it adds a new linked text. Or select a text object and tap a field. Or type your own wording with fields in double braces, such as `{{city}}, {{state}} {{zip}}` or `${{price}}`. **Double-tap a text object** to edit it right on the canvas; linked text shows its `{{field}}` tokens while you edit, and tapping outside saves.
- **Conditions in text**: a missing value shouldn’t leave stray punctuation. `{{?title}}, {{title}}{{/}}` shows the comma and title only when there is a title. A `?` opens a condition and `{{/}}` closes it (you can name the closer, `{{/title}}`, and SheetShow checks it matches). Compare with `=`, `!=`, `contains`, `starts` and `ends`, put `!` in front of a word to negate it (`!contains`), use a comma for “any of these” (`= "VIP", "Staff"`), join conditions with `and` or `or`, and add `{{else}}` for the other case. Text to compare with goes in quotes and ignores capital letters and stray spaces; put `~` before it to also ignore spaces, punctuation and accents, so `= ~"very important"` matches “Very_Important” and “veryImportant”. `?name` is always a field: `{{?type = "VIP" and ?band starts "GC"}}★{{else}}·{{/}}`. `{{?name}}` on its own, with no `{{/}}` in the text, just inserts the value, like `{{name}}`. Extra spaces tidy themselves, so `{{first}} {{middle}} {{last}}` has no gap when the middle name is blank.
- **Editing tokens**: tokens show as color-coded plain text, both in the Properties text box and when you double-tap text on the canvas. The small icon in the corner of the Properties text box switches that box to chips (a field gets a small database icon, a condition shows its `?` and an `end` chip); the token you are working in turns back into plain text so you can edit it.
- **Properties**: the **Properties** drawer holds the settings for the selected object. Number fields have small arrows, and you can **drag a field's label** (or its unit) left and right to scrub the value. Hold Shift to go ten times faster, or Alt for fine steps.
- **Reference objects**: switch on **Reference only** for any object (or add a **Reference image**) to use it as a guide: a scan to trace, a mock-up to match. Reference objects are faded to 50% (change it if you like), never print, and a reference image is added locked at the bottom.
- **Drawers**: pull a closed drawer open from the strip on the edge of the canvas. The same strip stays beside an open drawer: drag it to resize the drawer (SheetShow remembers the width), or flick it toward the edge of the screen to close it. Swiping the drawer’s header toward the edge also closes it, and the arrow in the header does too. Nothing else changes a drawer’s width.
- **Select several**: with a keyboard, Shift- or Ctrl/⌘-click objects (or layers). On a touch screen, turn on the multi-select button in the toolbar; then tapping objects or layers adds or removes them, and dragging on empty canvas draws a selection box.
- **Page layout shortcuts:** with a card picked, Ctrl/⌘+D duplicates it, Ctrl/⌘+C and Ctrl/⌘+V copy and paste it, Ctrl/⌘+X cuts it, and Delete removes it.
- **Right-click** (on a computer) an object, a layer, a ruler guide or empty canvas for a menu of what you can do there: edit, cut, copy, paste, group, arrange, lock, delete and more. **Click a ruler guide** to pick it, then press **Delete** (or its **×** button) to remove it.
- **Move and resize with the keyboard held**: hold **Shift** while dragging an object to keep it on one line (straight across or straight up and down). Hold **Shift** on a corner handle to keep its proportions, or turn on the link between **Width** and **Height** in Properties so they always keep their shape. Hold **Alt/Option** while resizing to grow or shrink from the center. The **Pan** button in the toolbar (or holding the spacebar) lets you drag anywhere to move the canvas.
- **Move, resize and rotate**: drag an object, use its square handles, or the round handle above it to rotate.
- **Smart snapping** is on by default (the magnet button). As you drag or resize, an object’s edges and center snap to the edges and centers of other objects, the page and your guides, and a pink line shows what lines up. **Equal spacing** also snaps an object midway between two others, or repeats the gap between two objects beside it, with the gaps marked. Hold <kbd>Ctrl/⌘</kbd> to move freely. The magnet turns all snapping on or off; the small arrow beside it lets you pick what snaps: other objects, equal spacing, the page, guides, and the grid (while it is showing).
- **Arrange** the stacking order with the arrow buttons (send to back, back one, forward one, bring to front), or Ctrl/⌘ + [ and ] (add Shift to go all the way). Layers can also be dragged by their handle.
- **Move the tool bars**: the edit, align and arrange tools float on the canvas. Drag one by its handle to put it anywhere, or drop it on the toolbar at the top (or press its pin) to dock it; drag the divider before a docked group down to float it again.
- **Align** with the bar at the bottom of the canvas. One object aligns to the template; several align to each other.
- **Group** objects with Ctrl/⌘+G so they move, turn and resize together. Alt-click or double-click picks a single member.
- **Rename** a layer by double-tapping its name. **All caps** (the Aa button beside bold-italic-underline) shows text in capitals without changing what you typed.
- **Layers** (the second tab in the left drawer, beside Fields) lists every object in stacking order, with show, hide, lock, and a handle to drag it up or down. It is the way to select something you have made fully transparent.
- **Undo and redo** cover everything: edits, new templates, page setup and data changes.

### Text that fits

Text that gets its words from your data (a linked field, or wording with `{{fields}}` in it) shows a small **database icon** at its corner while you design. The field-names view shows each one on a single line clipped to its box, so a narrow box for a two-digit page number stays narrow even though `{{Page number}}` is longer.

**Tracking** spaces the letters out (or tightens them, with a negative number) in thousandths of an em, and **Pair kerning** turns the font's own letter-pair adjustments on or off.

**Autoscale** shrinks text to fit the box (or one line, or fills the box). **Overflow** says what happens if it still doesn’t fit: **Spill over** the edge, **Clip** at the edge, **Truncate** by dropping the words that don’t fit, or **Truncate…** with an ellipsis. A **text outline** keeps words readable over pictures. In Page layout, **Check text fit** lists every record whose text doesn't fit.

### Corners and frames

Background, border and border size sit on one line. **Padding** and **Rounding** are single numbers you can drag to scrub or tap to type; rounding switches between percent and pixels, and each has a twirl-down for every side or corner on its own. **Circle** makes a shape perfectly round.

## Pictures

Open **Add image** to drop in pictures (PNG, JPG, GIF, WebP, SVG or PDF), a folder or a .zip. SVG artwork stays sharp at any size. They are kept in this browser's image library, and **Download all as ZIP** saves them.

**Color effects** (Properties → Color) work on any picture: hue, saturation, brightness and contrast, black and white, and a color overlay. The color overlay can **tint** the picture (like a colored filter) or **fill** it, so every visible pixel becomes one color and the shape is kept, which turns a black icon into any color you like. **Make transparent** comes first: it cuts black or white (and tones close to it) out of a picture, with a threshold slider, and the tint or fill is applied afterwards.

**Avery templates** opens a window with a to-scale preview of the label and the sheet; pick one, then press **Choose this template**. **Margins** (Template page) draw a dashed safe-area guide, and objects can snap to it (Snapping options → Margins).

**Bleed** (Template page) lets artwork run past the trim edge so a slightly off cut leaves no white sliver; a dashed orange line on the template shows where it ends, and you extend your artwork to it. The most the layout can hold is half the gap between cards (a ½″ gap allows ¼″, a ¼″ gap allows ⅛″), and never more than the room between the outer cards and the edge of the page. On Avery sheets the bleed is held to that, and *Automatic* uses all of it. On a custom layout you choose what gives when your bleed is larger: **limit the bleed** to the gap, or **widen the gaps** on the page layout to make room.

**Arranging the page.** In Page layout the left drawer shows **Templates** instead of Fields: drag a template onto the sheet, or tap **Add** (or the + in the toolbar). Drag any card to move it, and tap its orange turn button (or press R) to turn it a quarter, or pick 0°, 90°, 180° or 270° under *Turn* in Properties; it snaps to the page edges and to other cards (hold Ctrl or ⌘ to move freely). The first change turns the grid into a custom layout; **Back to a grid** returns to columns and rows.

**Record numbers.** Each card has a teal badge with a number, its place in the sequence on this sheet. Cards with the same number show the same record, and each higher number is the next record, so 1, 1, 1, 2, 2, 3 prints three of one record, two of the next, and one of the next. The small database badge at the bottom right is the actual record from your data. Under **Record numbering** in Properties, *One record per sheet* numbers every card 1 and *Each card a new record* numbers them 1, 2, 3… in reading order; changing any card's number by hand makes it *Custom*. Turn on the arrows in the toolbar to see the order (solid to a new record, dotted between copies of the same record).

**Button pins.** The quickest way: open Template properties and tap a size under **Button pins** (1″, 1¼″, 1½″, 2¼″ or 3″, each with its millimeters). The template becomes a circle with its safe area and wrap, and the page fills with as many buttons as fit; your artwork stays as it is. Or start from the ready-made *Button pins* template (2¼″ / 58 mm), already laid out on letter paper with as many round buttons as fit; switch it to any other size with the sizes above. The template is a circle: its edge is the finished face, the dashed teal circle is the safe area, and the faded band out to the amber line is the bleed, the artwork that wraps around the edge onto the back. The switch under the template tabs (in Preview) picks the view: **Bleed** shows everything that prints, faded past the finished edge; **Face** shows only the finished front; **Mockup** shows the face as a physical thing, in perspective with a little thickness, styled for what the template is: **Button** (bevel and highlight), **Card** (paper sheen and a thin edge for its thickness), **Sticker** (gloss and softly rounded corners, like label stock) or **Badge** (a card with a slot for a lanyard). Avery sheets pick a fitting look automatically; change it under **Physical look** in Template properties. The view also applies to the page preview, and none of it ever prints. Any template can be made round with **Round** under Template size. To make a whole design bigger or smaller, turn on **Scale the design with the size** under Template size and change the width or height: everything on the template scales with it and the proportions stay. The sample is "Vote for Pedro"; replace the names with your own data.

**Text on a curve.** Select a text object and open **Text on a curve** in Properties; **Convert to curved text** bends it, and **Convert to straight text** puts it back in its old box. The text bends around the largest circle that fits its box, so make the box square and center it on your artwork. **Position around the circle** moves the text around the rim (0° is the top, 90° the right, 180° the bottom); alignment says whether the text starts, centers or ends at that spot. **Letters face** outward reads clockwise along the top of a badge; inward reads left to right along the bottom. **Hang from** chooses which edge of the letters touches the circle: the top of the text or its bottom. Curved text is a single line and keeps its styled parts (different colors, sizes, weights). Alignment is left, center or right; line height and autoscale do not apply.

**Several designs on one sheet, no data needed.** Say you want six different buttons, A to F, all on one page. Add the templates with **+** above the canvas (with more than will fit, they fold into a menu). Then, in Page layout, open **Repeat templates on the sheet**, say how many of each (4 of each, or 1 of each to alternate A B C D E F), keep **Every sheet is the same** on, and press **Fill the sheet**. If your designs are pictures only, open **Copies without data**, turn it on and choose how many copies of the sheet to print; the data table is ignored until you turn it off again.

**Several page templates.** A project can have more than one page template (a letter, a badge sheet, the back of a page), listed in Properties under **Page templates** just like the individual templates: a letter badge, a name you can edit, and a delete button. All of them share one paper size, since a print job can't mix paper sources, but each has its own layout and numbering. Switch between them with the tabs above the sheet. **WHAT PRINTS** says what prints, in order:
- **Collate by record** prints each record's pages together, then the next record, so you get a welcome letter, a thank-you letter, and a badge for each person in turn. Turned off, every page prints for all records before the next page starts (all the badge sheets, then all the letters).
- **Pages** are the page templates that print, in order. Use the arrows to reorder them, and **Add a page** to print another one.
- **Add back side** copies the page template with its cards mirrored side to side (flip on the long edge), prints it right after the front, and groups the records by one sheet's worth, so duplex printing alternates front and back.
Record order (sorting) and print options are shared by every page; each page has its own size, layout and numbering.

**Column widths.** In the Data tab each column starts as wide as its longest value. Drag the right edge of a column heading to make it narrower or wider (double-tap the edge to fit it again). The two buttons in the toolbar fit every column to its contents, or squeeze them all onto the screen at once, cutting off long values with … (the full value shows when you edit the cell).

**Editing several objects at once.** Select more than one object (Shift-click, drag a box around them, or turn on multi-select in the toolbar) and Properties shows the settings they share. Change a font, color, size, border, opacity, and so on, and it applies to all of them as one undo step. A small amber dot next to a setting (and "Mixed" in a number box) means the selected objects have different values there; whatever you set replaces them all. Controls that only make sense for one object, like the text itself or an exact position, stay hidden until a single object is selected.

**Borders, backgrounds and cropping.** A shape's border can be solid, dashed, or dotted (Border style, under Appearance), and its background can be removed with the small ✕ on the background swatch, the same way as the border. To crop a picture, select it and press **Crop on the canvas** in Properties (or set the percentages under **Crop**). While cropping, the whole picture shows faded behind its frame: drag any edge or corner to trim it, with the picture staying exactly where it is, or drag inside the frame to slide the picture. Cropping needs *Scale to box* set to Fill box. Zoom goes as low as it needs to for very large templates, so a banner can be viewed whole on a phone.

**Print preview** hides everything that doesn't print (guides, hover outlines, artwork past the card's edge) but you can still select and edit: only what is selected shows its handles. **New text** starts with the font, size, color and style you last set, so a whole design stays consistent.

**Zoom to fit.** On a desktop, the **Fit** button at the right of the toolbar zooms so the whole thing is in view and centers it, however far you had wandered (tapping the percentage still flips between fit and 100%). On a desktop each toolbar button also shows its one-word name under the icon.

**Shapes.** Add a **Shape** (a box), a **Circle** (a box with fully round corners; **Square corners** under Appearance turns it back into a box), a **Triangle**, a **Polystar**, or a **Line**. A **Polystar** is any number of points: pull its **Inner size** in to make a star, and leave it at 100% for a plain polygon (a three pointed one is a triangle, which is why **Triangle** is just a shortcut to it). A line has two ends: drag either one on the canvas (hold Shift to keep the angle to 15° steps) or type their positions under Position. Lines can be solid, dashed or dotted, any thickness, and can start or end with an arrow or a dot, so there is no separate arrow tool: add a line and choose an arrow for either end. For anything more elaborate, such as curves, draw it in a design app and bring it in as a picture or PDF.

**Properties sections** (Color, Effects and so on) fold away when you tap their headings, so you can hide the options you are not using.

**Moving around:** drag two fingers anywhere on the canvas, even over an object, to pan, and pinch to zoom, without moving anything. **Overflow warnings:** on the template page a small warning icon appears on a text box whose text will run off the card or out of a visible box for some records; tap it to see which records.

A **data-driven picture** shows a different image for each record. Point it at a column that holds a filename, or build a pattern such as `{{band}}.jpg`. SheetShow finds the closest matching file, flags anything uncertain for you to review, and prints a warning before printing if any picture is missing. Web addresses work too.

## QR codes

Open **Shapes** and choose **QR code**. A short set of steps asks what it should do (web address, contact, Wi-Fi…), whether it is the same on every card or different for each record, and then lets you fill it in with a live look at the first few records. Choose **Skip** to place a plain code, and reopen the steps any time with **Set up with steps…** in Properties. Or do it by hand: in Properties, pick what the code says (a web address, text, email, phone number, Wi-Fi network or contact) and fill it in. Type `{{field}}` in any entry to make a different code for every record, like `https://example.com/{{ID}}`.

Change the dot shape and colors under **Code look**. To put a logo in the middle, choose one from your picture library under **Logo in the middle**; the code switches to high error correction so it still scans. Keep a dark code on a light background, leave a little blank border around the code, and always scan a printed sample before printing a full run. Accents and other languages work. If a record's text is too long for a code, Properties warns you and the pre-print check counts it.

### Rows that close up, and cards that fit their content

For records where some fields are blank (allergens with no notes, an optional phone number), you can stop a card from holding empty space:

1. **Group** the objects that should move (select them, Ctrl/⌘+G). Choose **Stack** in the group's Properties.
2. Objects side by side form one **row**. When everything in a row that comes from your data is blank, the row disappears and the rows after it move up, keeping your designed spacing. Put a divider line in the group as its last row and it always follows the last visible row.
3. In **Template** properties, **Variable height or width** makes the card itself grow or shrink with each record. Choose which edge stays fixed (top, bottom or middle) and the smallest size. In design view the moving edge is striped and a dashed line marks the smallest size; **Preview** shows each record at its own size.
4. A rule on any object can use **Is the first record** or **Is the last record**, for example to hide the divider after the last record.

In a page layout, **Auto layout…** has two flow choices. **Flow down** gives each card the height its record needs and stacks them down each column, then the next column, then a new sheet. **Flow across** gives each card the width its record needs; a row is as tall as its tallest card. Use them with a template whose height (or width) follows its content. A flowed sheet is arranged by the flow, so cards are not dragged by hand.

### Repeaters

A repeater copies something evenly. Add one from **Shapes → Repeater**, or select one or more objects and choose **Repeat this object** (or **Repeat these items**) in Properties to repeat your own design. Switch between **In a line** and **Around a circle**. To change what a repeater repeats without stepping inside it, open it in the Layers list (the twirl-down): drag a layer onto the repeater to add it to the pattern, or drag one of the repeated objects out by its handle and drop it next to another layer.

- **Around a circle:** pick **Wedges** or **Circles**, the **Repeats**, the **Outer diameter** and **Inner diameter** (an inner diameter of 0 makes pie slices), the **Spacing** between neighbors, **Corner rounding**, the **Start angle** and the **Sweep** (under 360° makes a fan). Copies of your own objects can turn to face outward. Use it for game boards, wheels and rings of circles.
- **In a line:** set the **Length** by resizing the box, and turn the repeater to run the line at any angle. **Even** spreads a number of copies from end to end, **Fixed gap** places them a set distance apart, and **Fill** adds as many as fit. With your own objects, **Copies across** and **Copies down** make a grid: the box width and height set how far each direction spreads, and **Copies down** of 1 is a single line. Turn the box 90° for a vertical line.

**Every other fill** alternates two colors. Fill, outline color and thickness work like any other shape. **Box** and **Circle** are shortcuts: each makes a repeater with one box or circle inside, and you set its width and height (link them to keep the shape, or unlink for an oval or a rectangle). In **Layers**, a repeater has a twirldown that lists what it repeats. To change it, **double-click the repeater** (or choose **Edit the shapes inside**, or tap one of those layers): the bar reads "Editing repeater contents", the shapes come out as ordinary objects you can move together, resize, style and add to, the rest of the page fades, and the faded copies follow every change. Press **Done**, Escape, or double-click empty canvas to pack them back. Double-click a grouped object the same way to edit "group contents". **Release** stops repeating and puts your original shapes back where the first copy was (a group when there are several). **Copies to layers** turns every copy into real objects instead: one shape repeated becomes that many shapes in one group, and several shapes repeated become one group per copy, so each repeat moves as a unit. Both can be undone.

### Printing a large design across several pages

For a game board, banner or mural bigger than your paper, make the template its full size under **Template size** (a 24 × 24 in board, for example). Then, in **Page layout → Tile a large design**, turn on **Print the template across several pages**. The design is cut into pages that match your paper size (Letter, Tabloid, A4, A3 or custom), and a small map shows the cut with each page numbered in print order.

- **Overlap** repeats a strip of the design on neighboring pages, so you can trim and line them up. Dashed guides show where the next page begins.
- **Page margin** is the border your printer cannot print on. Each page keeps the design inside it.
- **Corner ticks and a tile label** (for example, "Tile 3 of 9 · row 1, column 3") help you assemble the pages in order.

With several records, every tile of the design prints for the first record, then every tile for the next.

### Saving to Google Drive

When your copy of SheetShow is set up for it, the project menu has **Save to Google Drive** and **Open from Google Drive…**. The first time, Google asks you to sign in and allow SheetShow to save files. SheetShow can only see the files it saved itself, never the rest of your Drive. Saving again replaces the file with the same name (Drive keeps earlier versions under **Manage versions**), and your pictures travel inside the file. Choose **Disconnect Google** in the open window to sign out. If the menu says Google Drive is "not set up," see `docs/google-drive.md`.

### Opening a shared Drive link

If someone shares a project (or a folder of projects) from Google Drive with **Anyone with the link**, choose **Open from a Drive link…** in the project menu, paste the link and pick the project. No sign-in is needed. A SheetShow link ending in `?drive=` and the Drive file or folder id opens the same window by itself. To bring in shared data, use **Data → Google Sheet** with a sheet shared the same way. That is a one-time copy into your project, so later changes to the sheet don't change your records until you import again.

### Barcodes

Choose **Shapes → Barcode** for a Code 128 barcode, the kind most scanners and inventory systems read. It says plain text or numbers (letters, digits and common symbols, no accents), and `{{field}}` tags work, so each record can have its own number. You can switch a code between QR and Barcode under **Code type**. Keep the barcode wide, dark on light, with blank space on both sides, and test-scan a printed sample.

## Cards, tickets and folded pieces

**New from template** also has: a **security access card** (upright, front and back, a person icon for the photo, QR code and barcode), a **student ID** (a person icon for the photo, first and last name, and a barcode strip with the student number), an **event ticket** (the tape and stub color change by ticket type, with seat, date, time and purchase details), a **folded thank-you or invitation card** (front cover, back and two inside pages, printed as Outside then Inside), a **table tent or place card**, a **library book label** (title, author, publisher, date, ISBN and a QR code), a **50-inch banner** (one fixed design with a dotted border and sunbursts, cut across five landscape Letter pages you trim and tape together), and **group shirts** (a script first name and a label like Bride, Maid of Honor or Mom, mirrored for iron-on transfers; its Mockup view shows a pink T-shirt).

**Printed on.** In Template properties, **Printed on** sets the color of the shirt or paper stock, shown behind your design while you work (never printed). Tick **Glossy** beside it to add a plastic sheen in Preview. The **T-shirt** physical look adds a shirt in that color to the Mockup view; shirt sizes vary, and the picture says so.

**Folds.** In Page layout, **Fold** in the page properties (Side fold, Top fold or Tent) draws a dashed fold line across the page, with a small "Fold" label past the edge. It is a guide only: it hides in Preview and never prints. In Preview, **Mockup** then shows the folded piece itself, side by side: front, inside and back for a card, or the two sides of a tent with a hint of the other panel behind it. The panels are your live artwork, so they follow your edits and the record you are on.

**Turn and mirror.** In Page layout, pick a card and use **Turn** (0°, 90°, 180°, 270°) or **Mirror image**. Turning the top half of a tent card 180° is what makes both sides stand upright once folded. Mirroring prints a reversed copy, which is what iron-on and transfer paper need. Both apply when you print.

## Making decisions from your data

- **Alternating templates**: make a second template (the **+** under the canvas) and say which records use it: odd, even, every third, or when a field equals something. Handy for alternating colors or different ticket types.
- **Conditions**: show, hide or restyle a single object depending on a field. For example, show a ribbon only for VIPs, or turn a price red when *sale* is *yes*.
- **Overriding one record**: select an object whose content comes from your data (linked text, text with `{{fields}}`, or a data-driven picture). A small switch on its top-right corner has the data icon (the **original**: your template and data) and the pencil (**override**: change this record only). You can also use **Override this record** in Properties. That starts **override mode**: the selection box turns teal, an **Override mode** note appears over the canvas, and the record bar at the bottom says so. Everything you change applies to the record you are previewing and no other. Inside override mode the data icon only *previews* the original (view only, nothing is lost) and the pencil brings your changes back. **Exit** leaves override mode and goes back to editing the template; your changes to the record are kept. Overrides save as you make them, so there is nothing to confirm. Moving to a different record also leaves override mode, with a short note, and keeps what you did. To remove them, use **Discard override** in Properties. **Select overridden objects** picks everything changed on this record. In Page layout, select a card and choose **Override this record**, then click or double-click anything on a sheet. Records with an override carry a teal pencil on their corner (click it to discard), and **Overridden records** in Properties lists them all, with **Discard all overrides** for the whole set.

## Page layout and printing

- **Label stock**: pick an Avery sheet in either the Template or the Page layout settings and both are set together. Change either one afterwards if you need something custom.
- **Sort** the sheets by any field, add **crop marks**, and preview with the toolbar's print preview button.
- **Printer calibration**: if your printer lands a little off, nudge the whole page in the Page layout settings. Save the setting for that printer, and print the calibration sheet to measure.
- **See every sheet**: beside the toolbar buttons in Page layout, switch between one sheet, all sheets in a scrolling column, or a grid. The arrows under the canvas turn to the next sheet in any of them.
- **One record per sheet**: in Page layout settings choose “One record per sheet” to fill each sheet with copies of a single record, with a sheet for every record, handy for a page of return-address labels per person. The arrows under the canvas turn sheets, and picking a record in the records list jumps to its sheet.
- **Printing** checks your pictures and text first, then opens your browser's print window.
- **Picture PDF** (the button beside Print, on phones too) saves every sheet as a PDF file without a print window. It is a **raster** file: each page is a 200 dpi image with your fonts built in, so the text is not selectable and cannot be edited. On a phone it opens the share sheet (Save to Files, Drive, AirDrop and so on); on a computer it downloads, named "(picture)". For a true PDF with real text and vector shapes, use **Print** and choose **Save as PDF** as the printer.

## Saving your work

SheetShow saves automatically in this browser. Use **Save to file** in the Project menu to keep a copy (one `.sheetshow` file; if you use pictures it asks whether to include them, which makes the file larger, and can shrink big ones to keep it small) and **Open from file** to bring it back, even on another device.

## Shortcuts

- <kbd>Ctrl/⌘</kbd> + <kbd>Z</kbd> undo, with <kbd>Shift</kbd> to redo
- <kbd>Ctrl/⌘</kbd> + <kbd>C</kbd> / <kbd>X</kbd> / <kbd>V</kbd> copy, cut, paste · <kbd>Ctrl/⌘</kbd> + <kbd>D</kbd> duplicate
- <kbd>Ctrl/⌘</kbd> + <kbd>G</kbd> group, with <kbd>Shift</kbd> to ungroup
- <kbd>Ctrl/⌘</kbd> + <kbd>A</kbd> select all · <kbd>Delete</kbd> remove
- Arrow keys nudge; <kbd>Shift</kbd> + arrows nudge further
- Hold <kbd>Space</kbd> and drag to move the canvas, even when you start on an object
- <kbd>?</kbd> opens this list from anywhere
- Zoom: tap the percentage to flip between fit and 100%, double-tap to type a value, drag it to scrub

## About

SheetShow is made by **Nathan D. B. Pizar**, with development help from Claude, an AI assistant from Anthropic. It turns data into something you can hold, and is designed to grow alongside BirdBox.

Found a problem or have an idea? Write to me at [nathan@pizar.net](mailto:nathan@pizar.net).

**If you found this app useful, send me a tip!** My email is linked with Venmo, Cash App, Apple Pay and Chime, so sending to nathan@pizar.net works with any of them.
