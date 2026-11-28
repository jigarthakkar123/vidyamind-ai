import crypto from "node:crypto";
import { cookies } from "next/headers";
import { dbGet } from "./db";

const COOKIE_NAME = "vidyamind_session";

function getSecret(): string {
  return process.env.AUTH_SECRET || "vidyamind-cbse10-fallback-secret";
}

export interface StudentUser {
  id: number;
  name: string;
  first_name: string;
  last_name: string;
  avatar_url: string;
  profile_completed: number;
  email: string;
  phone: string | null;
  school_name: string;
  roll_number: string;
  target_percentage: number;
  grade_level: number;
  parent_name: string;
  parent_email: string;
  parent_whatsapp: string;
  weekly_report_enabled: number;
  created_at: string;
}

export function signSessionToken(studentId: number): string {
  const payload = Buffer.from(
    JSON.stringify({ id: studentId, iat: Date.now() }),
    "utf8"
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): number | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return typeof decoded.id === "number" ? decoded.id : null;
  } catch {
    return null;
  }
}

export async function setSessionCookie(studentId: number) {
  const token = signSessionToken(studentId);
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getCurrentStudent(): Promise<StudentUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const studentId = verifySessionToken(token);
  if (!studentId) return null;

  const row = await dbGet<StudentUser>(
    "SELECT id, name, first_name, last_name, avatar_url, profile_completed, email, phone, school_name, roll_number, target_percentage, grade_level, parent_name, parent_email, parent_whatsapp, weekly_report_enabled, created_at FROM students WHERE id = ?",
    [studentId]
  );
  return row ?? null;
}
