import { NextResponse } from "next/server";
import { getCurrentStudent } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET() {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const cards = db
    .prepare(
      `SELECT id, subject_id, chapter_id, concept_title, prompt, answer, interval_days, next_review_at
       FROM spaced_repetition
       WHERE student_id = ?
       ORDER BY next_review_at ASC, id DESC`
    )
    .all(student.id);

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

    const db = getDb();
    const card = db
      .prepare(
        "SELECT id, interval_days FROM spaced_repetition WHERE id = ? AND student_id = ?"
      )
      .get(cardId, student.id) as { id: number; interval_days: number } | undefined;

    if (!card) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    if (outcome === "got_it") {
      const nextInterval = Math.min(30, Math.max(2, card.interval_days * 2));
      db.prepare(
        `UPDATE spaced_repetition
         SET interval_days = ?, next_review_at = datetime('now', '+' || ? || ' days')
         WHERE id = ? AND student_id = ?`
      ).run(nextInterval, nextInterval, cardId, student.id);
    } else {
      db.prepare(
        `UPDATE spaced_repetition
         SET interval_days = 1, next_review_at = datetime('now', '+1 day')
         WHERE id = ? AND student_id = ?`
      ).run(cardId, student.id);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Review update error:", err);
    return NextResponse.json({ error: "Failed to update card" }, { status: 500 });
  }
}
