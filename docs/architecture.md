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

## Refactoring plan

Done: test runner; document model extracted; engine contract with validation.
Next, each its own commit with build and tests green:

1. Contextual override editing (floating control on the canvas, inspector alternative, clear exit).
2. Split `Inspector.tsx`: shell, object properties, template, page, multi-selection, one file per section.
3. Split `App.tsx` into hooks: persistence, selection and editing, data import, pictures, layout and plan, printing, keyboard, workspace/UI.
4. Performance: measure first (typing, drag, many records, many images), then fix what the numbers show.
5. Styles: done. `src/styles/` is split into ordered files (see `index.css` for the order and the responsive scale: 620 / 850 / 1000); print rules live last in `99-print.css`. Screenshots at phone, tablet and desktop widths were identical before and after the split. Still to do: group by concern rather than history (needs the cascade untangled rule by rule) and drop rules nothing uses.
