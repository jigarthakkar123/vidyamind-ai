import { NextResponse } from "next/server";
import { getCurrentStudent } from "@/lib/auth";
import { CBSE_CLASS_10_SUBJECTS } from "@/data/cbse10";
import { generateStructuredJson } from "@/lib/gemini";
import { dbRun } from "@/lib/db";

export interface MockMcq {
  id: string;
  section: "A";
  marks: 1;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface MockSubjective {
  id: string;
  section: "B" | "C" | "D" | "E";
  marks: number;
  question: string;
  keyValuePoints: string[];
}

export interface MockExamPaper {
  subjectId: string;
  subjectName: string;
  mode: "mini" | "full" | "board80";
  totalMarks: number;
  durationMinutes: number;
  mcqs: MockMcq[];
  subjective: MockSubjective[];
}

export async function POST(req: Request) {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { subjectId, mode = "mini" } = (await req.json()) as {
      subjectId: string;
      mode?: "mini" | "full" | "board80";
    };

    const subject = CBSE_CLASS_10_SUBJECTS.find((s) => s.id === subjectId);
    if (!subject) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 });
    }

    const chapterList = subject.chapters.map((c) => c.title).join(", ");
    const isBoard80 = mode === "board80";
    const isFull = mode === "full";
    const mcqCount = isBoard80 ? 20 : isFull ? 10 : 5;
    const subjSpec = isBoard80
      ? "5 Section B (2M each), 6 Section C (3M each), 4 Section D (5M each, include an internal 'OR' choice inside 2 of them), and 3 Section E Case-Based (4M each)"
      : isFull
      ? "2 Section B (2M each), 2 Section C (3M each), 2 Section D (5M each), and 2 Section E Case-Based (4M each)"
      : "1 Section B (2M), 1 Section C (3M), 1 Section D (5M), and 1 Section E Case-Based (4M)";

    const prompt = `Generate a CBSE Class 10 Board Exam Practice Paper for ${subject.name} (Code ${subject.code}) covering NCERT chapters: ${chapterList}.
Include:
1. mcqs: ${mcqCount} Section A questions (1 mark each, mix of conceptual MCQs and Assertion-Reason).
2. subjective: ${subjSpec}. For Section E, include a short 3-line real-world stimulus inside the question. Provide 2-4 official CBSE keyValuePoints for each subjective question.`;

    const schema = {
      type: "object",
      properties: {
        mcqs: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              question: { type: "string" },
              options: { type: "array", items: { type: "string" } },
              correctIndex: { type: "number" },
              explanation: { type: "string" },
            },
            required: ["id", "question", "options", "correctIndex", "explanation"],
          },
        },
        subjective: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              section: { type: "string", enum: ["B", "C", "D", "E"] },
              marks: { type: "number" },
              question: { type: "string" },
              keyValuePoints: { type: "array", items: { type: "string" } },
            },
            required: ["id", "section", "marks", "question", "keyValuePoints"],
          },
        },
      },
      required: ["mcqs", "subjective"],
    };

    const generated = await generateStructuredJson<{
      mcqs: Array<Omit<MockMcq, "section" | "marks">>;
      subjective: MockSubjective[];
    }>(prompt, schema);

    const mcqs: MockMcq[] = generated.mcqs.map((m) => ({
      ...m,
      section: "A",
      marks: 1,
    }));

    const totalMarks =
      mcqs.length + generated.subjective.reduce((acc, q) => acc + q.marks, 0);

    const paper: MockExamPaper = {
      subjectId: subject.id,
      subjectName: subject.name,
      mode,
      totalMarks,
      durationMinutes: isBoard80 ? 180 : isFull ? 90 : 25,
      mcqs,
      subjective: generated.subjective,
    };

    return NextResponse.json(paper);
  } catch (err) {
    console.error("Mock exam generation error:", err);
    return NextResponse.json(
      { error: "Failed to generate CBSE mock exam." },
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
    const { paper, mcqAnswers, subjectiveAnswers } = (await req.json()) as {
      paper: MockExamPaper;
      mcqAnswers: Record<string, number>;
      subjectiveAnswers: Record<string, string>;
    };

    let mcqScore = 0;
    paper.mcqs.forEach((m) => {
      if (mcqAnswers[m.id] === m.correctIndex) {
        mcqScore += 1;
      }
    });

    const subjPrompt = `You are a CBSE Class 10 Board Examiner grading Sections B–E of a ${paper.subjectName} Mock Exam.
Evaluate each subjective answer strictly against its keyValuePoints and max marks. If an answer is blank, award 0.
Questions & Student Answers:
${paper.subjective
  .map(
    (q) =>
      `ID: ${q.id} | Section ${q.section} (${q.marks} Marks)\nQ: ${q.question}\nValue Points: ${q.keyValuePoints.join("; ")}\nStudent Answer: ${subjectiveAnswers[q.id] || "[No answer provided]"}`
  )
  .join("\n\n")}`;

    const gradeSchema = {
      type: "object",
      properties: {
        evaluations: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              marksAwarded: { type: "number" },
              maxMarks: { type: "number" },
              feedback: { type: "string" },
            },
            required: ["id", "marksAwarded", "maxMarks", "feedback"],
          },
        },
        overallExaminerRemark: { type: "string" },
      },
      required: ["evaluations", "overallExaminerRemark"],
    };

    const graded = await generateStructuredJson<{
      evaluations: Array<{
        id: string;
        marksAwarded: number;
        maxMarks: number;
        feedback: string;
      }>;
      overallExaminerRemark: string;
    }>(subjPrompt, gradeSchema);

    const subjScore = graded.evaluations.reduce(
      (acc, e) => acc + Math.min(e.maxMarks, Math.max(0, e.marksAwarded)),
      0
    );
    const totalAwarded = Number((mcqScore + subjScore).toFixed(1));
    const percentage = Math.round(
      (totalAwarded / Math.max(1, paper.totalMarks)) * 100
    );

    await dbRun(
      `INSERT INTO assessments (student_id, subject_id, chapter_id, assessment_type, title, score, max_score, percentage, competency_breakdown_json, details_json)
       VALUES (?, ?, 'full-syllabus', 'mock_exam', ?, ?, ?, ?, ?, ?)`,
      [
        student.id,
        paper.subjectId,
        `CBSE ${paper.mode === "full" ? "Full" : paper.mode === "board80" ? "80-Mark" : "Mini"} Mock Exam: ${paper.subjectName}`,
        totalAwarded,
        paper.totalMarks,
        percentage,
        JSON.stringify({ mcqScore, subjScore }),
        JSON.stringify({ overallExaminerRemark: graded.overallExaminerRemark }),
      ]
    );

    await dbRun(
      `INSERT INTO study_logs (student_id, subject_id, chapter_id, activity_type, duration_minutes, notes)
       VALUES (?, ?, 'full-syllabus', 'mock_exam', ?, ?)`,
      [
        student.id,
        paper.subjectId,
        paper.durationMinutes,
        `Mock Exam ${totalAwarded}/${paper.totalMarks} (${percentage}%)`,
      ]
    );

    return NextResponse.json({
      mcqScore,
      mcqTotal: paper.mcqs.length,
      subjScore,
      totalAwarded,
      totalMarks: paper.totalMarks,
      percentage,
      evaluations: graded.evaluations,
      overallExaminerRemark: graded.overallExaminerRemark,
    });
  } catch (err) {
    console.error("Mock exam grade error:", err);
    return NextResponse.json(
      { error: "Failed to grade mock exam." },
      { status: 500 }
    );
  }
}
