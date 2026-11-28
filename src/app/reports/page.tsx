"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { AnalyticsCharts } from "@/components/AnalyticsCharts";
import {
  Printer,
  Download,
  Sparkles,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Send,
} from "lucide-react";

interface AssessmentRecord {
  id: number;
  subject_id: string;
  chapter_id: string;
  assessment_type: string;
  title: string;
  score: number;
  max_score: number;
  percentage: number;
  created_at: string;
}

interface StudyLogRecord {
  id: number;
  subject_id: string;
  chapter_id: string;
  activity_type: string;
  duration_minutes: number;
  notes: string;
  created_at: string;
}

interface SpacedItem {
  id: number;
  subject_id: string;
  concept_title: string;
  prompt: string;
  answer: string;
}

interface ReportData {
  student: {
    name: string;
    email: string;
    school_name: string;
    roll_number: string;
    target_percentage: number;
  };
  overview: {
    totalChapters: number;
    totalMastered: number;
    overallMastery: number;
    totalAssessments: number;
    avgExamScore: number | null;
    totalStudyMinutes: number;
  };
  subjectSummaries: Array<{
    id: string;
    code: string;
    name: string;
    chapterCount: number;
    masteredCount: number;
    needsRemedialCount: number;
    avgMastery: number;
    avgAssessmentScore: number | null;
    chapters: Array<{
      id: string;
      number: string;
      title: string;
      weightageMarks: number;
      progress: {
        diagnostic_score: number | null;
        case_study_score: number | null;
        step_grader_score: number | null;
        mastery_percent: number;
        status: string;
      } | null;
    }>;
  }>;
  assessments: AssessmentRecord[];
  studyLogs: StudyLogRecord[];
  spacedQueue: SpacedItem[];
}

interface AiStudyPlan {
  readinessVerdict: string;
  priorityWeakAreas: string[];
  sevenDayPlan: Array<{
    day: string;
    subject: string;
    task: string;
    goal: string;
  }>;
}

