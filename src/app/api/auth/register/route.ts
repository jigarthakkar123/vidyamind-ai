import { NextResponse } from "next/server";
import { createPasswordHash, dbGet, dbInsert } from "@/lib/db";
import { setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { name, email, password, schoolName, rollNumber, targetPercentage, gradeLevel } =
      (await req.json()) as {
        name?: string;
        email?: string;
        password?: string;
        schoolName?: string;
        rollNumber?: string;
        targetPercentage?: number;
        gradeLevel?: number;
      };

    if (!name || !email || !password || password.length < 6) {
      return NextResponse.json(
        { error: "Name, valid email, and password (min 6 chars) are required." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await dbGet<{ id: number }>(
      "SELECT id FROM students WHERE email = ?",
      [normalizedEmail]
    );

    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const grade = Math.min(12, Math.max(5, Number(gradeLevel) || 10));
    const hash = createPasswordHash(password);
    const parts = name.trim().split(/\s+/);
    const firstName = parts[0] || "";
    const lastName = parts.slice(1).join(" ");

    const studentId = await dbInsert(
      `INSERT INTO students (name, first_name, last_name, profile_completed, email, password_hash, school_name, roll_number, target_percentage, grade_level)
       VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        firstName,
        lastName,
        normalizedEmail,
        hash,
        schoolName?.trim() || "CBSE Senior Secondary School",
        rollNumber?.trim() || "X-101",
        Number(targetPercentage) || 95,
        grade,
      ]
    );

    await setSessionCookie(studentId);

    return NextResponse.json({
      student: {
        id: studentId,
        name: name.trim(),
        email: normalizedEmail,
        school_name: schoolName?.trim() || "CBSE Senior Secondary School",
        roll_number: rollNumber?.trim() || "X-101",
        target_percentage: Number(targetPercentage) || 95,
        grade_level: grade,
      },
    });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
