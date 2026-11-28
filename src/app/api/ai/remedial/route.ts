import { NextResponse } from "next/server";
import { getCurrentStudent } from "@/lib/auth";
import { getSubjectAndChapterAnyGrade as getSubjectAndChapter } from "@/data/cbseAllGrades";
import { generateStructuredJson } from "@/lib/gemini";
import { getDb, recalculateChapterMastery } from "@/lib/db";

interface RemedialDrill {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export async function POST(req: Request) {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { subjectId, chapterId, weakTopics = [] } = (await req.json()) as {
      subjectId: string;
      chapterId: string;
      weakTopics?: string[];
    };

    const found = getSubjectAndChapter(subjectId, chapterId);
    if (!found) {
      return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
    }

    const focus =
      weakTopics.length > 0 ? weakTopics.join(", ") : found.chapter.keyTopics.join(", ");

    const prompt = `Create a focused 3-minute Remedial Micro-Lesson for a CBSE Class 10 student struggling in ${found.subject.name} — "${found.chapter.title}".
Target Weak Areas: ${focus}.
Return:
1. rootCauseDiagnosis: 1-2 sentences explaining the common mistake students make here.
2. microLessonSteps: 3 ultra-clear steps to fix it (each with title and explanation).
3. memoryHook: A crisp mnemonic or rule-of-thumb for the board exam.
4. drills: 3 targeted practice MCQs to prove mastery.`;

    const schema = {
      type: "object",
      properties: {
        rootCauseDiagnosis: { type: "string" },
        microLessonSteps: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              explanation: { type: "string" },
            },
            required: ["title", "explanation"],
          },
        },
        memoryHook: { type: "string" },
        drills: {
          type: "array",
          items: {
            type: "object",
            properties: {
              question: { type: "string" },
              options: { type: "array", items: { type: "string" } },
              correctIndex: { type: "number" },
              explanation: { type: "string" },
            },
            required: ["question", "options", "correctIndex", "explanation"],
          },
        },
      },
      required: ["rootCauseDiagnosis", "microLessonSteps", "memoryHook", "drills"],
    };

    const data = await generateStructuredJson(prompt, schema);
    return NextResponse.json(data);
  } catch (err) {
    console.error("Remedial error:", err);
    return NextResponse.json(
      { error: "Failed to build remedial lesson." },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { subjectId, chapterId, drills, selectedAnswers } =
      (await req.json()) as {
        subjectId: string;
        chapterId: string;
        drills: RemedialDrill[];
        selectedAnswers: number[];
      };

    const found = getSubjectAndChapter(subjectId, chapterId);
    if (!found) {
      return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
    }

    let correct = 0;
    drills.forEach((d, idx) => {
      if (selectedAnswers[idx] === d.correctIndex) correct += 1;
    });

    const percentage = Math.round((correct / Math.max(1, drills.length)) * 100);
    const passed = percentage >= 67;
    const db = getDb();

    if (passed) {
      db.prepare(
        `INSERT INTO chapter_progress (student_id, subject_id, chapter_id, remedial_done, status)
         VALUES (?, ?, ?, 1, 'mastered')
         ON CONFLICT(student_id, subject_id, chapter_id)
         DO UPDATE SET remedial_done = 1, updated_at = datetime('now')`
      ).run(student.id, subjectId, chapterId);
    }

    db.prepare(
      `INSERT INTO assessments (student_id, subject_id, chapter_id, assessment_type, title, score, max_score, percentage)
       VALUES (?, ?, ?, 'remedial', ?, ?, ?, ?)`
    ).run(
      student.id,
      subjectId,
      chapterId,
      `Remedial Mastery Check: ${found.chapter.title}`,
      correct,
      drills.length,
      percentage
    );

    db.prepare(
      `INSERT INTO study_logs (student_id, subject_id, chapter_id, activity_type, duration_minutes, notes)
       VALUES (?, ?, ?, 'remedial', 7, ?)`
    ).run(
      student.id,
      subjectId,
      chapterId,
      `Remedial drill: ${correct}/${drills.length} (${passed ? "Passed" : "Retry"})`
    );

    recalculateChapterMastery(db, student.id, subjectId, chapterId);

    return NextResponse.json({
      score: correct,
      maxScore: drills.length,
      percentage,
      passed,
    });
  } catch (err) {
    console.error("Remedial submit error:", err);
    return NextResponse.json(
      { error: "Failed to save remedial result." },
      { status: 500 }
    );
  }
}
