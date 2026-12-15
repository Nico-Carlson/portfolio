# Nico Carlson Portfolio

This repository contains two versions of the portfolio:

- **Next.js app (current):** `portfolio-next/` — the active portfolio, admin dashboard, and project demos. See its [README](portfolio-next/README.md) for setup, deployment, and demo instructions.
- **PHP app (legacy):** the repository root — a PHP and SQLite version of the portfolio.

## Run the Next.js app

```bash
cd portfolio-next
npm ci
cp .env.example .env.local
# Set SESSION_SECRET in .env.local to a random value of at least 32 characters.
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). On first run, the app initializes its SQLite database and creates the admin account. If `ADMIN_PASSWORD` is not set, a generated password is printed in the server terminal.

## Run the legacy PHP app

From the repository root, start PHP's built-in server:

```bash
php -S 127.0.0.1:8000 router.php
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). The app uses the root `portfolio.db` SQLite database.
