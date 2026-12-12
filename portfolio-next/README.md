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
`npm run dev` starts only Next.js. The Coffee Tracker also needs its Docker Compose
PHP/MySQL service running; follow **Running the Coffee Tracker demo** below before
opening that card.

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
The Coffee Tracker card runs the actual PHP/MySQL project, including its 12
sample coffees and 60 sample brews. It uses a shared demo account and database,
so changes are visible to other visitors; do not enter personal information.
The Falling Sand card runs the original Java Swing application in the browser
through CheerpJ rather than a rewritten simulation.

Missing starter project cards are added automatically when the app starts, even
when using an existing database. To add or edit other projects, use Admin ->
Projects.

## Building the Gym App embed

The `Build Gym App web embed` GitHub Actions workflow builds the Flutter source
from `Nico-Carlson/gym_app` using the web compatibility patch in
`demos/gym-app-web.patch`. Download the `gym-app-web` workflow artifact and
replace `public/embeds/gym-app/` with its contents to update the embedded build.
The workflow checks the generated bootstrap syntax. The web bootstrap loads
CanvasKit from the bundled `canvaskit/` directory.

## Running the Coffee Tracker demo

The Coffee Tracker requires Docker and a persistent MariaDB volume. Create
private database passwords, then start the PHP app and database from this
directory:

```bash
cp .env.coffee.example .env.coffee
# Edit .env.coffee and replace both passwords with unique random values.
docker compose --env-file .env.coffee up -d --build
```

The original `schema.sql` initializes a fresh database. On first startup, the
original `DemoSeeder.php` populates its demo user with 12 coffees and 60 brews.
The seed runs only if that demo user is missing, so container restarts do not
overwrite visitor changes. Next.js proxies `/coffee-tracker/` to the PHP
service at `COFFEE_TRACKER_URL` (default `http://127.0.0.1:8001`); keep that
service private. If Next.js runs in a container, set `COFFEE_TRACKER_URL` to
the PHP container's network address, such as `http://coffee-app:80`, rather
than `127.0.0.1` (which would refer to the Next.js container itself). Set the
variable in `.env.local` before starting Next.js; for production, set it in
the build environment before running `npm run build`.

## Adding a demo embed
1. Put the built demo in `public/embeds/my-demo/` (CheerpJ `.jar` files work too).
2. In Admin -> Projects set **Demo embed URL** to `/embeds/my-demo/index.html`.

The Falling Sand JAR at `public/app/FallingSandGame.jar` is built from the
pinned upstream Java source by the `Build Falling Sand web embed` workflow.
Download the `falling-sand-web` workflow artifact and replace the checked-in
JAR to update it. CheerpJ's browser runtime is loaded from
`https://cjrtnc.leaningtech.com/4.2/loader.js`; visitors need network access to
that CDN. If the embed reports that CheerpJ did not load, allowlist that host
in the browser, network, or content blocker and reload. Java does not need to
be installed on the visitor's device.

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

Nginx: proxy `/` to `127.0.0.1:3000`. Set `COOKIE_SECURE=true` once you're on
HTTPS. Keep `/coffee-tracker/` on the Next.js proxy so it reaches the PHP
service. For the Gym assets and JAR, let Nginx serve `/embeds/` and `/app/`
straight from `portfolio-next/public/` so Range requests work. Start the Coffee
Compose services alongside the portfolio and retain the `coffee-db-data` volume
when deploying updates.

## Security notes
- All writes go through server actions that check the session; Next also checks request origin on actions.
- Login is rate limited (6 tries / 15 min / IP, in memory) and sessions last 8 hours.
- Links are limited to http(s); embeds to http(s) or a site path; avatar uploads are sniffed by magic bytes.
- The database is in `data/`, outside `public/`, so it can't be downloaded.
- The embed iframe keeps `allow-scripts allow-same-origin` like before. Only embed your own demos.
