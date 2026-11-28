import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createPasswordHash, getDb } from "@/lib/db";
import { setSessionCookie } from "@/lib/auth";

async function upsertMobileStudent(
  cleanPhone: string,
  name?: string,
  gradeLevel?: number
) {
  const db = getDb();
  let student = db
    .prepare(
      "SELECT id, name, email, school_name, roll_number, target_percentage, grade_level FROM students WHERE phone = ?"
    )
    .get(cleanPhone) as
    | {
        id: number;
        name: string;
        email: string;
        school_name: string;
        roll_number: string;
        target_percentage: number;
        grade_level: number;
      }
    | undefined;

  if (!student) {
    const syntheticEmail = `mobile.${cleanPhone}@vidyamind.in`;
    const hash = createPasswordHash(crypto.randomBytes(16).toString("hex"));
    const grade = Math.min(12, Math.max(5, Number(gradeLevel) || 10));
    const res = db
      .prepare(
        `INSERT INTO students (name, email, phone, auth_provider, password_hash, school_name, roll_number, target_percentage, grade_level)
         VALUES (?, ?, ?, 'mobile_otp', ?, 'CBSE Senior Secondary School', ?, 95, ?)`
      )
      .run(
        name?.trim() || `Student ${cleanPhone.slice(-4)}`,
        syntheticEmail,
        cleanPhone,
        hash,
        `M-${cleanPhone.slice(-4)}`,
        grade
      );
    const newId = Number(res.lastInsertRowid);
    student = {
      id: newId,
      name: name?.trim() || `Student ${cleanPhone.slice(-4)}`,
      email: syntheticEmail,
      school_name: "CBSE Senior Secondary School",
      roll_number: `M-${cleanPhone.slice(-4)}`,
      target_percentage: 95,
      grade_level: grade,
    };
  }

  await setSessionCookie(student.id);
  return student;
}

export async function POST(req: Request) {
  try {
    const { action, phone, code, idToken, name, gradeLevel } =
      (await req.json()) as {
        action: "send" | "verify" | "firebase_verify";
        phone?: string;
        code?: string;
        idToken?: string;
        name?: string;
        gradeLevel?: number;
      };

    if (action === "firebase_verify") {
      const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
      if (!apiKey || !idToken) {
        return NextResponse.json(
          { error: "Missing Firebase ID token or configuration." },
          { status: 400 }
        );
      }

      const verifyRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken }),
        }
      );

      const verifyJson = (await verifyRes.json()) as {
        users?: Array<{ phoneNumber?: string }>;
        error?: { message?: string };
      };

      const verifiedPhone = verifyJson.users?.[0]?.phoneNumber;
      if (!verifyRes.ok || !verifiedPhone) {
        return NextResponse.json(
          { error: verifyJson.error?.message || "Invalid Firebase OTP token." },
          { status: 401 }
        );
      }

      const cleanPhone = verifiedPhone.replace(/\D/g, "").slice(-10);
      const student = await upsertMobileStudent(cleanPhone, name, gradeLevel);
      return NextResponse.json({ student });
    }

    const cleanPhone = (phone || "").replace(/\D/g, "").slice(-10);
    if (cleanPhone.length !== 10) {
      return NextResponse.json(
        { error: "Enter a valid 10-digit Indian mobile number." },
        { status: 400 }
      );
    }

    const db = getDb();

    if (action === "send") {
      const otp = String(crypto.randomInt(100000, 999999));
      db.prepare("DELETE FROM otp_codes WHERE phone = ?").run(cleanPhone);
      db.prepare(
        "INSERT INTO otp_codes (phone, code, expires_at) VALUES (?, ?, datetime('now', '+5 minutes'))"
      ).run(cleanPhone, otp);

      return NextResponse.json({
        sent: true,
        message: `OTP sent to +91 ${cleanPhone}`,
        devOtp: otp,
      });
    }

    if (action === "verify") {
      if (!code || code.trim().length !== 6) {
        return NextResponse.json(
          { error: "Enter the 6-digit OTP." },
          { status: 400 }
        );
      }

      const row = db
        .prepare(
          "SELECT id FROM otp_codes WHERE phone = ? AND code = ? AND expires_at > datetime('now')"
        )
        .get(cleanPhone, code.trim());

      if (!row) {
        return NextResponse.json(
          { error: "Invalid or expired OTP." },
          { status: 401 }
        );
      }

      db.prepare("DELETE FROM otp_codes WHERE phone = ?").run(cleanPhone);
      const student = await upsertMobileStudent(cleanPhone, name, gradeLevel);
      return NextResponse.json({ student });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    console.error("OTP auth error:", err);
    return NextResponse.json(
      { error: "OTP authentication failed." },
      { status: 500 }
    );
  }
}
