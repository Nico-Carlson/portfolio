import "server-only";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import type { Experience, Meta, Project } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const DB_PATH = path.join(DATA_DIR, "portfolio.db");

declare global {
  // eslint-disable-next-line no-var
  var __portfolioDb: Database.Database | undefined;
}

function open(): Database.Database {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  // Same schema as the PHP version, so an existing portfolio.db drops in.
  db.exec(`
    CREATE TABLE IF NOT EXISTS site_meta (
      meta_key TEXT PRIMARY KEY,
      meta_value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      tags TEXT NOT NULL,
      github_url TEXT DEFAULT '',
      embed_url TEXT DEFAULT '',
      description TEXT NOT NULL,
      featured INTEGER DEFAULT 1,
      sort_order INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS experience (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role TEXT NOT NULL,
      organization TEXT NOT NULL,
      period TEXT NOT NULL,
      details TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL
    );
  `);

  seed(db);
  return db;
}

function ensureStarterProjects(db: Database.Database) {
  const projects = [
    {
      title: "Cait Makes — Snail Mail Club",
      subtitle: "Flask art portfolio and monthly snail mail subscription signup",
      tags: "Python, Flask, SQLite, HTML, CSS",
      github_url: "https://github.com/Nico-Carlson/snail-mail",
      embed_url: "",
      description:
        "A Flask-powered art portfolio and monthly snail mail club. Visitors can browse artwork and sign up with their contact details and mailing address. The private dashboard manages subscribers, monthly reminders, Venmo payment status, and fulfillment; it does not process payments.",
      sort_order: 3,
    },
    {
      title: "Coffee Tracker",
      subtitle: "Log coffee beans, brew parameters, and pour-over history",
      tags: "PHP, MySQL, PDO, HTML, CSS",
      github_url: "https://github.com/Nico-Carlson/coffee-tracker",
      embed_url: "/coffee-tracker/demo.php",
      description:
        "The original PHP and MySQL Coffee Tracker, running with its demo account and 12 coffees plus 60 sample brews. Add beans, log and edit brews, and review history and metrics. Demo changes are shared with other visitors, so do not enter personal information.",
      sort_order: 4,
    },
    {
      title: "Gym App",
      subtitle: "Flutter app for tracking workouts",
      tags: "Flutter, Dart",
      github_url: "https://github.com/Nico-Carlson/gym_app",
      embed_url: "/embeds/gym-app/index.html",
      description:
        "An interactive Flutter workout tracker. Workout data is stored in this browser using SQLite backed by IndexedDB, so it stays local to this browser rather than syncing between devices.",
      sort_order: 5,
    },
    {
      title: "Falling Sand Game",
      subtitle: "Java Swing sandbox with particle physics and cellular automata",
      tags: "Java, Swing, Cellular Automata, Physics Simulation",
      github_url: "https://github.com/Nico-Carlson/FallingSandGame",
      embed_url: "/embeds/falling-sand/index.html",
      description:
        "The original Java Swing game running in the browser through CheerpJ. Its original particle physics, element behaviors, controls, Boid, and Conway modes are preserved.",
      sort_order: 6,
    },
  ];
  const legacyEmbedUrls = new Set([
    "/embeds/coffee-tracker/index.html",
    "/embeds/falling-sand/index.html",
  ]);
  const findProject = db.prepare("SELECT id, embed_url FROM projects WHERE github_url = ?");
  const addProject = db.prepare(
    `INSERT INTO projects (title, subtitle, tags, github_url, embed_url, description, sort_order)
     VALUES (@title, @subtitle, @tags, @github_url, @embed_url, @description, @sort_order)`,
  );
  const addMissingProjects = db.transaction(() => {
    for (const project of projects) {
      const existing = findProject.get(project.github_url) as
        | { id: number; embed_url: string }
        | undefined;
      if (!existing) {
        addProject.run(project);
      } else if (!existing.embed_url || legacyEmbedUrls.has(existing.embed_url)) {
        db.prepare("UPDATE projects SET embed_url = ?, subtitle = ?, description = ? WHERE id = ?").run(
          project.embed_url,
          project.subtitle,
          project.description,
          existing.id,
        );
      }
    }
  });
  db.prepare(
    `UPDATE projects
     SET title = ?, subtitle = ?, tags = ?, github_url = ?, embed_url = ?, description = ?
     WHERE title = ?`,
  ).run(
    "Cait Makes — Snail Mail Club",
    "Flask art portfolio and monthly snail mail subscription signup",
    "Python, Flask, SQLite, HTML, CSS",
    "https://github.com/Nico-Carlson/snail-mail",
    "",
    "A Flask-powered art portfolio and monthly snail mail club. Visitors can browse artwork and sign up with their contact details and mailing address. The private dashboard manages subscribers, monthly reminders, Venmo payment status, and fulfillment; it does not process payments.",
    "Custom Web Art Subscription App",
  );
  addMissingProjects();
}

