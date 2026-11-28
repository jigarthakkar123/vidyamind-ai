import { NextResponse } from "next/server";
import { getCurrentStudent } from "@/lib/auth";
import { getSubjectAndChapterAnyGrade as getSubjectAndChapter } from "@/data/cbseAllGrades";
import { generateStructuredJson } from "@/lib/gemini";
import { getDb, recalculateChapterMastery } from "@/lib/db";

export async function POST(req: Request) {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { subjectId, chapterId } = (await req.json()) as {
      subjectId: string;
      chapterId: string;
    };
    const found = getSubjectAndChapter(subjectId, chapterId);
    if (!found) {
      return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
    }

    const prompt = `Generate NCERT-grounded study aids for CBSE Class 10 ${found.subject.name}, Chapter ${found.chapter.number}: "${found.chapter.title}".
Key Topics: ${found.chapter.keyTopics.join(", ")}.
Return:
1. summary: 3-4 crisp bullet points summarizing the entire chapter for quick revision.
2. mindMapNodes: 5 core branches (each with branchTitle and 2-3 subPoints).
3. flashcards: 5 high-yield board exam flashcards (front question/term, back concise CBSE answer).
4. formulasOrRules: 4 essential formulas, theorems, dates, or grammar rules with when to apply them.`;

    const schema = {
      type: "object",
      properties: {
        summary: { type: "array", items: { type: "string" } },
        mindMapNodes: {
          type: "array",
          items: {
            type: "object",
            properties: {
              branchTitle: { type: "string" },
              subPoints: { type: "array", items: { type: "string" } },
            },
            required: ["branchTitle", "subPoints"],
          },
        },
        flashcards: {
          type: "array",
          items: {
            type: "object",
            properties: {
              front: { type: "string" },
              back: { type: "string" },
            },
            required: ["front", "back"],
          },
        },
        formulasOrRules: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              expression: { type: "string" },
              usageTip: { type: "string" },
            },
            required: ["title", "expression", "usageTip"],
          },
        },
      },
      required: ["summary", "mindMapNodes", "flashcards", "formulasOrRules"],
    };

    const data = await generateStructuredJson(prompt, schema);

    const db = getDb();
    db.prepare(
      `INSERT INTO chapter_progress (student_id, subject_id, chapter_id, interactive_done, status)
       VALUES (?, ?, ?, 1, 'in_progress')
       ON CONFLICT(student_id, subject_id, chapter_id)
       DO UPDATE SET interactive_done = 1, updated_at = datetime('now')`
    ).run(student.id, subjectId, chapterId);

    db.prepare(
      `INSERT INTO study_logs (student_id, subject_id, chapter_id, activity_type, duration_minutes, notes)
       VALUES (?, ?, ?, 'interactive_studio', 10, 'Generated NCERT Mind Map & Flashcards')`
    ).run(student.id, subjectId, chapterId);

    recalculateChapterMastery(db, student.id, subjectId, chapterId);

    return NextResponse.json(data);
  } catch (err) {
    console.error("Study aids error:", err);
    return NextResponse.json(
      { error: "Failed to generate study aids." },
      { status: 500 }
    );
  }
}
