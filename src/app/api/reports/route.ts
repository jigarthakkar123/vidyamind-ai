import { NextResponse } from "next/server";
import { getCurrentStudent } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getSubjectsForGrade } from "@/data/cbseAllGrades";
import { generateStructuredJson } from "@/lib/gemini";

export async function GET(req: Request) {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const gradeParam = Number(url.searchParams.get("grade"));
  const activeGrade =
    gradeParam >= 5 && gradeParam <= 12 ? gradeParam : student.grade_level || 10;
  const gradeSubjects = getSubjectsForGrade(activeGrade);

  const db = getDb();

  const progressRows = db
    .prepare("SELECT * FROM chapter_progress WHERE student_id = ?")
    .all(student.id) as Array<{
    subject_id: string;
    chapter_id: string;
    diagnostic_score: number | null;
    interactive_done: number;
    case_study_score: number | null;
    step_grader_score: number | null;
    remedial_done: number;
    mastery_percent: number;
    status: string;
    updated_at: string;
  }>;

  const assessments = db
    .prepare(
      "SELECT * FROM assessments WHERE student_id = ? ORDER BY created_at DESC LIMIT 50"
    )
    .all(student.id) as Array<{
    id: number;
    subject_id: string;
    chapter_id: string;
    assessment_type: string;
    title: string;
    score: number;
    max_score: number;
    percentage: number;
    competency_breakdown_json: string;
    created_at: string;
  }>;

  const studyLogs = db
    .prepare(
      "SELECT * FROM study_logs WHERE student_id = ? ORDER BY created_at DESC LIMIT 40"
    )
    .all(student.id) as Array<{
    id: number;
    subject_id: string;
    chapter_id: string;
    activity_type: string;
    duration_minutes: number;
    notes: string;
    created_at: string;
  }>;

  const spacedQueue = db
    .prepare(
      "SELECT * FROM spaced_repetition WHERE student_id = ? ORDER BY created_at DESC LIMIT 20"
    )
    .all(student.id);

  const progressMap = new Map(
    progressRows.map((r) => [`${r.subject_id}:${r.chapter_id}`, r])
  );

  const subjectSummaries = gradeSubjects.map((sub) => {
    const chapterCount = sub.chapters.length;
    let totalMastery = 0;
    let masteredCount = 0;
    let needsRemedialCount = 0;
    let startedCount = 0;

    const chapters = sub.chapters.map((ch) => {
      const p = progressMap.get(`${sub.id}:${ch.id}`);
      const mastery = p?.mastery_percent ?? 0;
      const status = p?.status ?? "not_started";
      totalMastery += mastery;
      if (status === "mastered") masteredCount += 1;
      if (status === "needs_remedial") needsRemedialCount += 1;
      if (status !== "not_started") startedCount += 1;

      return {
        ...ch,
        progress: p ?? null,
      };
    });

    const avgMastery = chapterCount > 0 ? Math.round(totalMastery / chapterCount) : 0;
    const subAssessments = assessments.filter((a) => a.subject_id === sub.id);
    const avgAssessmentScore =
      subAssessments.length > 0
        ? Math.round(
            subAssessments.reduce((acc, a) => acc + a.percentage, 0) /
              subAssessments.length
          )
        : null;

    return {
      id: sub.id,
      code: sub.code,
      name: sub.name,
      shortName: sub.shortName,
      totalTheoryMarks: sub.totalTheoryMarks,
      chapterCount,
      startedCount,
      masteredCount,
      needsRemedialCount,
      avgMastery,
      avgAssessmentScore,
      chapters,
    };
  });

  const totalChapters = gradeSubjects.reduce(
    (acc, s) => acc + s.chapters.length,
    0
  );
  const totalMastered = subjectSummaries.reduce((a, s) => a + s.masteredCount, 0);
  const overallMastery = Math.round(
    subjectSummaries.reduce((a, s) => a + s.avgMastery, 0) /
      Math.max(1, subjectSummaries.length)
  );
  const totalStudyMinutes = studyLogs.reduce((a, l) => a + l.duration_minutes, 0);
  const avgExamScore =
    assessments.length > 0
      ? Math.round(
          assessments.reduce((a, x) => a + x.percentage, 0) / assessments.length
        )
      : null;

  return NextResponse.json({
    student,
    activeGrade,
    overview: {
      totalChapters,
      totalMastered,
      overallMastery,
      totalAssessments: assessments.length,
      avgExamScore,
      totalStudyMinutes,
    },
    subjectSummaries,
    assessments,
    studyLogs,
    spacedQueue,
  });
}

export async function POST() {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const db = getDb();
    const progressRows = db
      .prepare("SELECT * FROM chapter_progress WHERE student_id = ?")
      .all(student.id);
    const recentAssessments = db
      .prepare(
        "SELECT subject_id, chapter_id, assessment_type, title, percentage FROM assessments WHERE student_id = ? ORDER BY created_at DESC LIMIT 15"
      )
      .all(student.id);

    const prompt = `Analyze this CBSE Class 10 student's real study telemetry and create a sharp, actionable 7-Day Board Score Boost Plan.
Student: ${student.name}, Target Board %: ${student.target_percentage}%.
Chapter Progress Records: ${JSON.stringify(progressRows)}
Recent Assessments: ${JSON.stringify(recentAssessments)}

If records are sparse, build a high-impact starter 7-day CBSE Class 10 plan prioritizing high-weightage chapters (Quadratic Equations, Light, Life Processes, Nationalism in India, Trigonometry).`;

    const schema = {
      type: "object",
      properties: {
        readinessVerdict: { type: "string" },
        priorityWeakAreas: { type: "array", items: { type: "string" } },
        sevenDayPlan: {
          type: "array",
          items: {
            type: "object",
            properties: {
              day: { type: "string" },
              subject: { type: "string" },
              task: { type: "string" },
              goal: { type: "string" },
            },
            required: ["day", "subject", "task", "goal"],
          },
        },
      },
      required: ["readinessVerdict", "priorityWeakAreas", "sevenDayPlan"],
    };

    const plan = await generateStructuredJson(prompt, schema);
    return NextResponse.json(plan);
  } catch (err) {
    console.error("Study plan generation error:", err);
    return NextResponse.json(
      { error: "Failed to generate AI study plan." },
      { status: 500 }
    );
  }
}
