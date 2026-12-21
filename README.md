# Dev Gazette

Marco Sosa’s editorial developer portfolio, built with React, TypeScript, Vite, and Tailwind CSS 4.

## Run locally

Use Node 22.19 or newer (Pages builds use 22.23.4) and `npm ci`. Copy `.env.example` to `.env` if you need local secrets. Keep all credentials server-side and out of Git.

| Command | Runtime | Saved editions |
| --- | --- | --- |
| `npm run dev` | Vite and Node middleware | `data/content.json` |
| `npm run dev:pages` | Built site and Pages Functions in Wrangler | Local D1 under `.wrangler/state` |
| `npm run build` then `npm start` | Standalone Node server at `127.0.0.1:3000` | `data/content.json` or `CONTENT_FILE` |

These stores are independent. Use **Export JSON** and **Import JSON** to move an edition between them. The local Pages command builds the app, applies local migrations, then starts Wrangler. Rebuild after changing the front end. Wrangler also accepts a private `.dev.vars` file for local Pages secrets.

## Deploy marcososa.site on Cloudflare Pages

The Git-integrated Pages project builds the SPA and automatically compiles `functions/api/[[path]].js`. Only `/api/*` invokes Functions, as specified in `public/_routes.json`. The [SPA fallback](https://developers.cloudflare.com/pages/configuration/serving-pages/) serves old portfolio URLs so React can restore the matching section or article. Keep the deployment root free of a top-level `404.html`.

1. Confirm the existing project points to this repository, with production branch `main`, root at the repository root, build command `npm run build` and output directory `dist`. Use the current Pages build image and a Functions compatibility date of 2026-12-01 or newer. The local Wrangler config only supplies the local D1 binding.
2. For a new database, run the commands below in order. For an existing database, skip creation and apply only missing migrations, once each. If all five application tables exist and `PRAGMA table_info(daily_joke);` shows `id` as the primary key, run only the final command. If it already shows `language`, skip that command too.

   ```sh
   npx wrangler d1 create marcososa-portfolio
   npx wrangler d1 execute marcososa-portfolio --remote --file=migrations/0001_gazette.sql
   npx wrangler d1 execute marcososa-portfolio --remote --file=migrations/0002_crossword.sql
   npx wrangler d1 execute marcososa-portfolio --remote --file=migrations/0003_multilingual_jokes.sql
   ```

   [Migration 0003](migrations/0003_multilingual_jokes.sql) preserves the old cache as English and allows one row per language. Deploy the matching Pages Function before enabling the production binding. Older deployments query the removed `id` column. Verify that `PRAGMA table_info(daily_joke);` lists `language`, `day`, `joke` and `retry_at`.

3. In **Workers & Pages → project → Settings → Bindings**, [bind the production D1 database](https://developers.cloudflare.com/pages/functions/bindings/#d1-databases) as `DB`. Under **Variables and Secrets**, set a strong, unique encrypted `ADMIN_PASSWORD`. Add the optional encrypted secrets `API_NINJAS_KEY` for English jokes and `APIVERVE_API_KEY` for the daily crossword. Leave previews unbound and read-only, or give them a separate database and secrets. Never share the production binding with previews.
4. Deploy a preview before releasing `main`. Check `/`, `/resume`, `/technical-notes`, both languages and the résumé download. With a disposable preview database, sign in at `/#admin`, publish a test edit, reload, then sign out. Check that `/api/admin/content` returns 401 after sign-out. An unconfigured editor returns 403.
5. Once ready, push `main` to trigger the production build. Verify the custom domain, `/api/content` and editor login. Binding and secret changes require a new deployment. Deploying only the contents of `dist/` leaves the editor unavailable.

### Content, quotas and recovery

The tracked starter edition is public. It matches the saved DevGazette edition at import, so no data import is needed. With an empty database, the first save creates the first D1 edition. Future deploys preserve saved edits. Each publish validates the same JSON used by the editor, checks the revision atomically and retains the latest two saved editions. A stale draft gets HTTP 409. Session digests, failed sign-ins, daily jokes and the crossword use separate tables in that database.

- [Pages static traffic](https://developers.cloudflare.com/pages/functions/pricing/) is unlimited when it bypasses Functions. [Workers Free](https://developers.cloudflare.com/workers/platform/limits/) allows 100,000 requests daily across the account and 10 ms CPU per invocation. A visit in either language normally makes two API requests, one for content and one for the joke. Switching languages may fetch another joke. Scrolling near the Gazette adds a crossword request. Tab focus, hourly joke refreshes and editing also consume requests.
- [D1 Free](https://developers.cloudflare.com/d1/platform/pricing/) includes 5 million rows read and 100,000 rows written daily. Ordinary page views read at most one edition, one cached joke and one cached puzzle. The editor caps the serialized document at 1,999,000 bytes to leave room for metadata within the [D1 row limit](https://developers.cloudflare.com/d1/platform/limits/). Keep images in static assets.
- Without a database, the site shows the bundled edition and locks editing. If the API is unavailable on first load, the browser can display that same public snapshot, which may be older than published edits. Never put private information in the starter JSON.
- **Content recovery** — Keep private exports before significant changes. Import a saved export and publish to restore it. If needed, retrieve the previous JSON from D1 with `SELECT document FROM editions ORDER BY id DESC LIMIT 1 OFFSET 1`. Before two saves exist, the original edition is in Git.
- **Code rollback** — Restore the previous Pages deployment for immediate recovery. The original portfolio is preserved on `legacy-portfolio` at `965557a`. To restore that code in Git, start with a clean `main`, run `git restore --source=legacy-portfolio --staged --worktree -- :/`, review the change and commit it. This leaves D1 intact.

## English and Spanish

Choose **EN** or **ES** in the header, a linked article, or the editor. English is the default. Each browser remembers its choice in `dev-gazette.language`. Switching languages keeps the active profile, article URL, and unsaved editor changes.

In `/#admin`, open **Spanish translations** and select the masthead or a section. Edit the Spanish fields and click **Save & publish**. Custom translations are stored in the profile or section's `es` map in the server JSON and included in exports. Identical source text within one section shares a translation. If you change the original wording, review its translation again. Untranslated text appears in the original language.

`react-i18next` uses `src/locales/ui.es.json` for the interface and `src/locales/content.es.json` for the initial portfolio copy. The daily joke follows the selected language. External demo data, code samples, and URLs are preserved as supplied.

## The Daily Crossword

Visit `/#gazette` to play beside the lead satire. The puzzle moves below the story on smaller screens. Pick a cell or open **All clues**. Type to advance, use the arrow keys to move and press Space or tap the same crossing twice to switch direction. Enter and Shift+Enter cycle through clues. **Check** marks errors and **Reveal letter** fills the selected square. This browser remembers the current grid and letters. The controls follow EN/ES while the clues and answers are in English.

Set `APIVERVE_API_KEY` in the private local `.env` and restart Vite. The server requests a 15×15 crossword at medium difficulty from APIVerve with `theme=random`. The browser loads it through `/api/crossword`. Each Node process caches the puzzle until the UTC date changes. Pages shares the grid through D1 by date and theme. Failures are retried after an hour on the next request. Missing credentials, unavailable storage, malformed responses and network errors select a fixed 9×9 mini puzzle with mixed topics. No external HTML is rendered.

## Dad Joke of today

The card in `src/components/DadJoke.tsx` uses `src/hooks/useDadJoke.ts` to request a joke in the reader’s language. Node and Pages share the provider code in `server/joke-provider.ts`.

| Language | Local endpoint | Provider |
| --- | --- | --- |
| English | `/api/dad-joke` or `/api/dad-joke?lang=en` | [API Ninjas](https://api-ninjas.com/api/dadjokes) uses the server-only `API_NINJAS_KEY`. Set it in `.env` and restart the local server. Never prefix it with `VITE_`. |
| Spanish | `/api/dad-joke?lang=es` | [JokeAPI](https://v2.jokeapi.dev/) needs no key. Requests use Spanish, safe mode and all six content filters in the Programming, Misc and Pun categories. Two-part jokes display the punchline on a separate line. |

Each language has its own daily cache, stored in D1 on Pages and in memory per Node process. The first request each UTC day fetches that language’s joke. After a failure the server waits a minute before allowing another attempt. TanStack Query keeps the languages separate in the browser and refreshes the active language hourly. While loading or if a provider is unavailable, the card uses the matching local joke in `src/data/dadJoke.ts`. Pages also uses these fallbacks when D1 is unbound.

To check live results, run `npm run dev`, open both endpoints on the local server, then switch between English and Español on the page. Run `npm run test:server`, `npm run test:pages` and `npm test` for automated checks of provider responses, D1 and the browser. The Playwright servers set `DISABLE_JOKEAPI=1` to avoid live Spanish requests during automated tests.

## Content editor

Configure `ADMIN_PASSWORD` for your chosen runtime as described above. Open `/#admin` or use **Edit edition** in the footer, then sign in. The default edition uses one Senior Web Application Developer profile. It presents React and TypeScript as the main specialty, includes backend and data experience, and lists applied AI under ongoing training.

1. Edit the current profile directly and click **Save & publish**. Profile selection appears only when you duplicate a profile or import a document with several profiles. In that case, select **Use this profile** before publishing to switch editions.
2. Use **Profile & masthead** to edit the name, contact details, edition label, technologies, specialty, and byline.
3. Select a section to edit its introduction, developer note, articles, contact dialog, or freeform text. Articles support paragraphs, tags, images, links, and card/newspaper layouts. Introduction text keeps bold segments and drop caps.
4. Add, hide/show, move, or remove sections. Navigation and section numbers follow the visible order. Duplicate a profile to create another perspective; inactive profiles can be deleted.
5. **Export JSON** downloads all profiles and their active selection. **Import JSON** validates a file and loads it into a draft for review. Only **Save & publish** changes the server. **Discard changes** restores the last saved version.

### Recent courses

The **Courses** tab edits a shared list that appears just below the navigation on every profile. Enter the official course title, issuer, month, and direct credential URL. The logo path, issuer link, and credential ID are optional. The homepage shows the newest courses first and hides the section when the list is empty. Local logos live in `public/content/`.

The list is saved in the top-level `courses` array. Older JSON files without this field still load. To add the initial courses to an existing deployment, copy just the `courses` array from `public/content/default.json` into the exported server JSON, then import and publish the updated file.

### Standalone Node storage

- `public/content/default.json`: versioned starting content, used until the first save.
- `data/content.json`: current saved content (gitignored), created on the first save. Saves use a temporary file and atomic replacement.
- `data/content.json.bak`: previous saved content for recovery. Stop the server before restoring a backup over `content.json`, then restart it.
- `CONTENT_FILE`: optional absolute path to move the live JSON file onto a persistent disk. The backup is stored beside it.
- `public/content/`: stable local image paths, such as `/content/insanity.png`. Place additional images here and reference their URLs in the editor. JSON exports contain image references, not image files.

Use **one Node server process with a writable persistent disk**. Upload `dist/`, `server/`, `shared/`, and `public/content/` along with the package metadata, or deploy the checkout and run `npm run build` followed by `npm start`. Keep the runtime data directory across redeployments. A read-only or ephemeral filesystem cannot retain these edits; this file-based store is not designed for multiple server instances. Changes appear on the next page load, or when an open portfolio tab regains focus.

### Editor access

Set a unique `ADMIN_PASSWORD` on each server, including local development. Leave it unset to disable the editor. Never use a `VITE_` prefix. Use HTTPS outside localhost and preserve the public Host header when proxying to Node. Restarting Node clears local sessions. On Pages, changing the password and redeploying invalidates existing sessions.

Sign-in creates a random eight-hour session. Pages stores a digest in D1 and Node keeps local sessions in memory. The browser uses an HttpOnly, SameSite=Strict cookie with Secure on HTTPS. Five failed attempts from the same address trigger a temporary limit. **Sign out** revokes the session. If a session expires on save, sign in again in the same tab to keep your draft.

The public API returns only visible sections from the active profile. Reading the full saved document and publishing require a session. Keep backups and runtime JSON outside the public directory. The bundled starter file in `public/content/default.json` is always public. Static hosting can display that edition but cannot run the password-protected editor.

### Experience and résumé

Each profile has an editable **Professional Experience** section. The page shows the first three positions and a control to expand the rest. The PDF uses the active language and includes the résumé headline, summary, technical skills, positions, education, shared courses, ongoing training and clickable contact links. The default headline is Senior Web Application Developer. Edit the name, title, phone and portfolio URL in **Professional Experience** independently of the masthead. Email comes from the active profile. Blank names and headlines fall back to the author and profile names. A blank résumé phone omits it. It runs in the browser on demand. Edit work history separately for each profile. The timeline and PDF use the same position data.

The work history combines Marco’s résumé and OCC profile. The contact dialog uses the email and phone configured under **Profile & masthead**. Social links are shared in `src/data/contact.ts`.

### Migrated work

The portfolio features Flash-Wash, the Module Federation case study and the Todo refactor. The apps keep their original deployments. The Flash-Wash image is a screenshot of the local booking demo. The original portfolio source supplied the article text and code examples. The Todo example uses the task's initial completion state on the first toggle.

Use **Article slug** to create a shareable `/#article/<slug>` link. Slugs are unique within a profile and only work when the story is visible in the active edition. The app handles the old project and case study indexes, the Module Federation detail page, `/resume` and all three old technical note anchors. Keep the existing slugs to preserve those links.

The editor supports headings, paragraphs, bullet points, code snippets, project status and a choice of interactive demo. Multiple snippets under one heading appear as switchable examples. The Todo demo loads six JSONPlaceholder tasks and keeps checkbox overrides locally. It provides a sample list if the service is unavailable.

The [two form examples](https://www.marcososa.site/technical-notes) now share the `react-forms-with-zod` article. Select **Form comparison** in the editor to attach the interactive example. React Hook Form handles the short inquiry and TanStack Form handles a dynamic project brief. Both validate with Zod and preview the result locally. Closing the article clears the demo data.

### Future interactive demos

Use the demo selector to attach a registered React component. The demo ID is validated in `shared/content-schema.mjs` and mapped to a lazy import in `src/components/ArticleDialog.tsx`. The JSON contains display data and a demo ID. Code samples are displayed as text and never executed as a demo.

A future LangChain assistant for sales and returns can follow the same registration pattern. Keep model calls and credentials in a separate server handler with its own public demo endpoint and use fictional orders for examples. The demo should have no access to editor sessions or portfolio writes. No agent or model dependency is included yet.

### Extending sections

Existing section types are introduction, experience, projects, reports, notes, Gazette, contact, and freeform text. Add or remove instances in the editor with no code changes. To implement a new visual section type, add its TypeScript shape in `src/types/content.ts`, validation in `shared/content-schema.mjs`, a template in `src/content/templates.ts`, editor fields in `src/components/admin/Fields.tsx`, and a renderer in `src/components/ContentSection.tsx`. IDs remain stable when titles or order change; visible sections automatically populate navigation.

Project cards only show images, demos and repository links supplied in the article. Gazette entries default to the newspaper layout.

## Styling

Tailwind CSS 4 is connected through `@tailwindcss/vite` in `vite.config.ts` and imported by `src/index.css`. There is no separate JavaScript Tailwind configuration; theme tokens are defined with `@theme`.

- Use utilities in `src/components/` for layout, spacing, sizing, alignment, and responsive behavior; `src/App.tsx` holds the outer page layout.
- Shared buttons, tags, and labels use `@apply` inside `@layer components`. Utilities can override these styles without increasing selector specificity.
- Keep paper grain, folds, torn-edge masks, ink wear, portrait filters, and the experience timeline in custom CSS.
- Global defaults, keyboard focus styles, and link behavior live in `@layer base`.
- The custom responsive variants preserve the existing breakpoints: `wide` ≥ 1450px; `tablet` ≤ 1100px; `mobile` ≤ 760px; `narrow` ≤ 600px; `phone` ≤ 420px. These smaller-screen variants are max-width queries, unlike Tailwind’s default min-width breakpoints.

See the official [Vite integration](https://tailwindcss.com/docs/installation/using-vite) and [custom styles guidance](https://tailwindcss.com/docs/adding-custom-styles).

## Tests

```sh
npm run test:pages
npm run test:server
npx playwright install chromium
npm test
```

`npm run test:pages` compiles the Pages Function and checks it in Miniflare against an isolated D1 database.

`npm test` builds the production output first, then checks both the Vite app and an isolated Node production server. When running Playwright directly, run `npm run build` first. Production tests use a temporary content file and never alter your live edition.

Checks also cover profile switching, editing and rearranging sections, JSON import/export, failed saves, and responsive admin layouts. Server tests cover JSON persistence, restart recovery, backups, authentication, validation, and write conflicts. Checks cover portrait preloading and hover behavior, article dialogs and focus restoration, section indexes, résumé downloads, contact and social links, both form examples, note filter persistence and numbering, intro drop caps, mobile navigation, and responsive overflow.
