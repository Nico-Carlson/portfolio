"use server";

import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, UPLOADS_DIR } from "@/lib/db";
import { getSession } from "@/lib/session";
import { cleanEmbed, cleanLink, int, str } from "@/lib/validate";

export type ActionState = { ok?: string; error?: string } | null;

async function requireAdmin(): Promise<number> {
  const s = await getSession();
  if (typeof s.adminId !== "number") redirect("/admin");
  return s.adminId;
}

function done(ok: string): ActionState {
  revalidatePath("/");
  revalidatePath("/admin");
  return { ok };
}

/* ---------- Auth ---------- */

const attempts = new Map<string, { count: number; first: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 6;

export async function login(_prev: ActionState, form: FormData): Promise<ActionState> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const rec = attempts.get(ip);
  if (rec && now - rec.first < WINDOW_MS && rec.count >= MAX_ATTEMPTS) {
    return { error: "Too many attempts. Try again in a few minutes." };
  }

  const username = str(form, "username");
  const password = typeof form.get("password") === "string" ? (form.get("password") as string) : "";
  const row = db.prepare("SELECT id, password_hash FROM admins WHERE username = ?").get(username) as
    | { id: number; password_hash: string }
    | undefined;

  // bcryptjs accepts the $2y$ hashes PHP produced.
  const valid = row ? await bcrypt.compare(password, row.password_hash) : false;
  if (!row || !valid) {
    const fresh = !rec || now - rec.first >= WINDOW_MS;
    attempts.set(ip, { count: fresh ? 1 : rec.count + 1, first: fresh ? now : rec.first });
    return { error: "Invalid username or password." };
  }

  attempts.delete(ip);
  const s = await getSession();
  s.adminId = row.id;
  await s.save();
  redirect("/admin");
}

export async function logout() {
  const s = await getSession();
  s.destroy();
  redirect("/admin");
}

export async function changePassword(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = await requireAdmin();
  const current = str(form, "current_password");
  const next = typeof form.get("new_password") === "string" ? (form.get("new_password") as string) : "";
  const row = db.prepare("SELECT password_hash FROM admins WHERE id = ?").get(id) as
    | { password_hash: string }
    | undefined;
  if (!row || !(await bcrypt.compare(current, row.password_hash))) {
    return { error: "Current password is incorrect." };
  }
  if (next.length < 10) return { error: "New password must be at least 10 characters." };
  db.prepare("UPDATE admins SET password_hash = ? WHERE id = ?").run(await bcrypt.hash(next, 12), id);
  return { ok: "Password updated." };
}

/* ---------- Projects ---------- */

export async function saveProject(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = int(form, "project_id");
  const title = str(form, "title");
  const subtitle = str(form, "subtitle");
  const github = cleanLink(str(form, "github_url"));
  const embed = cleanEmbed(str(form, "embed_url"));

  if (!title) return { error: "Project title is required." };
  if (!subtitle) return { error: "Subtitle is required." };
  if (github === null) return { error: "GitHub URL must start with http:// or https://." };
  if (embed === null) return { error: "Embed URL must be a site path like /embeds/demo/index.html or an http(s) URL." };

  const row = {
    title,
    subtitle,
    tags: str(form, "tags"),
    github_url: github,
    embed_url: embed,
    description: str(form, "description"),
    sort_order: int(form, "sort_order", 1),
  };

  if (id > 0) {
    db.prepare(
      `UPDATE projects SET title=@title, subtitle=@subtitle, tags=@tags, github_url=@github_url,
       embed_url=@embed_url, description=@description, sort_order=@sort_order WHERE id=@id`,
    ).run({ ...row, id });
    return done("Project updated.");
  }
  db.prepare(
    `INSERT INTO projects (title, subtitle, tags, github_url, embed_url, description, sort_order)
     VALUES (@title, @subtitle, @tags, @github_url, @embed_url, @description, @sort_order)`,
  ).run(row);
  return done("Project added.");
}

export async function deleteProject(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  db.prepare("DELETE FROM projects WHERE id = ?").run(int(form, "project_id"));
  return done("Project deleted.");
}

/* ---------- Experience ---------- */

