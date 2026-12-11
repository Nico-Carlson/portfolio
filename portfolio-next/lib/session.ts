import "server-only";
import { getIronSession, type SessionOptions } from "iron-session";
import { cookies } from "next/headers";

export type SessionData = { adminId?: number };

function options(): SessionOptions {
  const password = process.env.SESSION_SECRET;
  if (!password || password.length < 32) {
    throw new Error("SESSION_SECRET must be set (32+ characters). See .env.example.");
  }
  return {
    password,
    cookieName: "portfolio_admin",
    cookieOptions: {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.COOKIE_SECURE === "true",
      maxAge: 60 * 60 * 8, // 8 hours
    },
  };
}

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), options());
}

export async function isAdmin(): Promise<boolean> {
  const s = await getSession();
  return typeof s.adminId === "number";
}