function seed(db: Database.Database) {
  const metaCount = (db.prepare("SELECT COUNT(*) AS c FROM site_meta").get() as { c: number }).c;
  if (metaCount === 0) {
    const meta: Meta = {
      name: "Nico Carlson",
      headline: "Software Developer & IT Systems Administrator",
      location: "Kalispell, MT",
      email: "carlson.nico@gmail.com",
      phone: "(406) 617-2229",
      github: "https://github.com/Nico-Carlson",
      linkedin: "https://www.linkedin.com/in/nicholas-carlson-649ab039a/",
      avatar_url: "",
      bio: "IT Specialist and Software Developer experienced in relational database administration, enterprise Apple device deployment (MDM), and custom scripting. Background in building internal tooling, automating operational workflows, and managing multi-site infrastructure while pursuing a degree in Software Development.",
      education:
        "Flathead Valley Community College — A.A.S. in Software Development (2025 – Present | Expected Graduation: Summer 2027)",
      certs: "Claris FileMaker Pro Associate Certification | Claris FileMaker Pro Technician Certification",
      lang_list: "Python, Java, C++, Dart, SQL, PHP, Bash/Fish, JavaScript/p5.js",
      tools_list: "FileMaker Pro, MySQL/phpMyAdmin, Git, GitHub, Neovim, REST APIs",
      sys_list: "Linux (Arch, Ubuntu Server), macOS, Windows, Mosyle MDM, Apple Business Manager/Essentials, ROS",
    };
    const m = db.prepare("INSERT INTO site_meta (meta_key, meta_value) VALUES (?, ?)");
    for (const [k, v] of Object.entries(meta)) m.run(k, v);

    // embed_url is blank: the old embed_demo.php endpoints don't exist in Next.
    // Drop demos into public/embeds/<name>/index.html and set "/embeds/<name>/index.html" in the admin.
    const p = db.prepare(
      `INSERT INTO projects (title, subtitle, tags, github_url, embed_url, description, sort_order)
       VALUES (@title, @subtitle, @tags, @github_url, @embed_url, @description, @sort_order)`,
    );
    p.run({
      title: "Autonomous Forest Monitoring Rover",
      subtitle: "ROS 2 navigation, LiDAR perception, and Gazebo/RViz2 simulation stack",
      tags: "Python, C++, ESP32, Raspberry Pi 5, ROS, LiDAR",
      github_url: "https://github.com/Nico-Carlson/ros_rover",
      embed_url: "",
      description:
        "• Implemented ROS with Raspberry Pi 5, LiDAR, and ESP32 microcontrollers to control an autonomous forest monitoring rover.\n• Developed a full simulation environment using Gazebo and RViz2 to fine-tune navigation parameters with functioning IMU, GPS, LiDAR, and motor controllers.",
      sort_order: 1,
    });
    p.run({
      title: "Simulation Engines & Nature of Code",
      subtitle: "Lagrangian fluid physics, autonomous steering agents, and cellular automata",
      tags: "JavaScript, p5.js, Java, OOP, Physics Simulation",
      github_url: "https://github.com/Nico-Carlson/nature-of-code",
      embed_url: "",
      description:
        "• Built an interactive Lagrangian fluid simulation in JavaScript.\n• Implemented 2D/3D physics simulations in p5.js modeling autonomous steering forces and particle behaviors from The Nature of Code.\n• Developed a grid-based cellular automata sandbox game using object-oriented Java.",
      sort_order: 2,
    });
    const e = db.prepare(
      `INSERT INTO experience (role, organization, period, details, sort_order)
       VALUES (@role, @organization, @period, @details, @sort_order)`,
    );
    e.run({
      role: "IT Tech / Database Admin",
      organization: "Glacier Clothing Company",
      period: "2026 – Present",
      details:
        "• Administer and maintain multi-site Claris FileMaker Pro databases across three retail/production locations, managing data integrity, schema updates, and order workflows.\n• Configure, deploy, and manage macOS devices enterprise-wide using Mosyle MDM integrated with Apple Business Manager/Essentials, enforcing security profiles and access controls.\n• Develop custom FileMaker layouts, calculation engines, and scripts to automate ticketing, inventory tracking, and operational tasks.",
      sort_order: 1,
    });
    e.run({
      role: "Data Annotator",
      organization: "Handshake AI",
      period: "2024 – 2026",
      details:
        "• Audited model generations for logical consistency, syntax accuracy, and edge-case handling used for training AI models.",
      sort_order: 2,
    });
  }

  // Admin seeding is separate so a migrated DB keeps its existing admin.
  const adminCount = (db.prepare("SELECT COUNT(*) AS c FROM admins").get() as { c: number }).c;
  if (adminCount === 0) {
    const generated = !process.env.ADMIN_PASSWORD;
    const password = process.env.ADMIN_PASSWORD || randomBytes(9).toString("base64url");
    const hash = bcrypt.hashSync(password, 12);
    db.prepare("INSERT INTO admins (username, password_hash) VALUES (?, ?)").run("admin", hash);
    if (generated) {
      console.log(`\n[portfolio] Created admin user "admin" with password: ${password}\n[portfolio] Change it in Admin -> Settings.\n`);
    }
  }
}

export const db: Database.Database = globalThis.__portfolioDb ?? (globalThis.__portfolioDb = open());
ensureStarterProjects(db);

export function getMeta(): Meta {
  const rows = db.prepare("SELECT meta_key, meta_value FROM site_meta").all() as {
    meta_key: string;
    meta_value: string;
  }[];
  return Object.fromEntries(rows.map((r) => [r.meta_key, r.meta_value]));
}

export function getProjects(): Project[] {
  return db.prepare("SELECT * FROM projects ORDER BY sort_order ASC, id DESC").all() as Project[];
}

export function getProject(id: number): Project | undefined {
  return db.prepare("SELECT * FROM projects WHERE id = ?").get(id) as Project | undefined;
}

export function getExperience(): Experience[] {
  return db.prepare("SELECT * FROM experience ORDER BY sort_order ASC, id DESC").all() as Experience[];
}

export function getExperienceItem(id: number): Experience | undefined {
  return db.prepare("SELECT * FROM experience WHERE id = ?").get(id) as Experience | undefined;
}
