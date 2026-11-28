import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createPasswordHash, getDb } from "@/lib/db";
import { setSessionCookie } from "@/lib/auth";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const forwardedHost = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const forwardedProto = req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
  const origin = forwardedHost ? `${forwardedProto}://${forwardedHost}` : url.origin;

  const code = url.searchParams.get("code");
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = `${origin}/api/auth/google`;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      `${origin}/login?google_notice=Add+GOOGLE_CLIENT_ID+and+GOOGLE_CLIENT_SECRET+in+.env.local+to+enable+live+Gmail+OAuth`
    );
  }

  if (!code) {
    const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    authUrl.searchParams.set("client_id", clientId);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("scope", "openid email profile");
    authUrl.searchParams.set("prompt", "select_account");
    return NextResponse.redirect(authUrl.toString());
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return NextResponse.redirect(`${origin}/login?google_notice=Google+token+exchange+failed`);
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    const profile = (await userRes.json()) as {
      email?: string;
      name?: string;
      given_name?: string;
      family_name?: string;
      picture?: string;
    };
    if (!profile.email) {
      return NextResponse.redirect(`${origin}/login?google_notice=No+email+returned+from+Google`);
    }

    const db = getDb();
    const normalizedEmail = profile.email.toLowerCase();
    let student = db
      .prepare("SELECT id FROM students WHERE email = ?")
      .get(normalizedEmail) as { id: number } | undefined;

    if (!student) {
      const hash = createPasswordHash(crypto.randomBytes(16).toString("hex"));
      const fullName = profile.name || "Google Student";
      const res = db
        .prepare(
          `INSERT INTO students (name, first_name, last_name, avatar_url, profile_completed, email, auth_provider, password_hash, school_name, roll_number, target_percentage, grade_level)
           VALUES (?, ?, ?, ?, 1, ?, 'google', ?, 'CBSE Senior Secondary School', 'G-101', 95, 10)`
        )
        .run(
          fullName,
          profile.given_name || fullName.split(" ")[0] || "",
          profile.family_name || fullName.split(" ").slice(1).join(" ") || "",
          profile.picture || "",
          normalizedEmail,
          hash
        );
      student = { id: Number(res.lastInsertRowid) };
    }

    await setSessionCookie(student.id);
    return NextResponse.redirect(`${origin}/`);
  } catch (err) {
    console.error("Google OAuth error:", err);
    return NextResponse.redirect(`${origin}/login?google_notice=Google+sign-in+error`);
  }
}
