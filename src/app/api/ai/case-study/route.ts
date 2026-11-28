import { NextResponse } from "next/server";
import { getCurrentStudent } from "@/lib/auth";
import { getSubjectAndChapterAnyGrade as getSubjectAndChapter } from "@/data/cbseAllGrades";
import { generateStructuredJson } from "@/lib/gemini";
import { dbRun, recalculateChapterMastery } from "@/lib/db";

interface CaseStudySubQuestion {
  id: string;
  competencyTag: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface CaseStudyPayload {
  caseTitle: string;
  scenarioPassage: string;
  dataHighlight: string;
  subQuestions: CaseStudySubQuestion[];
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

    const prompt = `Create an unseen, NEP 2020 Competency-Based CBSE Class 10 Case Study for ${found.subject.name}, Chapter "${found.chapter.title}".
Competency Focus: ${found.chapter.competencyFocus}.
Topics: ${found.chapter.keyTopics.join(", ")}.
Requirements:
- A realistic Indian/global scenario passage (100-150 words) where the student CANNOT answer from rote memory without reading the data/situation.
- A crisp dataHighlight string (e.g., key measurements, experimental table summary, or economic figures).
- 4 linked subQuestions (each with 4 options, correctIndex 0-3, explanation, and competencyTag such as 'Data Interpretation', 'Formula Application', 'Assertion-Reason', 'Real-World Deduction').`;

    const schema = {
      type: "object",
      properties: {
        caseTitle: { type: "string" },
        scenarioPassage: { type: "string" },
        dataHighlight: { type: "string" },
        subQuestions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              competencyTag: { type: "string" },
              question: { type: "string" },
              options: { type: "array", items: { type: "string" } },
              correctIndex: { type: "number" },
              explanation: { type: "string" },
            },
            required: ["id", "competencyTag", "question", "options", "correctIndex", "explanation"],
          },
        },
      },
      required: ["caseTitle", "scenarioPassage", "dataHighlight", "subQuestions"],
    };

    const data = await generateStructuredJson<CaseStudyPayload>(prompt, schema);
    return NextResponse.json(data);
  } catch (err) {
    console.error("Case study error:", err);
    return NextResponse.json(
      { error: "Failed to generate case study." },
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
    const { subjectId, chapterId, caseStudy, selectedAnswers } =
      (await req.json()) as {
        subjectId: string;
        chapterId: string;
        caseStudy: CaseStudyPayload;
        selectedAnswers: number[];
      };

    const found = getSubjectAndChapter(subjectId, chapterId);
    if (!found) {
      return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
    }

    let correct = 0;
    const weakCompetencies: string[] = [];

    for (let idx = 0; idx < caseStudy.subQuestions.length; idx++) {
      const q = caseStudy.subQuestions[idx];
      if (selectedAnswers[idx] === q.correctIndex) {
        correct += 1;
      } else {
        weakCompetencies.push(q.competencyTag);
        await dbRun(
          `INSERT INTO spaced_repetition (student_id, subject_id, chapter_id, concept_title, prompt, answer)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            student.id,
            subjectId,
            chapterId,
            q.competencyTag,
            q.question,
            `${q.options[q.correctIndex]} — ${q.explanation}`,
          ]
        );
      }
    }

    const percentage = Math.round(
      (correct / Math.max(1, caseStudy.subQuestions.length)) * 100
    );

    await dbRun(
      `INSERT INTO chapter_progress (student_id, subject_id, chapter_id, case_study_score, status)
       VALUES (?, ?, ?, ?, 'in_progress')
       ON CONFLICT(student_id, subject_id, chapter_id)
       DO UPDATE SET case_study_score = excluded.case_study_score, updated_at = datetime('now')`,
      [student.id, subjectId, chapterId, percentage]
    );

    await dbRun(
      `INSERT INTO assessments (student_id, subject_id, chapter_id, assessment_type, title, score, max_score, percentage, competency_breakdown_json, details_json)
       VALUES (?, ?, ?, 'case_study', ?, ?, ?, ?, ?, ?)`,
      [
        student.id,
        subjectId,
        chapterId,
        `Case Study: ${caseStudy.caseTitle}`,
        correct,
        caseStudy.subQuestions.length,
        percentage,
        JSON.stringify({ weakCompetencies }),
        JSON.stringify({ selectedAnswers }),
      ]
    );

    await dbRun(
      `INSERT INTO study_logs (student_id, subject_id, chapter_id, activity_type, duration_minutes, notes)
       VALUES (?, ?, ?, 'case_study', 12, ?)`,
      [student.id, subjectId, chapterId, `${caseStudy.caseTitle}: ${correct}/${caseStudy.subQuestions.length}`]
    );

    await recalculateChapterMastery(student.id, subjectId, chapterId);

    return NextResponse.json({
      score: correct,
      maxScore: caseStudy.subQuestions.length,
      percentage,
      weakCompetencies,
      needsRemedial: percentage < 75,
    });
  } catch (err) {
    console.error("Case study submit error:", err);
    return NextResponse.json(
      { error: "Failed to grade case study." },
      { status: 500 }
    );
  }
}
