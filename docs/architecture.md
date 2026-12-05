# Architecture

SheetShow is being shaped into a **design and output engine** that works on its own or inside another application, with the standalone editor as one client of it.

## Layers (inner to outer)

1. **`src/lib/` – pure logic.** Text layout, merge fields, conditions, placements, print sequencing, crop and line geometry, rich-text runs. No React. Browser use is limited to measuring text (a canvas) and is isolated in `lib/text.ts`.
2. **`src/lib/document.ts` – the document model.** `Doc` is everything the undo history covers; `docFromProject` / `projectFromDoc` convert to and from the saved `.sheetshow` project. Old files keep opening through these two functions.
3. **`src/engine/` – the host contract.** `RecordSource`, `FieldMap`, `ValidationReport` and entry points (`loadDocument`, `fieldsUsed`, `suggestFieldMap`, `recordsFromSource`, `validateDocument`). A host passes plain data; it never needs SheetShow's internal structures, and the engine knows nothing about databases, sign-in or storage. Rendering previews and print output will be added here when the first integration needs it.
4. **`src/hooks/` – editor state.** Document history, selection, view, drawers, image library, printer calibration. Transient interaction state lives here, not in the document.
5. **`src/components/` – presentation.** The Inspector lives in `components/inspector/` (shell, object / template / page / multi-selection properties, one file per section, sharing an `ObjectCtx`). Reads state and calls actions; no business rules.
6. **`src/App.tsx` – composition only** (the goal; see the plan).

## Rules

- Business logic goes in `lib/` or `engine/` with a test in `tests/`. `npm test` needs no extra packages; `npm run check` = types + tests + build.
- Document state (undoable, saved) and interaction state (selection, zoom, open dialogs, drags) stay separate.
- A module imports only from its own layer or inward.

## Refactoring status

Done, each as its own commit with types, tests and build green:

- Test runner (`npm test`, `npm run check`) and benchmark (`npm run bench`, see `performance.md`).
- Document model extracted (`lib/document.ts`); engine contract with validation (`src/engine/`).
- Contextual override editing: a small control beside a selected data-driven object, **Edit this record only** in Properties, a note with **Done** while active; the toolbar toggle is gone. Page layout starts it from **Edit this record’s copy** on a selected card.
- Inspector split into `components/inspector/` (shell, object / template / page / multi-selection, one file per section).
- From `App.tsx` into hooks and lib: `usePrint` + `lib/preflight`, `useShortcuts`, `useFieldDrag`, `useAutosave`, `useSettled`, `useDialogs`, `useStoredState`, `lib/importFlow`, `lib/stack` (page-stack and zoom geometry), `useSelectionOps` (clipboard, groups, align, rotate, layer order), `useDataImport`, `useDataActions` (Data view edits), `usePictureActions`, `useCards`, `usePageDesigns`. `App.tsx` went from 1,517 to about 915 lines.
- Styles split into ordered files with one responsive scale; screenshots at phone, tablet and desktop widths identical before and after.
- Performance measured at 5,000 and 30,000 records: nothing needed fixing (see `performance.md`).

Still to do, in the order that pays off most:

1. `App.tsx`: the text-fit audit, and per-record override state each become a hook; selection state and crop into `useEditor`. Record navigation stays put for now: it is small and tied to the view. What remains should be composition.
2. Engine: rendering a preview and print-ready output from a document and a `RecordSource` without the editor (needs the SVG item renderer to stop reading React context for pictures).
3. Styles: group by concern instead of history (untangle the cascade rule by rule) and delete rules nothing uses.
4. More tests around placements, packet sequencing and conditions.
