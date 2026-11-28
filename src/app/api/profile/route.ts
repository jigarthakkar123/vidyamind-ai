import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { getCurrentStudent } from "@/lib/auth";
import { dbRun } from "@/lib/db";
import { getDefaultAvatarSvgDataUrl } from "@/lib/avatar";

export async function GET() {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const avatar =
    student.avatar_url ||
    getDefaultAvatarSvgDataUrl(student.phone || student.email, student.name);
  return NextResponse.json({ student: { ...student, avatar_url: avatar } });
}

export async function PUT(req: Request) {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const {
      firstName,
      lastName,
      gradeLevel,
      schoolName,
      rollNumber,
      targetPercentage,
      avatarUrl,
      parentName,
      parentEmail,
      parentWhatsapp,
      weeklyReportEnabled,
    } = (await req.json()) as {
      firstName?: string;
      lastName?: string;
      gradeLevel?: number;
      schoolName?: string;
      rollNumber?: string;
      targetPercentage?: number;
      avatarUrl?: string;
      parentName?: string;
      parentEmail?: string;
      parentWhatsapp?: string;
      weeklyReportEnabled?: boolean;
    };

    const fn = (firstName || "").trim();
    const ln = (lastName || "").trim();
    if (!fn) {
      return NextResponse.json(
        { error: "First Name is required." },
        { status: 400 }
      );
    }

    const fullName = ln ? `${fn} ${ln}` : fn;
    const grade = Math.min(12, Math.max(5, Number(gradeLevel) || 10));
    const target = Math.min(100, Math.max(50, Number(targetPercentage) || 95));
    const finalAvatar =
      avatarUrl && avatarUrl.trim().length > 0
        ? avatarUrl.trim()
        : getDefaultAvatarSvgDataUrl(student.phone || student.email, fullName);

    const cleanWhatsapp = (parentWhatsapp || "").replace(/\D/g, "").slice(-10);
    await dbRun(
      `UPDATE students
       SET name = ?, first_name = ?, last_name = ?, grade_level = ?,
           school_name = ?, roll_number = ?, target_percentage = ?,
           avatar_url = ?, parent_name = ?, parent_email = ?, parent_whatsapp = ?,
           weekly_report_enabled = ?, profile_completed = 1
       WHERE id = ?`,
      [
        fullName,
        fn,
        ln,
        grade,
        schoolName?.trim() || student.school_name,
        rollNumber?.trim() || student.roll_number,
        target,
        finalAvatar,
        parentName?.trim() || "",
        parentEmail?.trim().toLowerCase() || "",
        cleanWhatsapp,
        weeklyReportEnabled === false ? 0 : 1,
        student.id,
      ]
    );

    const updated = await getCurrentStudent();
    return NextResponse.json({ student: updated });
  } catch (err) {
    console.error("Profile update error:", err);
    return NextResponse.json(
      { error: "Failed to update profile." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { firstName, gradeLevel } = (await req.json()) as {
      firstName?: string;
      gradeLevel?: number;
    };
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GEMINI_API_KEY missing" }, { status: 500 });
    }

    const ai = new GoogleGenAI({ apiKey });
    const label = firstName?.trim() || student.name;
    const grade = gradeLevel || student.grade_level || 10;

    const prompt = `Create a clean, modern, minimalist Swiss geometric student profile avatar illustration on a crisp off-white background (#F7F7F8) with international orange (#FF4F00) and charcoal (#111111) accents, representing a bright Indian CBSE Class ${grade} scholar named "${label}". Square portrait composition, no text.`;

    const response = await ai.interactions.create({
      model: "gemini-nano-banana-2.1",
      input: prompt,
      stream: false,
    });

    const img = response.output_image;
    if (!img?.data) {
      return NextResponse.json(
        { error: "Could not generate AI avatar." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      avatarUrl: `data:${img.mime_type || "image/png"};base64,${img.data}`,
    });
  } catch (err) {
    console.error("AI avatar error:", err);
    return NextResponse.json(
      { error: "AI avatar generation failed." },
      { status: 500 }
    );
  }
}
