import { NextResponse } from "next/server";
import { getCurrentStudent } from "@/lib/auth";
import { getSubjectAndChapterAnyGrade as getSubjectAndChapter } from "@/data/cbseAllGrades";
import { generateStructuredJson } from "@/lib/gemini";
import { dbRun, recalculateChapterMastery } from "@/lib/db";

interface DiagnosticQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  prerequisiteSkill: string;
}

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

    const prompt = `Create a 5-question diagnostic assessment for CBSE Class 10 ${found.subject.name}, Chapter ${found.chapter.number}: "${found.chapter.title}".
Key NCERT topics: ${found.chapter.keyTopics.join(", ")}.
Include:
- Q1 & Q2: Prerequisite foundational concepts (Class 8/9 bridge)
- Q3 & Q4: Core NCERT Class 10 concepts
- Q5: Application / Assertion-Reason style question
Each question must have 4 clear options, correctIndex (0-3), a crisp 2-line explanation, and the prerequisiteSkill name.`;

    const schema = {
      type: "object",
      properties: {
        questions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              question: { type: "string" },
              options: { type: "array", items: { type: "string" } },
              correctIndex: { type: "number" },
              explanation: { type: "string" },
              prerequisiteSkill: { type: "string" },
            },
            required: ["id", "question", "options", "correctIndex", "explanation", "prerequisiteSkill"],
          },
        },
      },
      required: ["questions"],
    };

    const data = await generateStructuredJson<{ questions: DiagnosticQuestion[] }>(
      prompt,
      schema
    );

    return NextResponse.json(data);
  } catch (err) {
    console.error("Diagnostic generation error:", err);
    return NextResponse.json(
      { error: "Failed to generate diagnostic." },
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
    const { subjectId, chapterId, questions, selectedAnswers } =
      (await req.json()) as {
        subjectId: string;
        chapterId: string;
        questions: DiagnosticQuestion[];
        selectedAnswers: number[];
      };

    const found = getSubjectAndChapter(subjectId, chapterId);
    if (!found) {
      return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
    }

    let correct = 0;
    const weakSkills: string[] = [];

    for (let idx = 0; idx < questions.length; idx++) {
      const q = questions[idx];
      if (selectedAnswers[idx] === q.correctIndex) {
        correct += 1;
      } else {
        weakSkills.push(q.prerequisiteSkill);
        await dbRun(
          `INSERT INTO spaced_repetition (student_id, subject_id, chapter_id, concept_title, prompt, answer)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            student.id,
            subjectId,
            chapterId,
            q.prerequisiteSkill,
            q.question,
            `${q.options[q.correctIndex]} — ${q.explanation}`,
          ]
        );
      }
    }

    const percentage = Math.round((correct / Math.max(1, questions.length)) * 100);

    await dbRun(
      `INSERT INTO chapter_progress (student_id, subject_id, chapter_id, diagnostic_score, status)
       VALUES (?, ?, ?, ?, 'in_progress')
       ON CONFLICT(student_id, subject_id, chapter_id)
       DO UPDATE SET diagnostic_score = excluded.diagnostic_score, updated_at = datetime('now')`,
      [student.id, subjectId, chapterId, percentage]
    );

    await dbRun(
      `INSERT INTO assessments (student_id, subject_id, chapter_id, assessment_type, title, score, max_score, percentage, competency_breakdown_json, details_json)
       VALUES (?, ?, ?, 'diagnostic', ?, ?, ?, ?, ?, ?)`,
      [
        student.id,
        subjectId,
        chapterId,
        `Diagnostic: ${found.chapter.title}`,
        correct,
        questions.length,
        percentage,
        JSON.stringify({ weakSkills }),
        JSON.stringify({ selectedAnswers, total: questions.length }),
      ]
    );

    await dbRun(
      `INSERT INTO study_logs (student_id, subject_id, chapter_id, activity_type, duration_minutes, notes)
       VALUES (?, ?, ?, 'diagnostic', 8, ?)`,
      [student.id, subjectId, chapterId, `Scored ${correct}/${questions.length} (${percentage}%)`]
    );

    await recalculateChapterMastery(student.id, subjectId, chapterId);

    return NextResponse.json({
      score: correct,
      maxScore: questions.length,
      percentage,
      weakSkills,
    });
  } catch (err) {
    console.error("Diagnostic submit error:", err);
    return NextResponse.json(
      { error: "Failed to save diagnostic." },
      { status: 500 }
    );
  }
}
