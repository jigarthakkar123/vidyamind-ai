import { NextResponse } from "next/server";
import { getCurrentStudent } from "@/lib/auth";
import { dbAll, dbGet, dbRun, isPostgresMode } from "@/lib/db";

export async function GET() {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const cards = await dbAll(
    `SELECT id, subject_id, chapter_id, concept_title, prompt, answer, interval_days, next_review_at
     FROM spaced_repetition
     WHERE student_id = ?
     ORDER BY next_review_at ASC, id DESC`,
    [student.id]
  );

  return NextResponse.json({ cards });
}

export async function POST(req: Request) {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { cardId, outcome } = (await req.json()) as {
      cardId: number;
      outcome: "got_it" | "again";
    };

    const card = await dbGet<{ id: number; interval_days: number }>(
      "SELECT id, interval_days FROM spaced_repetition WHERE id = ? AND student_id = ?",
      [cardId, student.id]
    );

    if (!card) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    const nextInterval =
      outcome === "got_it" ? Math.min(30, Math.max(2, card.interval_days * 2)) : 1;

    if (isPostgresMode()) {
      await dbRun(
        `UPDATE spaced_repetition
         SET interval_days = ?, next_review_at = NOW() + (? || ' days')::INTERVAL
         WHERE id = ? AND student_id = ?`,
        [nextInterval, nextInterval, cardId, student.id]
      );
    } else {
      await dbRun(
        `UPDATE spaced_repetition
         SET interval_days = ?, next_review_at = datetime('now', '+' || ? || ' days')
         WHERE id = ? AND student_id = ?`,
        [nextInterval, nextInterval, cardId, student.id]
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Review update error:", err);
    return NextResponse.json({ error: "Failed to update card" }, { status: 500 });
  }
}