export async function saveExperience(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = int(form, "experience_id");
  const row = {
    role: str(form, "role"),
    organization: str(form, "organization"),
    period: str(form, "period"),
    details: str(form, "details"),
    sort_order: int(form, "sort_order", 1),
  };
  if (!row.role || !row.organization || !row.period) {
    return { error: "Role, organization and period are required." };
  }
  if (id > 0) {
    db.prepare(
      `UPDATE experience SET role=@role, organization=@organization, period=@period,
       details=@details, sort_order=@sort_order WHERE id=@id`,
    ).run({ ...row, id });
    return done("Experience updated.");
  }
  db.prepare(
    `INSERT INTO experience (role, organization, period, details, sort_order)
     VALUES (@role, @organization, @period, @details, @sort_order)`,
  ).run(row);
  return done("Experience added.");
}

export async function deleteExperience(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  db.prepare("DELETE FROM experience WHERE id = ?").run(int(form, "experience_id"));
  return done("Experience deleted.");
}

/* ---------- Bio ---------- */

const BIO_FIELDS = [
  "name", "headline", "location", "email", "bio", "education", "certs",
  "lang_list", "tools_list", "sys_list",
] as const;

function imageExt(buf: Buffer): string | null {
  if (buf.length > 12 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.length > 12 && buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "webp";
  return null;
}

export async function saveBio(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const github = cleanLink(str(form, "github"));
  const linkedin = cleanLink(str(form, "linkedin"));
  if (github === null || linkedin === null) return { error: "GitHub and LinkedIn must be http(s) URLs." };
  if (!str(form, "name")) return { error: "Name is required." };

  const upsert = db.prepare("INSERT OR REPLACE INTO site_meta (meta_key, meta_value) VALUES (?, ?)");
  const tx = db.transaction(() => {
    for (const f of BIO_FIELDS) upsert.run(f, str(form, f));
    upsert.run("github", github);
    upsert.run("linkedin", linkedin);
  });
  tx();

  const file = form.get("avatar_file");
  if (file instanceof File && file.size > 0) {
    if (file.size > 4 * 1024 * 1024) return { error: "Image must be 4 MB or smaller." };
    const buf = Buffer.from(await file.arrayBuffer());
    const ext = imageExt(buf);
    if (!ext) return { error: "Avatar must be a JPG, PNG or WebP image." };
    const name = `avatar_${randomBytes(8).toString("hex")}.${ext}`;
    await fs.writeFile(path.join(UPLOADS_DIR, name), buf);
    upsert.run("avatar_url", `/uploads/${name}`);
  } else {
    const p = str(form, "avatar_url_text");
    if (p) {
      const ok = p.startsWith("/") ? p : cleanLink(p);
      if (!ok || ok.startsWith("//") || ok.includes("..")) return { error: "Avatar path must be a /path or http(s) URL." };
      upsert.run("avatar_url", ok);
    }
  }
  return done("Bio and stack updated.");
}

/* ---------- GitHub import ---------- */

export async function syncGithub(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const user = str(form, "gh_username");
  if (!/^[A-Za-z0-9-]{1,39}$/.test(user)) return { error: "Enter a valid GitHub username." };

  let repos: unknown;
  try {
    const res = await fetch(
      `https://api.github.com/users/${encodeURIComponent(user)}/repos?per_page=100&sort=updated`,
      {
        headers: { "User-Agent": "portfolio-sync", Accept: "application/vnd.github+json" },
        signal: AbortSignal.timeout(10_000),
        cache: "no-store",
      },
    );
    if (!res.ok) return { error: `GitHub responded with ${res.status}.` };
    repos = await res.json();
  } catch {
    return { error: "Could not reach the GitHub API from this server." };
  }
  if (!Array.isArray(repos)) return { error: "Unexpected response from GitHub." };

  type Repo = { name: string; full_name: string; html_url: string; description: string | null; language: string | null; homepage: string | null; fork: boolean };
  const exists = db.prepare("SELECT COUNT(*) AS c FROM projects WHERE github_url = ?");
  const insert = db.prepare(
    `INSERT INTO projects (title, subtitle, tags, github_url, embed_url, description, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, 10)`,
  );
  let imported = 0;
  for (const r of repos as Repo[]) {
    if (r.fork) continue;
    if ((exists.get(r.html_url) as { c: number }).c > 0) continue;
    const lang = r.language || "Repository";
    const desc = r.description || `GitHub repository maintained by ${user}.`;
    insert.run(
      r.name,
      desc,
      `${lang}, GitHub`,
      r.html_url,
      cleanEmbed(r.homepage ?? "") ?? "",
      `Repository: ${r.full_name}\nPrimary language: ${lang}\n\n${desc}`,
    );
    imported++;
  }
  return done(`Imported ${imported} new ${imported === 1 ? "repository" : "repositories"}.`);
}
