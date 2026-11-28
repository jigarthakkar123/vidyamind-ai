import { NextResponse } from "next/server";
import { getDb, verifyPassword } from "@/lib/db";
import { setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { email, password } = (await req.json()) as {
      email?: string;
      password?: string;
    };

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const student = db
      .prepare("SELECT * FROM students WHERE email = ?")
      .get(email.trim().toLowerCase()) as
      | {
          id: number;
          name: string;
          email: string;
          password_hash: string;
          school_name: string;
          roll_number: string;
          target_percentage: number;
        }
      | undefined;

    if (!student || !verifyPassword(password, student.password_hash)) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    await setSessionCookie(student.id);

    return NextResponse.json({
      student: {
        id: student.id,
        name: student.name,
        email: student.email,
        school_name: student.school_name,
        roll_number: student.roll_number,
        target_percentage: student.target_percentage,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
