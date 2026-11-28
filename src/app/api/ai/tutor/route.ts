import { NextResponse } from "next/server";
import { getCurrentStudent } from "@/lib/auth";
import { getSubjectAndChapterAnyGrade as getSubjectAndChapter } from "@/data/cbseAllGrades";
import { socraticTutorTurn } from "@/lib/gemini";
import { getDb, recalculateChapterMastery } from "@/lib/db";

export async function POST(req: Request) {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const {
      subjectId,
      chapterId,
      message,
      languageMode = "english",
      previousInteractionId,
    } = (await req.json()) as {
      subjectId: string;
      chapterId: string;
      message: string;
      languageMode?: "english" | "hinglish";
      previousInteractionId?: string | null;
    };

    const found = getSubjectAndChapter(subjectId, chapterId);
    if (!found) {
      return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
    }

    const result = await socraticTutorTurn({
      subjectName: found.subject.name,
      chapterTitle: found.chapter.title,
      keyTopics: found.chapter.keyTopics,
      studentMessage: message,
      languageMode,
      previousInteractionId,
    });

    const db = getDb();
    db.prepare(
      `INSERT INTO chapter_progress (student_id, subject_id, chapter_id, interactive_done, status)
       VALUES (?, ?, ?, 1, 'in_progress')
       ON CONFLICT(student_id, subject_id, chapter_id)
       DO UPDATE SET interactive_done = 1, updated_at = datetime('now')`
    ).run(student.id, subjectId, chapterId);
    recalculateChapterMastery(db, student.id, subjectId, chapterId);

    return NextResponse.json(result);
  } catch (err) {
    console.error("Tutor error:", err);
    return NextResponse.json(
      { error: "Tutor failed to respond." },
      { status: 500 }
    );
  }
}
