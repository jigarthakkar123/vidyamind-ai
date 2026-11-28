import { NextResponse } from "next/server";
import { getCurrentStudent } from "@/lib/auth";
import { getSubjectAndChapterAnyGrade as getSubjectAndChapter } from "@/data/cbseAllGrades";
import { generateStructuredJson, gradeCbseAnswer } from "@/lib/gemini";
import { dbRun, recalculateChapterMastery } from "@/lib/db";

export async function POST(req: Request) {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      action: "generate_question" | "grade";
      subjectId: string;
      chapterId: string;
      marks?: number;
      question?: string;
      studentText?: string;
      imageBase64?: string;
      imageMimeType?: string;
    };

    const found = getSubjectAndChapter(body.subjectId, body.chapterId);
    if (!found) {
      return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
    }

    if (body.action === "generate_question") {
      const marks = body.marks === 5 ? 5 : 3;
      const prompt = `Generate one high-probability CBSE Class 10 Board Exam ${marks}-mark subjective question for ${found.subject.name}, Chapter "${found.chapter.title}" (Topics: ${found.chapter.keyTopics.join(", ")}).
Include the list of official CBSE valuePoints (${marks} distinct marking checkpoints).`;

      const schema = {
        type: "object",
        properties: {
          question: { type: "string" },
          marks: { type: "number" },
          valuePoints: { type: "array", items: { type: "string" } },
        },
        required: ["question", "marks", "valuePoints"],
      };

      const data = await generateStructuredJson(prompt, schema);
      return NextResponse.json(data);
    }

    if (!body.question || (!body.studentText && !body.imageBase64)) {
      return NextResponse.json(
        { error: "Provide a question and either typed answer or handwritten image." },
        { status: 400 }
      );
    }

    const maxMarks = body.marks || 3;
    const grade = await gradeCbseAnswer({
      subjectName: found.subject.name,
      chapterTitle: found.chapter.title,
      question: body.question,
      maxMarks,
      studentText: body.studentText,
      imageBase64: body.imageBase64,
      imageMimeType: body.imageMimeType,
    });

    await dbRun(
      `INSERT INTO chapter_progress (student_id, subject_id, chapter_id, step_grader_score, status)
       VALUES (?, ?, ?, ?, 'in_progress')
       ON CONFLICT(student_id, subject_id, chapter_id)
       DO UPDATE SET step_grader_score = excluded.step_grader_score, updated_at = datetime('now')`,
      [student.id, body.subjectId, body.chapterId, grade.percentage]
    );

    await dbRun(
      `INSERT INTO assessments (student_id, subject_id, chapter_id, assessment_type, title, score, max_score, percentage, competency_breakdown_json, details_json)
       VALUES (?, ?, ?, 'step_grader', ?, ?, ?, ?, ?, ?)`,
      [
        student.id,
        body.subjectId,
        body.chapterId,
        `CBSE ${maxMarks}M Answer: ${found.chapter.title}`,
        grade.totalAwarded,
        grade.maxMarks,
        grade.percentage,
        JSON.stringify({ missingValuePoints: grade.missingValuePoints }),
        JSON.stringify({ question: body.question, stepBreakdown: grade.stepBreakdown }),
      ]
    );

    await dbRun(
      `INSERT INTO study_logs (student_id, subject_id, chapter_id, activity_type, duration_minutes, notes)
       VALUES (?, ?, ?, 'step_grader', 10, ?)`,
      [
        student.id,
        body.subjectId,
        body.chapterId,
        `CBSE Step-Grader: ${grade.totalAwarded}/${grade.maxMarks} (${grade.percentage}%)`,
      ]
    );

    await recalculateChapterMastery(student.id, body.subjectId, body.chapterId);

    return NextResponse.json(grade);
  } catch (err) {
    console.error("Step grader error:", err);
    return NextResponse.json(
      { error: "Failed to evaluate answer." },
      { status: 500 }
    );
  }
}
