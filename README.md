# Dev Gazette

Marco Sosa’s editorial developer portfolio, built with React, TypeScript, Vite, and Tailwind CSS 4.

## Development

```sh
npm install
npm run dev
```

## Production

```sh
npm run build
npm start
```

The production output is in `dist/`.

To serve the built site, the content editor API, and the dad-joke API with Node.js 22+, run `npm start` after building. Set a private `ADMIN_PASSWORD` in `.env` or your hosting environment before publishing. Set `HOST=0.0.0.0` when your hosting environment requires listening on all interfaces; the local default is `127.0.0.1:3000`.

## English and Spanish

Choose **EN** or **ES** in the header, a linked article, or the editor. English is the default. Each browser remembers its choice in `dev-gazette.language`. Switching languages keeps the active profile, article URL, and unsaved editor changes.

In `/#admin`, open **Spanish translations** and select the masthead or a section. Edit the Spanish fields and click **Save & publish**. Custom translations are stored in the profile or section's `es` map in the server JSON and included in exports. Identical source text within one section shares a translation. If you change the original wording, review its translation again. Untranslated text appears in the original language.

`react-i18next` uses `src/locales/ui.es.json` for the interface and `src/locales/content.es.json` for the initial portfolio copy. Spanish uses a local programming joke. External demo data, code samples, and URLs are preserved as supplied.

## Dad Joke of today

The framed joke feature lives in `src/components/DadJoke.tsx`; its TanStack Query hook is in `src/hooks/useDadJoke.ts`. The sidebar stacks on large screens, uses two columns between 601px and 1100px, and stacks again on small screens. The fallback copy lives in `src/data/dadJoke.ts`.

API Ninjas requires an `X-Api-Key` header. Copy `.env.example` to `.env`, set `API_NINJAS_KEY` to your key, and restart the server. Keep this server-only name: do not use a `VITE_` prefix, which would expose the key to browsers.

The browser requests `/api/dad-joke`; `server/dad-joke.mjs` calls the fixed API Ninjas endpoint and returns only the joke. It caches one successful joke per UTC day per server process, coalesces concurrent requests, and briefly caches failures. A restart or separate server instance can select a different joke. TanStack Query caches the result in the browser, avoids focus refetching, and checks for a new edition hourly while the page is active.

Missing keys, empty data, invalid responses, network errors, and timeouts display the supplied seagull/bagel joke. The fallback is also visible during loading. No API key is required to run the portfolio locally.

Both `npm run dev` and `npm run preview` include the API middleware. Production uses `npm start`; uploading only `dist/` to static hosting will show the fallback unless that host also provides the `/api/dad-joke` route. Configure the same server-side environment variable when deploying the Node server.

