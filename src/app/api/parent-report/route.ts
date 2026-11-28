import { NextResponse } from "next/server";
import { getCurrentStudent, type StudentUser } from "@/lib/auth";
import { dbAll } from "@/lib/db";
import { getSubjectsForGrade } from "@/data/cbseAllGrades";

async function buildSummaryForStudent(student: StudentUser) {
  const progressRows = await dbAll<{
    subject_id: string;
    chapter_id: string;
    mastery_percent: number;
    status: string;
  }>("SELECT subject_id, chapter_id, mastery_percent, status FROM chapter_progress WHERE student_id = ?", [
    student.id,
  ]);

  const assessments = await dbAll<{
    title: string;
    percentage: number;
    created_at: string;
  }>(
    "SELECT title, percentage, created_at FROM assessments WHERE student_id = ? ORDER BY created_at DESC LIMIT 10",
    [student.id]
  );

  const subjects = getSubjectsForGrade(student.grade_level || 10);
  const totalChapters = subjects.reduce((a, s) => a + s.chapters.length, 0);
  const masteredCount = progressRows.filter((p) => p.status === "mastered").length;
  const needsRemedial = progressRows
    .filter((p) => p.status === "needs_remedial")
    .map((p) => p.chapter_id.replace(/-/g, " "));

  const avgExam =
    assessments.length > 0
      ? Math.round(
          assessments.reduce((a, x) => a + x.percentage, 0) / assessments.length
        )
      : null;

  const overallMastery =
    totalChapters > 0
      ? Math.round(
          progressRows.reduce((a, r) => a + r.mastery_percent, 0) / totalChapters
        )
      : 0;

  const parentGreeting = student.parent_name
    ? `Dear ${student.parent_name},`
    : "Dear Parent,";

  const textMessage = [
    `${parentGreeting}`,
    `Here is ${student.name}'s Weekly CBSE Class ${student.grade_level || 10} Progress Report from VidyaMind AI:`,
    `• Overall Syllabus Mastery: ${overallMastery}% (${masteredCount}/${totalChapters} chapters mastered)`,
    `• Avg Assessment Score: ${avgExam !== null ? `${avgExam}%` : "No exams yet"} (Target: ${student.target_percentage}%)`,
    needsRemedial.length > 0
      ? `• Chapters Needing Attention: ${needsRemedial.join(", ")}`
      : `• Weak Chapters: None flagged right now`,
    assessments[0]
      ? `• Latest Activity: ${assessments[0].title} (${assessments[0].percentage}%)`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  const cleanPhone = (student.parent_whatsapp || "").replace(/\D/g, "").slice(-10);
  const whatsappUrl = cleanPhone
    ? `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(textMessage)}`
    : `https://wa.me/?text=${encodeURIComponent(textMessage)}`;

  const mailtoUrl = `mailto:${encodeURIComponent(
    student.parent_email || ""
  )}?subject=${encodeURIComponent(
    `Weekly CBSE Progress Report — ${student.name}`
  )}&body=${encodeURIComponent(textMessage)}`;

  return { textMessage, whatsappUrl, mailtoUrl };
}

async function sendResendEmail(to: string, subject: string, text: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !to) return false;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL || "VidyaMind AI <onboarding@resend.dev>",
      to: [to],
      subject,
      text,
    }),
  });
  return res.ok;
}

export async function POST() {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const summary = await buildSummaryForStudent(student);
  let emailSent = false;
  if (student.parent_email && process.env.RESEND_API_KEY) {
    emailSent = await sendResendEmail(
      student.parent_email,
      `Weekly CBSE Class ${student.grade_level} Progress — ${student.name}`,
      summary.textMessage
    );
  }

  return NextResponse.json({
    ...summary,
    emailSent,
    parentEmail: student.parent_email,
    parentWhatsapp: student.parent_whatsapp,
  });
}

// Automated Sunday Cron Endpoint (for Render Cron Jobs / cron-job.org)
export async function GET(req: Request) {
  const url = new URL(req.url);
  const secret = url.searchParams.get("cron_secret");
  const expected = process.env.CRON_SECRET || process.env.AUTH_SECRET;
  if (!secret || secret !== expected) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const students = await dbAll<StudentUser>(
    "SELECT * FROM students WHERE weekly_report_enabled = 1 AND parent_email != ''"
  );

  let sentCount = 0;
  for (const s of students) {
    const summary = await buildSummaryForStudent(s);
    const ok = await sendResendEmail(
      s.parent_email,
      `Sunday CBSE Progress Report — ${s.name}`,
      summary.textMessage
    );
    if (ok) sentCount += 1;
  }

  return NextResponse.json({
    processed: students.length,
    emailsSent: sentCount,
  });
}
