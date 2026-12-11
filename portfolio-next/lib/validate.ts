/** Returns "" for empty, a safe URL string, or null if invalid. */
export function cleanLink(input: string): string | null {
  const s = input.trim();
  if (!s) return "";
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** Embed URLs may be absolute http(s) or a site path like /embeds/rover/index.html. */
export function cleanEmbed(input: string): string | null {
  const s = input.trim();
  if (!s) return "";
  if (s.startsWith("/") && !s.startsWith("//") && !s.includes("..") && /^[\w\-./?=&%#]+$/.test(s)) return s;
  return cleanLink(s);
}

export function str(form: FormData, key: string): string {
  const v = form.get(key);
  return typeof v === "string" ? v.trim() : "";
}

export function int(form: FormData, key: string, fallback = 0): number {
  const n = Number.parseInt(str(form, key), 10);
  return Number.isFinite(n) ? n : fallback;
}