Run `npm run test:server` to verify authentication forwarding, daily caching, request coalescing, and provider failure handling. API reference: [API Ninjas Dad Jokes](https://api-ninjas.com/api/dadjokes).

## Content editor (no database)

Set `ADMIN_PASSWORD` in your private `.env` file and restart the app. Open `/#admin` or use **Edit edition** in the footer, then sign in. The default edition uses one Senior Web Application Developer profile. It presents React and TypeScript as the main specialty, includes backend and data experience, and lists applied AI under ongoing training.

1. Edit the current profile directly and click **Save & publish**. Profile selection appears only when you duplicate a profile or import a document with several profiles. In that case, select **Use this profile** before publishing to switch editions.
2. Use **Profile & masthead** to edit the name, contact details, edition label, technologies, specialty, and byline.
3. Select a section to edit its introduction, developer note, articles, contact dialog, or freeform text. Articles support paragraphs, tags, images, links, and card/newspaper layouts. Introduction text keeps bold segments and drop caps.
4. Add, hide/show, move, or remove sections. Navigation and section numbers follow the visible order. Duplicate a profile to create another perspective; inactive profiles can be deleted.
5. **Export JSON** downloads all profiles and their active selection. **Import JSON** validates a file and loads it into a draft for review. Only **Save & publish** changes the server. **Discard changes** restores the last saved version.

### Recent courses

The **Courses** tab edits a shared list that appears just below the navigation on every profile. Enter the official course title, issuer, month, and direct credential URL. The logo path, issuer link, and credential ID are optional. The homepage shows the newest courses first and hides the section when the list is empty. Local logos live in `public/content/`.

The list is saved in the top-level `courses` array. Older JSON files without this field still load. To add the initial courses to an existing deployment, copy just the `courses` array from `public/content/default.json` into the exported server JSON, then import and publish the updated file.

### Where the data lives

- `public/content/default.json`: versioned starting content, used until the first save.
- `data/content.json`: current saved content (gitignored), created on the first save. Saves use a temporary file and atomic replacement.
- `data/content.json.bak`: previous saved content for recovery. Stop the server before restoring a backup over `content.json`, then restart it.
- `CONTENT_FILE`: optional absolute path to move the live JSON file onto a persistent disk. The backup is stored beside it.
- `public/content/`: stable local image paths, such as `/content/insanity.png`. Place additional images here and reference their URLs in the editor. JSON exports contain image references, not image files.

Use **one Node server process with a writable persistent disk**. Upload `dist/`, `server/`, `shared/`, and `public/content/` along with the package metadata, or deploy the checkout and run `npm run build` followed by `npm start`. Keep the runtime data directory across redeployments. A read-only or ephemeral filesystem cannot retain these edits; this file-based store is not designed for multiple server instances. Changes appear on the next page load, or when an open portfolio tab regains focus.

### Editor access

Set a unique `ADMIN_PASSWORD` on each server, including local development. Leave it unset to disable the editor. Never use a `VITE_` prefix. Use HTTPS outside localhost and preserve the public Host header when proxying to Node. Restarting the server clears sessions and picks up password changes.

Sign-in creates a random eight-hour session. The server stores it in memory and the browser uses an HttpOnly, SameSite=Strict cookie. Five failed attempts from the same address trigger a temporary limit. **Sign out** revokes the session. If a session expires on save, sign in again in the same tab to keep your draft.

The public API returns only visible sections from the active profile. Reading the full saved document and publishing require a session. Keep backups and runtime JSON outside the public directory. The bundled starter file in `public/content/default.json` is always public. Static hosting can display that edition but cannot run the password-protected editor.

### Experience and résumé

Each profile has an editable **Professional Experience** section. The page shows the first three positions and a control to expand the rest. The PDF uses the active language and includes the résumé headline, summary, technical skills, positions, education, shared courses, ongoing training and clickable contact links. The default headline is Senior Web Application Developer. Edit the name, title, phone and portfolio URL in **Professional Experience** independently of the masthead. Email comes from the active profile. Blank names and headlines fall back to the author and profile names. A blank résumé phone omits it. It runs in the browser on demand. Edit work history separately for each profile. The timeline and PDF use the same position data.

The work history combines Marco’s résumé and OCC profile. The contact dialog uses the email and phone configured under **Profile & masthead**. Social links are shared in `src/data/contact.ts`.

### Migrated work

The portfolio features Flash-Wash, the Module Federation case study and the Todo refactor. The apps keep their original deployments. The Flash-Wash image is a screenshot of the local booking demo. The original portfolio source supplied the article text and code examples. The Todo example uses the task's initial completion state on the first toggle.

Use **Article slug** to create a shareable `/#article/<slug>` link. Slugs are unique within a profile and only work when the story is visible in the active edition. The Node app handles the old project and case study indexes, the Module Federation detail page, `/resume` and all three old technical note anchors. Keep the existing slugs to preserve those links.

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

## Browser checks

```sh
npx playwright install chromium
npm test
```

`npm test` builds the production output first, then checks both the Vite app and an isolated Node production server. When running Playwright directly, run `npm run build` first. Production tests use a temporary content file and never alter your live edition.

Checks also cover profile switching, editing and rearranging sections, JSON import/export, failed saves, and responsive admin layouts. Server tests cover JSON persistence, restart recovery, backups, authentication, validation, and write conflicts. Checks cover portrait preloading and hover behavior, article dialogs and focus restoration, section indexes, résumé downloads, contact and social links, both form examples, note filter persistence and numbering, intro drop caps, mobile navigation, and responsive overflow.
