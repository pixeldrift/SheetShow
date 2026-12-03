# Keeping SheetShow standalone and inside BirdBox

Goal: keep improving SheetShow as its own app, and have every improvement show up inside BirdBox, without BirdBox's customizations ever being overwritten.

## The rule that makes it work
**Customize through seams, never by editing editor files.** Anything BirdBox needs to differ lives outside the editor, in an adapter, a setting, or a theme. If the editor has to change for BirdBox, the change goes into SheetShow as an option, so both apps get it.

## The seams (what BirdBox supplies)
| Seam | Standalone SheetShow | Inside BirdBox |
|---|---|---|
| **Data source** | Imported CSV, pasted text, Google Sheet | Live BirdBox records (birds, cages, feeding logs) as records and fields |
| **Project store** | Browser storage, a downloaded file, later an account | BirdBox's own database and permissions |
| **Image store** | The browser library | BirdBox photos |
| **User / session** | Optional sign-in | The signed-in BirdBox user |
| **Theme** | SheetShow colors and fonts | BirdBox tokens (colors, fonts, radii) |
| **Chrome** | Top bar, project menu, help | Hidden or replaced (BirdBox navigation, its own project menu) |
| **Features** | Everything on | A list of switches (for example, no Google Sheets import) |
| **Actions** | None | Action codes that open a bird, log a cleaning, and so on |

Inside SheetShow these become TypeScript interfaces (`DataSource`, `ProjectStore`, `ImageStore`, `HostConfig`). The standalone app is the first implementation of each. **The accounts and cloud feature needs the same seams**, so building it this way serves both goals.

## Ways to integrate, from quickest to cleanest
1. **Embed in a frame (start here).** BirdBox shows SheetShow in an iframe in "embed mode" (`?embed=1`), and the two talk with `postMessage`: BirdBox sends records and saved projects in, SheetShow sends the project and print requests out. SheetShow keeps deploying on its own, so BirdBox picks up every improvement automatically. The cost is a less seamless look and a message contract to keep stable.
2. **Shared package.** Move the editor into a package (`packages/editor`) in a monorepo, or publish it privately. The standalone app and BirdBox both import it and pass their adapters as props. BirdBox pins a version and upgrades when it likes, so improvements arrive as a version bump. This needs BirdBox to use the same stack (React and TypeScript) and ideally a shared repo.
3. **Fork and merge.** Not recommended: every upgrade becomes a merge, and customizations slowly collide with improvements.

Suggested path: **add the seams, integrate by frame first, move to the shared package when the seams have settled.** The seams are the work; the delivery method can change later without touching them.

## Keeping the two in step
- One repository for the editor; BirdBox contains no copy of it.
- Semantic versions and a short changelog; the adapter interfaces change rarely and only with a major version.
- A "host contract" test: a fake host that implements every adapter, so a change that breaks BirdBox fails in SheetShow's own checks.
- Feature switches default to on; BirdBox turns things off in its configuration, never by deleting code.

## Questions that decide the details
- What is BirdBox built with (framework, language, hosting), and does it already have users, a database, and file storage?
- Should projects in BirdBox belong to a person, a household or aviary, or both?
- Which BirdBox records should become printable data first (cage cards, bird tags, feeding charts)?
