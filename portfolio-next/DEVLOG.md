# Portfolio Devlog

Running record of context, decisions, and open work for the portfolio site.
Newest entries go at the top of the [Changelog](#changelog). Keep the
[Status board](#status-board) current.

---

## 1. Project snapshot

|                 |                                                                                                                                     |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| **Owner**       | Nico Carlson (Kalispell, MT)                                                                                                        |
| **What it is**  | Self-hosted personal portfolio with a built-in admin GUI                                                                            |
| **Stack**       | Next.js (App Router, TypeScript), SQLite via better-sqlite3, iron-session, plain CSS. _(Was PHP + PDO; see 2026-12-02 port entry.)_ |
| **Hosting**     | Self-hosted Ubuntu Server                                                                                                           |
| **Dev server**  | `npm run dev` (PHP-era: `php -S localhost:8000 router.php`)                                                                         |
| **Admin login** | user `admin`; password from `ADMIN_PASSWORD` env, or random and printed on first run                                                |

### Goals

- Show projects as expandable modules, each optionally with a live embedded demo.
- Edit everything (bio, projects, embeds, avatar) from `admin.php` without touching code.
- Stay dependency-free and easy to host.

---

## 2. File map

```
portfolio-next/
  app/
    layout.tsx            fonts + page metadata, wraps every page
    page.tsx              the public page (server component, reads SQLite)
    globals.css           all styling (see section 4)
    admin/page.tsx        login screen + dashboard (4 tabs)
    admin/actions.ts      every write: login, projects, experience, bio, GitHub import, password
    uploads/[file]/route.ts   serves avatar images from data/uploads
  components/
    ProjectGrid.tsx       project rows + full-screen overlay (client component)
    admin/ActionForm.tsx  form wrapper: banner messages, confirm-on-delete, reset
    admin/Tabs.tsx        admin tab switcher
  lib/
    db.ts                 SQLite connection, schema, first-run seed, read queries
    session.ts            signed login cookie (iron-session)
    validate.ts           URL checks + form helpers
    types.ts              Project / Experience / Meta types
  public/embeds/          demos live here -> served at /embeds/<name>/...
  data/                   portfolio.db + uploads/ (gitignored, never web-served)
  .env.local              SESSION_SECRET etc. (gitignored)
  next.config.mjs         security headers, better-sqlite3 marked as external
```

### Database schema (unchanged from the PHP version)

- `site_meta(meta_key PK, meta_value)`: every bio/profile/stack field as key-value rows:
  `name, headline, location, email, phone, github, linkedin, avatar_url, bio, education, certs, lang_list, tools_list, sys_list`
- `projects(id, title, subtitle, tags, github_url, embed_url, description, featured, sort_order)`
- `experience(id, role, organization, period, details, sort_order)`
- `admins(id, username UNIQUE, password_hash)`

### Things that depend on each other

- `ProjectGrid.tsx` and `globals.css` share class names (`.project-card`, `.overlay-backdrop.active`, `.expanded-split.no-embed-layout`, ...). Rename in both or neither.
- Admin forms post to functions in `admin/actions.ts`; field `name=` attributes must match what those functions read via `str(form, "...")`.
- Adding a DB column means touching: `lib/db.ts` (schema), `lib/types.ts`, `actions.ts` (save), `admin/page.tsx` (form), and whatever displays it.

---

## 3. How content flows

**Visitor loads `/`:**

1. Next runs `app/page.tsx` on the server.
2. It calls `getMeta()`, `getProjects()`, `getExperience()` from `lib/db.ts` (plain SQLite reads).
3. It returns HTML. Only `ProjectGrid` ships JavaScript to the browser (it needs click/Esc handling).
4. Clicking a project row sets React state, which renders the overlay. If the project has an `embed_url`, an `<iframe>` loads it; otherwise the sidebar fills the overlay.

**You save something in admin:**

1. The form submits to a server action in `actions.ts` (no separate API route needed).
2. The action checks your login cookie, validates input, writes to SQLite.
3. It calls `revalidatePath`, the page data refreshes, and the banner shows "Project updated."
4. The public page shows the change on the next load. No rebuild or restart.

**First run:** `lib/db.ts` creates the tables, seeds your content, and creates the `admin` user (random password printed in the terminal unless `ADMIN_PASSWORD` is set).

---

## 4. Design system

**Theme name:** Marked-up printout (replaced "Field Survey", which replaced "Vibrant Warm Tech Navy").

### Why it changed again

Field Survey was tasteful but generic: sage green on paper, a decorative contour hero, an equal grid of rounded cards, pill tags, a small label above every heading, a dotted timeline. Those are the common defaults of generated sites, and a palette swap wouldn't have fixed that. The fix was structural plus one idiosyncratic device.

### Concept

A printed resume someone has gone over with a highlighter. Stark ink on paper, very heavy tightly-tracked type, one yellow highlighter used only where a person would mark a page.

### Where the highlighter appears (and nowhere else)

- the headline under the name (inline, wraps line by line)
- hovered/focused project rows (the whole row, like marking a line)
- button, tab and link hover; success alerts; text selection
- the "GitHub" button inside the project overlay

### Structure

- **Projects:** ledger rows (title + subtitle | tags | badge), not cards.
- **Tech stack:** definition list (label left, values right).
- **Experience:** dates in a left margin column, no rail or dots.
- **Hero:** no box; huge name; avatar tilted -2.5deg like a taped photo.
- Section kickers are hidden (they repeated the heading). Brand dot and status dot hidden.

### Tokens

| Token                              | Light                 | Dark                  |
| ---------------------------------- | --------------------- | --------------------- |
| `--paper`                          | `#f7f8fa`             | `#121316`             |
| `--surface`                        | `#ffffff`             | `#1a1b20`             |
| `--ink` / `--ink-muted`            | `#14161a` / `#565b66` | `#ededee` / `#a2a5ad` |
| `--mark` (highlighter)             | `#ffe94d`             | same                  |
| `--mark-ink` (text on highlighter) | `#14161a`             | same                  |
| `--danger`                         | `#b3261e`             | `#ff8d82`             |

### Type

Still Schibsted Grotesk via `next/font`, now used at weights 800-900 with tight tracking. h1 is `clamp(3rem, 9.5vw, 6.75rem)`. Swap the family in `app/layout.tsx` if you want a different voice; the CSS only reads `--font-sans`.

### Rules of thumb

- One accent. Don't add a second color.
- Rules are ink (2-4px for sections, 1px for rows); no shadows except the hover highlight overhang.
- Square-ish corners (2-3px). No gradients.
- Tags are a plain comma list because that is what the data is.

### Checked

Previewed with a static copy of the markup at 1280px and 390px, light and dark (this sandbox lacked the web font, so check the real font on your machine).

---

## 5. Status board

### Needs attention

- [ ] Replace the placeholder `SESSION_SECRET` in `.env.local` with a real one (`openssl rand -base64 32`). Never commit `.env.local`.
- [ ] Change the admin password in Admin -> Import & security (especially if you migrated the old DB; `ChangeMe2026!` is in the old PHP repo history).
- [ ] Set `COOKIE_SECURE=true` once the site is behind HTTPS.
- [ ] Keep Next current: run `npm audit` now and then. (An earlier audit flagged PostCSS inside Next 15; upgrading to Next 16 fixed it.)
- [ ] Back up `data/` (the database and avatars). A nightly cron that copies it is enough.
- [ ] The embed iframe uses `sandbox="allow-scripts allow-same-origin allow-forms"`. For same-origin demos that combination lets an embedded page lift its own sandbox. Fine for your own demos; never embed untrusted URLs.
- [x] ~~Old router.php exposing files~~ - gone; DB lives in `data/`, outside `public/`.
- [x] ~~URL validation~~ - links must be http(s); embeds may also be `/site/paths`.
- [x] ~~Login rate limiting~~ - 6 tries / 15 min / IP (in memory, resets on restart).

### Content to-do (see section 8)

- [ ] The three seeded projects have **no embeds yet**. Replace them with real projects.
- [ ] Add screenshot/video support (planned feature, section 8.3).
- [ ] Consider splitting "Simulation Engines & Nature of Code" into one entry per demo so each can embed.

### Missing features

- [x] ~~Experience admin UI~~ - added.
- [x] ~~Admin tab remembered in URL~~ - the tab is written to `?tab=`.
- [ ] `projects.featured` column is unused.
- [ ] `phone` is stored but never displayed (probably intentional).
- [ ] GitHub-sync imports get `sort_order = 10`, so they land at the bottom.

### Nice-to-haves

- [x] ~~Self-host the font~~ - `next/font` does it at build time.
- [ ] Open Graph image + description so links preview nicely when shared.
- [ ] Print stylesheet for a one-page resume view.
- [ ] Project filter by tag.
- [ ] Revisit the visual design (the current look was deliberately bold; see section 4).

---

## 6. Changelog

### 2026-12-02 - Docs: project roadmap + Next.js primer

- Rewrote file map and content-flow sections for the Next version (they still described PHP).
- Added section 8 (getting real projects in: what can embed, how to embed, screenshot fallback, planned image feature) and section 9 (Next.js primer).
- Refreshed the status board.

### 2026-12-02 - Restyle: "Marked-up printout"

- Rewrote `app/globals.css`. Same class names, no markup changes.
- Projects became ledger rows, stack a definition list, experience a dated ledger; hero lost its box and contour lines.
- Single yellow highlighter accent; green/blue palette removed.
- Fixed project-row hover overhang so it stays aligned with other rules.

### 2026-12-02 - Ported to Next.js

- Rebuilt as Next.js 15 App Router + TypeScript. Kept the SQLite schema identical so the old `portfolio.db` drops into `data/`.
- PHP -> Next mapping: `index.php` -> `app/page.tsx`; `admin.php` -> `app/admin/page.tsx` + server actions in `actions.ts`; `db.php` -> `lib/db.ts`; `script.js` overlay -> `components/ProjectGrid.tsx`; `router.php` removed.
- **Added:** experience editor in admin (was missing), current-password check on password change, login rate limit, URL validation (http/https only; embeds may be site paths), magic-byte avatar check, `next/font` self-hosted font, focus return + `aria` roles on tabs/overlay.
- **Fixed from the status board:** default password no longer hardcoded; DB lives in `data/` (gitignored, not web-served); router no longer exposes files.
- **Changed:** seeded projects have blank embeds (`embed_demo.php` is gone). Drop demos in `public/embeds/` and set the path in admin.
- Not yet built or type-checked: written without network access to `npm install`. First step is `npm install && npm run typecheck && npm run build`.

### 2026-12-02 - Devlog + CSS revamp

- Created this devlog from a read-through of every uploaded file.
- Rewrote `style.css` as the "Field Survey" theme (see section 4). No PHP/JS changes required.
- Added dark mode, mobile nav handling, reduced-motion support, and a keyboard focus ring.
- Admin restyled to match: underline-style tabs, outlined buttons, inline-validated field focus state, hover-highlighted table rows.
- Logged the security and feature gaps found during review (section 5).

### Earlier (reconstructed from code)

- Initial build: PHP + SQLite portfolio with bento-style cards, full-screen project overlay with iframe embeds, admin GUI with CSRF, bcrypt login, avatar upload, GitHub repo importer.
- Tooling: PHP-CS-Fixer config added; custom `router.php` for Range-request support (CheerpJ jar streaming).

---

## 7. Working notes / conventions

- Keep class names in `globals.css` and `ProjectGrid.tsx` in sync.
- Every mutation goes through a server action that calls `requireAdmin()` first. New actions must do the same.
- Validate anything that becomes a link or file path (`lib/validate.ts`).
- Page text is rendered by React, which escapes it. Don't use `dangerouslySetInnerHTML`.
- When something is decided or changed, add a Changelog line and tick or add a Status board item.

---

## 8. Roadmap: getting real projects in

Not started. This is the plan, so nothing here has to be done in one sitting.

### 8.1 Which projects can be embedded?

**Rule of thumb:** if it can run as plain files in a browser (HTML, JavaScript, WebAssembly), it can be embedded. If it needs a server, hardware, a native window, or private data, show media instead.

| Project                              | Embed?                          | How                                                                                                                                                             |
| ------------------------------------ | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fluid simulation (JavaScript)        | Yes, easiest                    | Static HTML + JS. Copy the folder.                                                                                                                              |
| Nature of Code sketches (p5.js)      | Yes                             | Export each sketch as `index.html` + `sketch.js` + a local `p5.min.js`. One sketch per project works best.                                                      |
| Cellular automata sandbox (Java)     | Maybe                           | Runs in the browser through CheerpJ (you already planned for `.jar` streaming). Medium effort; check CheerpJ's license terms for your use. Fallback: GIF/video. |
| Dart / Flutter apps                  | Yes                             | `flutter build web`, copy `build/web` into `public/embeds/<name>/`. Needs `--base-href /embeds/<name>/`.                                                        |
| C++ or Python demos                  | Possible, high effort           | C++ via Emscripten (WebAssembly), Python via Pyodide. Usually not worth it for a portfolio; screenshots or a short recording are fine.                          |
| ROS forest rover                     | No                              | Hardware + ROS + Gazebo. Use a screen recording of Gazebo/RViz2, photos of the rover, and an architecture diagram.                                              |
| Web Art Subscription app (PHP/MySQL) | No (don't embed the live admin) | Screenshots of the dashboard + a DB schema diagram. Link the public site if it is live.                                                                         |
| FileMaker / MDM work at Glacier      | No                              | Private company systems. Use sanitized screenshots only if your employer is fine with it; otherwise describe it in text.                                        |

### 8.2 How to embed a project (step by step)

1. **Make the demo self-contained.** It should work from a folder with relative paths only (`./sketch.js`, not `/sketch.js` or `C:\...`). Test it with `python3 -m http.server` inside that folder and open `http://localhost:8000`.
2. **Make it fit the frame.** The overlay viewport is large but its size varies. Use the window size, not a fixed size (p5: `createCanvas(windowWidth, windowHeight)`, plus a `windowResized()` handler that calls `resizeCanvas`).
3. **Copy it in:** `portfolio-next/public/embeds/<slug>/` (e.g. `public/embeds/fluid-sim/index.html`).
4. **Test the URL directly:** `http://localhost:3000/embeds/fluid-sim/index.html`.
5. **Add the project in Admin -> Projects:** set _Demo embed URL_ to `/embeds/fluid-sim/index.html`, add GitHub URL, subtitle, tags, details, and a sort order.
6. **Open it on the site** and check: sizing, mouse/keyboard input (click the demo once to focus it), and mobile touch.
7. **Deploy:** commit, `git pull` on the server, `npm run build`, restart the service. (Files added to `public/` after a build may not be served until you rebuild or restart; check this on your server, or serve `/embeds/` straight from Nginx so no rebuild is needed.)

**Hosting the demo elsewhere is also fine.** Turn on GitHub Pages for the demo's own repo and paste the `https://...github.io/...` URL as the embed URL. That keeps big files out of the portfolio repo.

**Gotchas**

- Many third-party sites refuse to be framed (they send `X-Frame-Options` / `frame-ancestors`). GitHub Pages works; most big sites don't. YouTube needs the `youtube.com/embed/<id>` form.
- Browsers block audio autoplay until the user interacts.
- CheerpJ `.jar` demos need HTTP Range requests. Serve them via Nginx if Next doesn't handle them well.
- Keep large binaries (videos, big jars) out of git, or use Git LFS.
- Don't put API keys, personal data, or client data in anything you embed.

### 8.3 When it can't be embedded: screenshots and video

**Works today, no code changes:** the embed URL can point to any page, so make a tiny wrapper page for the media.

`public/embeds/rover/index.html`:

```html
<!doctype html>
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  body {
    margin: 0;
    background: #0c0d10;
    display: grid;
    place-items: center;
    min-height: 100vh;
  }
  img,
  video {
    max-width: 100%;
    max-height: 100vh;
  }
</style>
<video src="gazebo-run.mp4" controls loop muted playsinline></video>
<!-- or: <img src="dashboard.webp" alt="Admin dashboard showing subscribers"> -->
```

Put the media file next to it and set the project's embed URL to `/embeds/rover/index.html`. A YouTube/Vimeo embed URL also works as the embed URL.

**Proper feature (planned, about an hour):** a real image gallery. Outline:

1. Add a column: `ALTER TABLE projects ADD COLUMN images TEXT DEFAULT ''` (run once in `lib/db.ts`, guarded by a `PRAGMA table_info(projects)` check). Store paths, one per line.
2. Update `Project` in `lib/types.ts`.
3. In `saveProject` accept multiple files (`images`), reuse the magic-byte check from `saveBio`, save into `data/uploads`, store `/uploads/<name>`.
4. Add a multi-file input to the project form in `admin/page.tsx`, plus a way to remove an image.
5. In `ProjectGrid.tsx`, when a project has no embed, show the gallery in the overlay viewport (and optionally a thumbnail on the row).
6. Style the gallery in `globals.css`.

**Screenshot tips**

- Capture at 2x, about 1600px wide; crop to the interesting part.
- Convert to WebP (`cwebp -q 85 in.png -o out.webp`) so pages stay fast.
- Prefer MP4 over GIF (far smaller). Keep clips under about 20 seconds.
- Write real alt text.
- Check each image for secrets: emails, tokens, customer names, internal hostnames.

### 8.4 Per-project checklist

- [ ] Decide: embed, video, or screenshots (table in 8.1)
- [ ] Collect assets (demo folder or media files)
- [ ] Write subtitle (one line), tags (comma list), details (3 bullets: what, how, result)
- [ ] GitHub URL set (or blank)
- [ ] Sort order set
- [ ] Tested in overlay on desktop and phone
- [ ] No secrets in the embed or screenshots

### 8.5 Suggested order

1. Fluid simulation (quickest win; proves the whole pipeline)
2. Nature of Code sketches (split into separate entries if you like)
3. Rover: recording + photos via the wrapper-page trick
4. Web Art app: screenshots (build the image feature here if you want a gallery)
5. Java cellular automata via CheerpJ (last; most fiddly)

---

## 9. Next.js primer

For when the framework feels like magic.

### What Next is

A React framework that also acts as your web server. You write React components; Next handles routing, rendering on the server, bundling, and serving. It replaces what PHP + Apache/`php -S` did, plus the front-end build.

### Folders are URLs

| URL                      | File                                                                 |
| ------------------------ | -------------------------------------------------------------------- |
| `/`                      | `app/page.tsx`                                                       |
| `/admin`                 | `app/admin/page.tsx`                                                 |
| `/uploads/avatar_x.jpg`  | `app/uploads/[file]/route.ts` (`[file]` is a variable)               |
| `/embeds/foo/index.html` | `public/embeds/foo/index.html` (files in `public/` are served as-is) |

`layout.tsx` wraps every page; `globals.css` is imported once there.

### Server code vs browser code

- **Server components** (the default) run only on the server. They can read the database directly and never ship their code to the browser. `page.tsx` is one.
- **Client components** start with `"use client"`. They run in the browser and can use state and event handlers. `ProjectGrid`, `Tabs`, and `ActionForm` are these.
- **Server actions** start with `"use server"` (`admin/actions.ts`). A form can call one directly, and Next sends the request for you. Each one re-checks your login, because anyone can try to call them.
- `import "server-only"` at the top of `lib/db.ts` makes the build fail if client code ever imports it, so database code can't leak into the browser.

### Dev, build, start

| Command             | What it does                                                                       |
| ------------------- | ---------------------------------------------------------------------------------- |
| `npm run dev`       | Dev server with hot reload. Edit a file, the browser updates. Slower, more checks. |
| `npm run typecheck` | TypeScript check without building. Run before committing.                          |
| `npm run build`     | Compile an optimized production build into `.next/`.                               |
| `npm start`         | Serve the production build. Code changes need a new `npm run build` + restart.     |

Content changes (admin edits) never need a rebuild; code, CSS, and `.env.local` changes do.

### Config files

- `.env.local`: secrets and switches (`SESSION_SECRET`, `ADMIN_PASSWORD`, `COOKIE_SECURE`). Read at startup; restart after editing. Gitignored.
- `next.config.mjs`: security headers and `serverExternalPackages` (tells Next to leave `better-sqlite3` alone, since it is a native module).
- `tsconfig.json`: Next edits this itself on first run (`jsx: react-jsx`, extra include paths). Commit those changes.
- `AGENTS.md`: generated by Next for AI coding tools. Keep or delete.
- `.next/`: build output. Safe to delete; never commit.

### What you gained over the PHP version

- **Typed code.** A renamed column or misspelled field fails at `typecheck`/build time instead of showing a blank card.
- **Less glue.** No `data-*` attributes and DOM lookups for the overlay; it is a few lines of React state. No `form_type` switch; each form has its own function.
- **Escaping by default.** React escapes text, so the `e()` helper is gone.
- **Built-in request protection.** Server actions check the request origin, and the login cookie is encrypted/signed.
- **Self-hosted font and optimized assets** at build time.
- **Features added in the port:** experience editor, current-password check, login rate limiting, URL validation, image-signature check on uploads, keyboard focus handling in the overlay.
- **Better data safety.** The database lives in `data/`, outside the web root, so it can't be downloaded.
- **Portfolio value.** The site itself now demonstrates React and TypeScript.

### What it costs

- A Node process to keep running (systemd/pm2) behind Nginx, instead of PHP files dropped on a server.
- A build step on every code deploy.
- More dependencies to update (`npm audit`).
- Native modules can break on new Node versions (this happened: `better-sqlite3` 11 failed on Node 26; `better-sqlite3@latest` fixed it). Node's built-in `node:sqlite` is the fallback if it happens again.

### Where do I change X?

| I want to...                          | Edit                                                  |
| ------------------------------------- | ----------------------------------------------------- |
| Change text/layout of the public page | `app/page.tsx`                                        |
| Change the look                       | `app/globals.css`                                     |
| Change the overlay behaviour          | `components/ProjectGrid.tsx`                          |
| Add/change an admin field or form     | `app/admin/page.tsx` + `app/admin/actions.ts`         |
| Add a database column                 | `lib/db.ts`, `lib/types.ts`, then the two admin files |
| Add a demo                            | `public/embeds/<name>/` + the admin form              |
| Change the site title / SEO text      | `app/layout.tsx`                                      |
| Change who can log in                 | `lib/session.ts`, `app/admin/actions.ts`              |

### Deploy cheat sheet

```
git pull
npm ci
npm run build
sudo systemctl restart portfolio
```

(See `README.md` for the systemd unit and Nginx notes.)
