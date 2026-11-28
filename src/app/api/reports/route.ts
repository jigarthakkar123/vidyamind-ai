import { NextResponse } from "next/server";
import { getCurrentStudent } from "@/lib/auth";
import { dbAll } from "@/lib/db";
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

  const progressRows = await dbAll<{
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
  }>("SELECT * FROM chapter_progress WHERE student_id = ?", [student.id]);

  const assessments = await dbAll<{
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
  }>(
    "SELECT * FROM assessments WHERE student_id = ? ORDER BY created_at DESC LIMIT 50",
    [student.id]
  );

  const studyLogs = await dbAll<{
    id: number;
    subject_id: string;
    chapter_id: string;
    activity_type: string;
    duration_minutes: number;
    notes: string;
    created_at: string;
  }>(
    "SELECT * FROM study_logs WHERE student_id = ? ORDER BY created_at DESC LIMIT 40",
    [student.id]
  );

  const spacedQueue = await dbAll(
    "SELECT * FROM spaced_repetition WHERE student_id = ? ORDER BY created_at DESC LIMIT 20",
    [student.id]
  );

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

  // Compute Mastery XP & Daily Study Streak from real logs/assessments
  const masteryXp =
    totalMastered * 50 + assessments.length * 25 + studyLogs.length * 10;

  const activeDaysSet = new Set<string>();
  studyLogs.forEach((l) => {
    activeDaysSet.add(new Date(l.created_at).toISOString().slice(0, 10));
  });
  assessments.forEach((a) => {
    activeDaysSet.add(new Date(a.created_at).toISOString().slice(0, 10));
  });

  let dailyStreak = 0;
  const cursor = new Date();
  for (let i = 0; i < 60; i++) {
    const key = cursor.toISOString().slice(0, 10);
    if (activeDaysSet.has(key)) {
      dailyStreak += 1;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    } else if (i === 0) {
      // Allow streak to continue if studied yesterday but not yet today
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    } else {
      break;
    }
  }

  // Days to CBSE Board Exam cycle (Feb 15 of next upcoming exam year)
  const now = new Date();
  let boardYear = now.getUTCFullYear();
  const feb15ThisYear = new Date(Date.UTC(boardYear, 1, 15));
  if (now > feb15ThisYear) boardYear += 1;
  const nextBoardDate = new Date(Date.UTC(boardYear, 1, 15));
  const daysToBoardExam = Math.max(
    0,
    Math.ceil((nextBoardDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  );

  const badges: Array<{ id: string; label: string; earned: boolean }> = [
    { id: "first-step", label: "First Assessment", earned: assessments.length >= 1 },
    { id: "chapter-master", label: "Chapter Master", earned: totalMastered >= 1 },
    { id: "case-solver", label: "NEP Case Solver", earned: assessments.some((a) => a.assessment_type === "case_study") },
    { id: "mock-warrior", label: "Board Mock Ready", earned: assessments.some((a) => a.assessment_type === "mock_exam") },
    { id: "streak-3", label: "3-Day Streak", earned: dailyStreak >= 3 },
  ];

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
      masteryXp,
      dailyStreak,
      daysToBoardExam,
      badges,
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
    const progressRows = await dbAll(
      "SELECT * FROM chapter_progress WHERE student_id = ?",
      [student.id]
    );
    const recentAssessments = await dbAll(
      "SELECT subject_id, chapter_id, assessment_type, title, percentage FROM assessments WHERE student_id = ? ORDER BY created_at DESC LIMIT 15",
      [student.id]
    );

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
