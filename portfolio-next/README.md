# Portfolio (Next.js + SQLite)

Next.js App Router port of the PHP portfolio. Same look, same database schema, same admin features, plus an experience editor.

## Run it

```bash
npm install
cp .env.example .env.local      # then set SESSION_SECRET (openssl rand -base64 32)
npm run dev                     # http://localhost:3000
```

First run creates `data/portfolio.db`, seeds your bio/projects/experience, and creates the `admin` user.
If `ADMIN_PASSWORD` is not set, a random password is printed once in the terminal.

### Keep your existing data
Copy your old `portfolio.db` to `data/portfolio.db` before the first run. The schema is identical, and your existing admin password still works (bcryptjs reads PHP's `$2y$` hashes). Avatar files from the old `uploads/` go in `data/uploads/`; if the stored path is `uploads/x.jpg`, change it to `/uploads/x.jpg` in Admin -> Bio.

## Project layout

```
app/
  page.tsx            public page (server component)
  layout.tsx          page metadata
  globals.css         editorial portfolio and admin styles
  admin/page.tsx      login + dashboard
  admin/actions.ts    all mutations (server actions, session-checked)
  uploads/[file]/     serves avatar uploads from data/uploads
components/
  ProjectGrid.tsx     numbered project rows + full-screen overlay (client)
  admin/              ActionForm, SubmitButton, Tabs (client)
lib/
  db.ts               SQLite connection, schema, seed, queries
  session.ts          iron-session cookie
  validate.ts         URL + form helpers
public/embeds/        put demos here -> /embeds/<name>/index.html
data/                 database + uploads (gitignored)
```

## Project demos

The Gym App card embeds a web build of the actual Flutter app. Its workout data
is stored locally in the visitor's browser and does not sync to other devices.
An empty workout log is preloaded with four weeks of sample PPL sessions and
Push, Pull, and Legs starter templates; the sample entries are labeled.
The Gym demo has a heavier initial load than the static demos because Flutter
Web starts its JavaScript/CanvasKit renderer and SQLite WebAssembly database.
The sample data is written in one transaction with batched inserts and is only
created for an empty workout log.
The Coffee Tracker card opens a browser-local demo with 12 sample coffees and
60 sample brews spanning the last 90 days. Visitors can add coffees, log brews,
edit or delete entries, and filter the history; data is saved in local storage
and does not sync to other devices. The Falling Sand card opens an interactive
Canvas simulation inspired by the Java Swing project, with a preloaded scene,
particle tools, simulation controls, and local save/load.

Missing starter project cards are added automatically when the app starts, even
when using an existing database. To add or edit other projects, use Admin ->
Projects.

## Building the Gym App embed

The `Build Gym App web embed` GitHub Actions workflow builds the Flutter source
from `Nico-Carlson/gym_app` using the web compatibility patch in
`demos/gym-app-web.patch`. Download the `gym-app-web` workflow artifact and
replace `public/embeds/gym-app/` with its contents to update the embedded build.
The web bootstrap loads CanvasKit from the bundled `canvaskit/` directory.

## Adding a demo embed
1. Put the built demo in `public/embeds/my-demo/` (CheerpJ `.jar` files work too).
2. In Admin -> Projects set **Demo embed URL** to `/embeds/my-demo/index.html`.

## Deploy on Ubuntu

```bash
npm ci && npm run build
sudo tee /etc/systemd/system/portfolio.service <<'UNIT'
[Unit]
Description=Portfolio
After=network.target

[Service]
WorkingDirectory=/srv/portfolio
EnvironmentFile=/srv/portfolio/.env.local
ExecStart=/usr/bin/npm start
Restart=always
User=www-data

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl enable --now portfolio
```

Nginx: proxy `/` to `127.0.0.1:3000`. Set `COOKIE_SECURE=true` once you're on HTTPS.
For `.jar` demos, let Nginx serve `/embeds/` straight from `public/embeds/` so Range requests work.

## Security notes
- All writes go through server actions that check the session; Next also checks request origin on actions.
- Login is rate limited (6 tries / 15 min / IP, in memory) and sessions last 8 hours.
- Links are limited to http(s); embeds to http(s) or a site path; avatar uploads are sniffed by magic bytes.
- The database is in `data/`, outside `public/`, so it can't be downloaded.
- The embed iframe keeps `allow-scripts allow-same-origin` like before. Only embed your own demos.
