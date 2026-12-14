# Saving to Google Drive

SheetShow saves and opens projects in a person's own Google Drive straight from the browser. There is no SheetShow server: sign-in uses Google Identity Services, and the only permission asked for is `drive.file`, so the app sees only files it created itself.

Google requires every site that signs people in to have an OAuth client ID. A client ID is public (it ships in the page), so it is safe to build into the site. Create one once:

1. In the [Google Cloud console](https://console.cloud.google.com/), create or pick a project.
2. **APIs & Services → Library**: enable the **Google Drive API**.
3. **APIs & Services → OAuth consent screen**: choose External, fill in the app name and your email, and add the scope `.../auth/drive.file` (it is a non-sensitive scope, so no Google review is needed). While the app is in Testing, add your own address under Test users. Publish it to let anyone sign in.
4. **APIs & Services → Credentials → Create credentials → OAuth client ID → Web application.** Under **Authorized JavaScript origins** add where the site runs: `https://pixeldrift.github.io` (the origin only, with no path) and `http://localhost:5173` for local work.
5. Copy the client ID (it ends in `.apps.googleusercontent.com`).

## Opening shared links (no sign-in)

To open a project from a Drive link that anyone with the link can read, SheetShow also needs a **Google API key** (public, like the client ID):

1. **APIs & Services → Credentials → Create credentials → API key.**
2. Restrict it: **Application restrictions → Websites** and add `https://pixeldrift.github.io/*` (and `http://localhost:5173/*` for local work); **API restrictions → Google Drive API**.
3. Add it as the variable `GOOGLE_API_KEY` (or `VITE_GOOGLE_API_KEY` locally).

The owner shares a file or folder as **Anyone with the link → Viewer**. Then anyone can use **Open from a Drive link…** in the project menu, or follow a link like `https://pixeldrift.github.io/SheetShow/?drive=<file or folder id>`, which opens the same window with the address filled in and asks before anything is replaced. This is read only; saving always needs a sign-in.

Then give the client ID to the build:

- **Deployed site:** in the GitHub repository, **Settings → Secrets and variables → Actions → Variables**, add a variable named `GOOGLE_CLIENT_ID`. The next deploy turns Drive on.
- **Local:** put `VITE_GOOGLE_CLIENT_ID=your-id` in a `.env.local` file and restart `npm run dev`.

Without a client ID, the project menu shows Google Drive as "not set up" and everything else works as before.

## How it works

- Save: finds a file with the same name that SheetShow saved before and replaces it (Drive keeps version history), or creates a new one.
- Open: lists the `.sheetshow` files SheetShow saved and downloads the one you pick.
- The access token lives in memory only and expires after an hour; Google asks again when needed. **Disconnect Google** revokes it.
- Code: `src/lib/drive.ts`, `src/lib/locations.ts` and `src/components/DriveOpenDialog.tsx`.