export default function ReportsPage() {
  const router = useRouter();
  const [data, setData] = useState<ReportData | null>(null);
  const [aiPlan, setAiPlan] = useState<AiStudyPlan | null>(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [parentReport, setParentReport] = useState<{
    textMessage: string;
    whatsappUrl: string;
    mailtoUrl: string;
    emailSent: boolean;
  } | null>(null);
  const [parentLoading, setParentLoading] = useState(false);

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/reports");
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (res.ok) {
        setData(await res.json());
      }
    }
    load();
  }, [router]);

  async function buildParentReport() {
    setParentLoading(true);
    try {
      const res = await fetch("/api/parent-report", { method: "POST" });
      if (res.ok) {
        setParentReport(await res.json());
      }
    } finally {
      setParentLoading(false);
    }
  }

  async function generateAiPlan() {
    setPlanLoading(true);
    try {
      const res = await fetch("/api/reports", { method: "POST" });
      if (res.ok) {
        setAiPlan(await res.json());
      }
    } finally {
      setPlanLoading(false);
    }
  }

  function downloadCsv() {
    if (!data) return;
    const rows = [
      ["Subject", "Chapter", "Diagnostic %", "Case Study %", "CBSE Step-Grader %", "Mastery %", "Status"],
    ];
    for (const sub of data.subjectSummaries) {
      for (const ch of sub.chapters) {
        rows.push([
          sub.name,
          `${ch.number} ${ch.title}`,
          ch.progress?.diagnostic_score?.toString() ?? "",
          ch.progress?.case_study_score?.toString() ?? "",
          ch.progress?.step_grader_score?.toString() ?? "",
          (ch.progress?.mastery_percent ?? 0).toString(),
          ch.progress?.status ?? "not_started",
        ]);
      }
    }
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `CBSE-Class10-Report-${data.student.roll_number}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="mx-auto max-w-7xl px-6 py-16 text-sm text-[#52525B]">
          Compiling student progress dossier...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar
        studentName={data.student.name}
        rollNumber={data.student.roll_number}
        targetPercentage={data.student.target_percentage}
      />

      <main className="mx-auto max-w-7xl px-6 py-8">
        {/* Top Action Bar */}
        <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E4E7] pb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#52525B] hover:text-[#111111]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Curriculum
          </Link>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={buildParentReport}
              disabled={parentLoading}
              className="inline-flex items-center gap-2 border border-[#FF4F00] bg-[#FFF5F0] px-4 py-2 text-xs font-semibold text-[#111111] hover:bg-[#FF4F00] hover:text-white disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {parentLoading ? "Preparing..." : "Send Parent Report (WhatsApp / Email)"}
            </button>
            <button
              onClick={generateAiPlan}
              disabled={planLoading}
              className="inline-flex items-center gap-2 border border-[#111111] bg-white px-4 py-2 text-xs font-semibold text-[#111111] hover:bg-[#F7F7F8] disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4 text-[#FF4F00]" />
              {planLoading ? "Analyzing Telemetry..." : "1-Click AI 7-Day Study Plan"}
            </button>
            <button
              onClick={downloadCsv}
              className="inline-flex items-center gap-2 border border-[#E4E4E7] bg-[#F7F7F8] px-4 py-2 text-xs font-semibold text-[#111111] hover:border-[#111111]"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF4F00]"
            >
              <Printer className="h-4 w-4" />
              Print / Save PDF Dossier
            </button>
          </div>
        </div>

        {parentReport && (
          <section className="no-print mb-6 border border-[#FF4F00] bg-[#FFF9F6] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] pb-3">
              <div className="text-xs font-bold uppercase text-[#FF4F00]">
                Weekly Parent Summary Ready
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={parentReport.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#FF4F00]"
                >
                  Send via WhatsApp →
                </a>
                <a
                  href={parentReport.mailtoUrl}
                  className="border border-[#111111] bg-white px-3 py-1.5 text-xs font-semibold text-[#111111] hover:bg-[#F7F7F8]"
                >
                  Open in Email App
                </a>
              </div>
            </div>
            <pre className="mt-3 whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#111111]">
              {parentReport.textMessage}
            </pre>
            {parentReport.emailSent && (
              <div className="mt-2 text-xs font-semibold text-emerald-700">
                Email also dispatched automatically to parent&apos;s email!
              </div>
            )}
          </section>
        )}

        {/* Printable Dossier Header */}
        <div className="border border-[#111111] p-6">
          <div className="flex flex-col justify-between gap-4 border-b border-[#E4E4E7] pb-5 md:flex-row md:items-end">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-[#FF4F00]">
                CBSE Class 10 Official Student Progress Dossier
              </div>
              <h1 className="mt-1 text-2xl font-bold text-[#111111]">
                {data.student.name}
              </h1>
              <p className="text-xs text-[#52525B]">
                {data.student.school_name} · Roll No: {data.student.roll_number} ·{" "}
                {data.student.email}
              </p>
            </div>
            <div className="text-left md:text-right tabular-nums">
              <div className="text-xs text-[#52525B]">Target Board Score</div>
              <div className="text-2xl font-bold text-[#111111]">
                {data.student.target_percentage}%
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4 tabular-nums">
            <div>
              <div className="text-xs text-[#52525B]">Overall Syllabus Mastery</div>
              <div className="mt-1 text-2xl font-bold">{data.overview.overallMastery}%</div>
            </div>
            <div>
              <div className="text-xs text-[#52525B]">Chapters Mastered</div>
              <div className="mt-1 text-2xl font-bold">
                {data.overview.totalMastered}/{data.overview.totalChapters}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#52525B]">Avg Assessment Score</div>
              <div className="mt-1 text-2xl font-bold text-[#FF4F00]">
                {data.overview.avgExamScore !== null ? `${data.overview.avgExamScore}%` : "—"}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#52525B]">Logged Study Time</div>
              <div className="mt-1 text-2xl font-bold">{data.overview.totalStudyMinutes} min</div>
            </div>
          </div>
        </div>

        {/* AI 7-Day Boost Plan (if generated) */}
        {aiPlan && (
          <section className="mt-8 border border-[#FF4F00] bg-[#FFF9F6] p-6 print-break-inside-avoid">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#FF4F00]">
              Gemini AI Board Readiness Analysis &amp; 7-Day Plan
            </div>
            <p className="mt-2 text-sm font-medium text-[#111111]">
              {aiPlan.readinessVerdict}
            </p>
            {aiPlan.priorityWeakAreas.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {aiPlan.priorityWeakAreas.map((area) => (
                  <span
                    key={area}
                    className="border border-[#FF4F00] bg-white px-2.5 py-1 text-xs font-medium text-[#111111]"
                  >
                    {area}
                  </span>
                ))}
              </div>
            )}
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {aiPlan.sevenDayPlan.map((item) => (
                <div key={item.day} className="border border-[#E4E4E7] bg-white p-3.5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#FF4F00]">
                    <span>{item.day}</span>
                    <span className="text-[#111111]">{item.subject}</span>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[#111111]">
                    {item.task}
                  </div>
                  <div className="mt-1 text-xs text-[#52525B]">Goal: {item.goal}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Subject-wise Mastery Matrix */}
        <section className="mt-8 print-break-inside-avoid">
          <div className="mb-6">
            <AnalyticsCharts
              subjects={data.subjectSummaries.map((s) => ({
                shortName: s.name.split(" ")[0],
                avgMastery: s.avgMastery,
                avgAssessmentScore: s.avgAssessmentScore,
              }))}
              assessments={data.assessments}
            />
          </div>
          <h2 className="mb-3 text-base font-bold text-[#111111]">
            Subject-Wise CBSE Readiness Matrix
          </h2>
          <div className="overflow-x-auto border border-[#E4E4E7]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E4E4E7] bg-[#F7F7F8] text-[#52525B]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Subject</th>
                  <th className="px-4 py-3 font-semibold">Code</th>
                  <th className="px-4 py-3 font-semibold">Mastered</th>
                  <th className="px-4 py-3 font-semibold">Needs Remedial</th>
                  <th className="px-4 py-3 font-semibold">Avg Exam %</th>
                  <th className="px-4 py-3 font-semibold">Overall Mastery</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7] tabular-nums">
                {data.subjectSummaries.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-semibold text-[#111111]">{s.name}</td>
                    <td className="px-4 py-3 text-[#52525B]">{s.code}</td>
                    <td className="px-4 py-3">
                      {s.masteredCount}/{s.chapterCount}
                    </td>
                    <td className="px-4 py-3 text-[#FF4F00]">{s.needsRemedialCount}</td>
                    <td className="px-4 py-3">
                      {s.avgAssessmentScore !== null ? `${s.avgAssessmentScore}%` : "—"}
                    </td>
                    <td className="px-4 py-3 font-bold">{s.avgMastery}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Assessment History */}
        <section className="mt-8 print-break-inside-avoid">
          <h2 className="mb-3 text-base font-bold text-[#111111]">
            Complete Exam &amp; Assessment History
          </h2>
          {data.assessments.length === 0 ? (
            <div className="border border-[#E4E4E7] bg-[#F7F7F8] p-6 text-xs text-[#52525B]">
              No assessments logged yet. Open any chapter&apos;s Study Loop to run a Diagnostic, Case Study, or CBSE Step-Grader exam.
            </div>
          ) : (
            <div className="overflow-x-auto border border-[#E4E4E7]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E4E4E7] bg-[#F7F7F8] text-[#52525B]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Type</th>
                    <th className="px-4 py-3 font-semibold">Assessment Title</th>
                    <th className="px-4 py-3 font-semibold">Score</th>
                    <th className="px-4 py-3 font-semibold">Percentage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4E7] tabular-nums">
                  {data.assessments.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3 text-[#52525B]">
                        {new Date(a.created_at).toISOString().slice(0, 16).replace("T", " ")}
                      </td>
                      <td className="px-4 py-3 uppercase text-[#52525B]">
                        {a.assessment_type.replace("_", " ")}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#111111]">{a.title}</td>
                      <td className="px-4 py-3">
                        {a.score} / {a.max_score}
                      </td>
                      <td className="px-4 py-3 font-bold">
                        {a.percentage >= 80 ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {a.percentage}%
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#FF4F00]">
                            <AlertCircle className="h-3.5 w-3.5" />
                            {a.percentage}%
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Spaced Repetition Weak-Concept Queue */}
        {data.spacedQueue.length > 0 && (
          <section className="mt-8 print-break-inside-avoid">
            <h2 className="mb-3 text-base font-bold text-[#111111]">
              Spaced Repetition Queue (Auto-Captured Mistakes)
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              {data.spacedQueue.map((item) => (
                <div key={item.id} className="border border-[#E4E4E7] p-4">
                  <div className="text-[11px] font-semibold uppercase text-[#FF4F00]">
                    {item.concept_title}
                  </div>
                  <div className="mt-1 text-xs font-semibold text-[#111111]">
                    {item.prompt}
                  </div>
                  <div className="mt-2 border-t border-[#E4E4E7] pt-2 text-xs text-[#52525B]">
                    {item.answer}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
