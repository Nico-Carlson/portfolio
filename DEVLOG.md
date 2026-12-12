# Portfolio Devlog

Running record of context, decisions, and open work for the portfolio site.
Newest entries go at the top of the [Changelog](#changelog). Keep the
[Status board](#status-board) current.

---

## 1. Project snapshot

| | |
|---|---|
| **Owner** | Nico Carlson (Kalispell, MT) |
| **What it is** | Self-hosted personal portfolio with a built-in admin GUI |
| **Stack** | Next.js (App Router, TypeScript), SQLite via better-sqlite3, iron-session, plain CSS. *(Was PHP + PDO; see 2026-12-02 port entry.)* |
| **Hosting** | Self-hosted Ubuntu Server |
| **Dev server** | `npm run dev` (PHP-era: `php -S localhost:8000 router.php`) |
| **Admin login** | user `admin`; password from `ADMIN_PASSWORD` env, or random and printed on first run |

### Goals
- Show projects as expandable modules, each optionally with a live embedded demo.
- Edit everything (bio, projects, embeds, avatar) from `admin.php` without touching code.
- Stay dependency-free and easy to host.

---

## 2. File map

| File | Role |
|---|---|
| `index.php` | Public page. Reads meta, projects, experience from SQLite and renders bio, projects grid, tech stack, experience, and the overlay markup. |
| `admin.php` | Login, CSRF-protected CRUD for projects, bio/stack editor, avatar upload, GitHub repo importer, password change. Inline JS handles tab switching. |
| `db.php` | Session setup, PDO connection, `e()` escape helper, CSRF helpers, auto-creates tables, seeds first-run data and the default admin. Exposes `get_site_meta()`. |
| `script.js` | Project overlay: reads `data-*` attributes from `.project-card`, fills the overlay, loads/clears the iframe, handles Esc/backdrop/keyboard open. |
| `style.css` | All styling for public page and admin. See [Design system](#4-design-system). |
| `router.php` | Dev-server router: executes PHP, streams static files with Range support and MIME types. |
| `portfolio.db` | SQLite database (generated). |
| `uploads/` | Avatar uploads (created by `db.php`). |
| `.gitignore` | Currently only ignores PHP-CS-Fixer files. |
| `.php-cs-fixer.dist.php` | `@auto` ruleset, non-risky. |

> The uploaded copies were named `_gitignore` and `_php-cs-fixer_dist.php`. The
> real names need the leading dots, so check they're correct in the repo.

### Database schema

- `site_meta(meta_key PK, meta_value)` holds every bio/profile/stack field as key-value rows:
  `name, headline, location, email, phone, github, linkedin, avatar_url, bio, education, certs, lang_list, tools_list, sys_list`
- `projects(id, title, subtitle, tags, github_url, embed_url, description, featured, sort_order)`
- `experience(id, role, organization, period, details, sort_order)`
- `admins(id, username UNIQUE, password_hash)`

### CSS hooks other files depend on (do not rename without updating them)

- `script.js` queries: `#project-overlay`, `#exp-close`, `#exp-title`, `#exp-tags`, `#exp-subtitle`, `#exp-description`, `#exp-github`, `#exp-iframe`, `#exp-viewport-wrap`, `.expanded-split`, `.project-card`
- State classes toggled by JS: `.overlay-backdrop.active`, `.expanded-split.no-embed-layout`
- Admin tab JS toggles `.tab-btn.active` / `.tab-panel.active`

---

## 3. How content flows

1. First request -> `db.php` creates tables and seeds meta, 3 projects, 2 experience entries, and the admin account.
2. `index.php` renders each project as `<article class="project-card" data-*>`.
3. Click/Enter/Space on a card -> `script.js` copies the data attributes into the overlay. If `embed_url` is set, the iframe loads it; otherwise the layout collapses to sidebar-only.
4. Admin edits write straight to SQLite; the public page reflects them on next load.

---

## 4. Design system

**Theme name:** Editorial index.

The public page uses warm paper, dark ink, and a muted rust accent with system
fonts: a serif display face paired with a restrained sans-serif for body copy.
The intro is open rather than boxed, projects are numbered rows instead of
uniform cards, and experience is set as a simple two-column list. Section
headings use plain language, while tags and metadata stay unboxed.

Dark mode adapts the same palette through `prefers-color-scheme`. The layout
keeps visible keyboard focus, reduced-motion support, and a single-column
project/experience flow on small screens. Project rows still open the existing
demo/source overlay.

---

## 5. Status board

### Needs attention (security / correctness)

- [x] ~~Default admin password~~ - gone in the Next port. Old `ChangeMe2026!` is still in the PHP repo history, so change it if you migrate an old DB.
- [x] ~~`.gitignore` for db/uploads~~ - done in the Next port (`/data/*`).
- [ ] **`router.php` serves every non-PHP file**, including `portfolio.db`, `.gitignore`, etc. Fine only if this router is local-dev-only. In production, make sure Nginx/Apache blocks `*.db` and dotfiles (or move the DB outside the web root). Also `$uri` isn't checked for `..` segments.
- [ ] `embed_demo.php` is referenced by the seeded projects (`?sim=rover`, `?sim=fluid`, `?sim=db_schema`) but wasn't in the upload. Confirm it exists, or those embeds will 404.
- [ ] Iframe uses `sandbox="allow-scripts allow-same-origin"`. For same-origin embeds that combination lets the embedded page remove its own sandbox. OK for your own demos; don't point it at untrusted URLs.
- [ ] `href`/`src` values from the DB (`github`, `linkedin`, `embed_url`) are HTML-escaped but not scheme-checked. Admin-only input, so low risk, but a `http(s)://` check on save is cheap.
- [ ] Session cookie lacks `cookie_secure` (add once on HTTPS) and login has no rate limiting.

### Missing features

- [x] ~~Experience admin UI~~ - added.
- [ ] `projects.featured` column is unused.
- [ ] `phone` is stored but never displayed (probably intentional).
- [ ] Admin tab choice isn't reflected in the URL, so a reload returns to the server-chosen tab.
- [ ] Project card ordering: GitHub-sync imports get `sort_order = 10`, so they land at the bottom. Fine, just worth knowing.

### Nice-to-haves
- [ ] Self-host the font.
- [ ] Open Graph / meta description tags in `index.php`.
- [ ] Print stylesheet for a one-page resume view.
- [ ] Project filter by tag.

---

## 6. Changelog

### 2026-12-12 - Editorial portfolio redesign
- Replaced the card-heavy public layout with an open, numbered project list, serif display typography, and warmer paper/ink colors.
- Simplified section copy and kept the existing keyboard-accessible project overlay and admin flow.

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

- Keep `style.css` class names stable; PHP and JS depend on them (section 2).
- All user-facing output goes through `e()`. Keep it that way.
- All admin POSTs verify `csrf_token`. New forms must include it.
- When something is decided or changed, add a Changelog line and tick or add a Status board item.
