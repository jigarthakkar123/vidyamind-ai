"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { AnalyticsCharts } from "@/components/AnalyticsCharts";
import { getDefaultAvatarSvgDataUrl } from "@/lib/avatar";
import { ArrowRight, FileBarChart2, AlertCircle, CheckCircle2, Flame, Trophy, Calendar } from "lucide-react";

interface ChapterProgress {
  mastery_percent: number;
  status: string;
  diagnostic_score: number | null;
  case_study_score: number | null;
  step_grader_score: number | null;
}

interface ChapterItem {
  id: string;
  number: string;
  title: string;
  unit: string;
  weightageMarks: number;
  competencyFocus: string;
  progress: ChapterProgress | null;
}

interface SubjectSummary {
  id: string;
  code: string;
  name: string;
  shortName: string;
  totalTheoryMarks: number;
  chapterCount: number;
  startedCount: number;
  masteredCount: number;
  needsRemedialCount: number;
  avgMastery: number;
  avgAssessmentScore: number | null;
  chapters: ChapterItem[];
}

interface ReportPayload {
  student: {
    id: number;
    name: string;
    first_name?: string;
    last_name?: string;
    avatar_url?: string;
    profile_completed?: number;
    email: string;
    phone?: string | null;
    school_name: string;
    roll_number: string;
    target_percentage: number;
    grade_level?: number;
  };
  overview: {
    totalChapters: number;
    totalMastered: number;
    overallMastery: number;
    totalAssessments: number;
    avgExamScore: number | null;
    totalStudyMinutes: number;
    masteryXp?: number;
    dailyStreak?: number;
    daysToBoardExam?: number;
    badges?: Array<{ id: string; label: string; earned: boolean }>;
  };
  subjectSummaries: SubjectSummary[];
  assessments: Array<{ title: string; percentage: number }>;
}

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<ReportPayload | null>(null);
  const [activeGrade, setActiveGrade] = useState<number>(10);
  const [activeSubjectId, setActiveSubjectId] = useState("mathematics");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/reports?grade=${activeGrade}`);
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as ReportPayload;
        setData(json);
        if (json.subjectSummaries.length > 0) {
          setActiveSubjectId((prev) =>
            json.subjectSummaries.some((s) => s.id === prev)
              ? prev
              : json.subjectSummaries[0].id
          );
        }
      }
      setLoading(false);
    }
    load();
  }, [router, activeGrade]);

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="mx-auto max-w-7xl px-6 py-16 text-sm text-[#52525B]">
          Loading Class 10 CBSE workspace...
        </div>
      </div>
    );
  }

  const activeSubject =
    data.subjectSummaries.find((s) => s.id === activeSubjectId) ??
    data.subjectSummaries[0];

  const avatarSrc =
    data.student.avatar_url ||
    getDefaultAvatarSvgDataUrl(
      data.student.phone || data.student.email,
      data.student.name
    );

  return (
    <div className="min-h-screen bg-white">
      <Navbar
        studentName={data.student.name}
        rollNumber={data.student.roll_number}
        targetPercentage={data.student.target_percentage}
        avatarUrl={avatarSrc}
      />

      <main className="mx-auto max-w-7xl px-6 py-8">
        {data.student.profile_completed === 0 && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-[#FF4F00] bg-[#FFF5F0] px-4 py-3 text-xs">
            <span className="font-medium text-[#111111]">
              Welcome! Set your <strong>First Name, Last Name, Standard (5–12)</strong>{" "}
              and optional <strong>AI/Photo Avatar</strong> to personalize your reports.
            </span>
            <Link
              href="/profile"
              className="bg-[#111111] px-3 py-1.5 font-semibold text-white hover:bg-[#FF4F00]"
            >
              Complete Profile →
            </Link>
          </div>
        )}

        {/* Editorial Header */}
        <div className="flex flex-col justify-between gap-6 border-b border-[#E4E4E7] pb-8 md:flex-row md:items-end">
          <div className="flex items-center gap-4">
            <Link href="/profile" className="shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={avatarSrc}
                alt={data.student.name}
                className="h-14 w-14 border border-[#111111] object-cover"
              />
            </Link>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-[#FF4F00]">
                Class {activeGrade} Board Command Center
              </div>
              <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#111111]">
                {data.student.name}
              </h1>
              <p className="mt-1 text-sm text-[#52525B]">
                {data.student.school_name} · NCERT + NEP 2020 Competency Curriculum
              </p>
            </div>
          </div>

          <Link
            href="/reports"
            className="inline-flex items-center gap-2 bg-[#111111] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#FF4F00]"
          >
            <FileBarChart2 className="h-4 w-4" />
            1-Click Full Progress Report
          </Link>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 border-b border-[#E4E4E7] md:grid-cols-4">
          <div className="border-r border-[#E4E4E7] py-6 pr-6">
            <div className="text-xs font-medium text-[#52525B]">Overall Mastery</div>
            <div className="mt-2 text-3xl font-bold text-[#111111] tabular-nums">
              {data.overview.overallMastery}%
            </div>
          </div>
          <div className="py-6 pl-6 md:border-r md:border-[#E4E4E7] md:pr-6">
            <div className="text-xs font-medium text-[#52525B]">Chapters Mastered</div>
            <div className="mt-2 text-3xl font-bold text-[#111111] tabular-nums">
              {data.overview.totalMastered}
              <span className="text-lg font-normal text-[#52525B]">
                /{data.overview.totalChapters}
              </span>
            </div>
          </div>
          <div className="border-t border-r border-[#E4E4E7] py-6 pr-6 md:border-t-0 md:pl-6">
            <div className="text-xs font-medium text-[#52525B]">Avg Assessment Score</div>
            <div className="mt-2 text-3xl font-bold text-[#FF4F00] tabular-nums">
              {data.overview.avgExamScore !== null
                ? `${data.overview.avgExamScore}%`
                : "—"}
            </div>
          </div>
          <div className="border-t border-[#E4E4E7] py-6 pl-6 md:border-t-0">
            <div className="text-xs font-medium text-[#52525B]">Assessments Logged</div>
            <div className="mt-2 text-3xl font-bold text-[#111111] tabular-nums">
              {data.overview.totalAssessments}
            </div>
          </div>
        </div>

        {/* Engagement Strip: Streak, Mastery XP, Board Countdown & Badges */}
        <div className="mt-6 grid gap-4 border border-[#111111] bg-[#F7F7F8] p-4 md:grid-cols-12">
          <div className="flex items-center gap-3 md:col-span-3">
            <Flame className="h-5 w-5 text-[#FF4F00]" />
            <div className="tabular-nums">
              <div className="text-[11px] font-semibold uppercase text-[#52525B]">
                Daily Study Streak
              </div>
              <div className="text-lg font-bold text-[#111111]">
                {data.overview.dailyStreak ?? 0} Days
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 md:col-span-3">
            <Trophy className="h-5 w-5 text-[#FF4F00]" />
            <div className="tabular-nums">
              <div className="text-[11px] font-semibold uppercase text-[#52525B]">
                Mastery XP
              </div>
              <div className="text-lg font-bold text-[#111111]">
                {data.overview.masteryXp ?? 0} XP
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 md:col-span-3">
            <Calendar className="h-5 w-5 text-[#FF4F00]" />
            <div className="tabular-nums">
              <div className="text-[11px] font-semibold uppercase text-[#52525B]">
                Board Readiness Countdown
              </div>
              <div className="text-lg font-bold text-[#111111]">
                {data.overview.daysToBoardExam ?? 0} Days
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 md:col-span-3">
            {(data.overview.badges || []).map((b) => (
              <span
                key={b.id}
                className={`border px-2 py-0.5 text-[10px] font-semibold ${
                  b.earned
                    ? "border-[#FF4F00] bg-[#FFF5F0] text-[#111111]"
                    : "border-[#E4E4E7] bg-white text-[#A1A1AA]"
                }`}
              >
                {b.label}
              </span>
            ))}
          </div>
        </div>

        {/* Graphical Analytics */}
        <div className="mt-6">
          <AnalyticsCharts
            subjects={data.subjectSummaries}
            assessments={data.assessments || []}
          />
        </div>

        {/* Class 5-12 Switcher */}
        <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-[#E4E4E7] pb-4">
          <span className="mr-2 text-xs font-semibold uppercase tracking-wider text-[#52525B]">
            CBSE Class:
          </span>
          {[5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
            <button
              key={g}
              onClick={() => setActiveGrade(g)}
              className={`border px-3 py-1 text-xs font-semibold tabular-nums transition-colors ${
                activeGrade === g
                  ? "border-[#FF4F00] bg-[#FF4F00] text-white"
                  : "border-[#E4E4E7] bg-white text-[#111111] hover:border-[#111111]"
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        {/* Subject Selector Tabs */}
        <div className="mt-8 flex flex-wrap gap-2 border-b border-[#E4E4E7] pb-4">
          {data.subjectSummaries.map((sub) => {
            const isActive = sub.id === activeSubject.id;
            return (
              <button
                key={sub.id}
                onClick={() => setActiveSubjectId(sub.id)}
                className={`border px-4 py-2 text-left transition-colors ${
                  isActive
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-[#E4E4E7] bg-[#F7F7F8] text-[#111111] hover:border-[#111111]"
                }`}
              >
                <div className="text-xs font-semibold tabular-nums">
                  {sub.shortName} ({sub.code})
                </div>
                <div
                  className={`mt-0.5 text-[11px] tabular-nums ${
                    isActive ? "text-zinc-300" : "text-[#52525B]"
                  }`}
                >
                  {sub.avgMastery}% Mastery · {sub.masteredCount}/{sub.chapterCount}
                </div>
              </button>
            );
          })}
        </div>

        {/* Chapter Table */}
        <div className="mt-6">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-lg font-bold text-[#111111]">
              {activeSubject.name} — NCERT Chapters
            </h2>
            <span className="text-xs font-medium text-[#52525B] tabular-nums">
              Theory Blueprint: {activeSubject.totalTheoryMarks} Marks
            </span>
          </div>

          <div className="border border-[#E4E4E7]">
            {activeSubject.chapters.map((ch, idx) => {
              const mastery = ch.progress?.mastery_percent ?? 0;
              const status = ch.progress?.status ?? "not_started";
              return (
                <div
                  key={ch.id}
                  className={`grid items-center gap-4 px-5 py-4 md:grid-cols-12 ${
                    idx !== 0 ? "border-t border-[#E4E4E7]" : ""
                  } hover:bg-[#F7F7F8]`}
                >
                  <div className="md:col-span-5">
                    <div className="flex items-baseline gap-3">
                      <span className="text-xs font-bold text-[#FF4F00] tabular-nums">
                        {ch.number}
                      </span>
                      <span className="text-sm font-semibold text-[#111111]">
                        {ch.title}
                      </span>
                    </div>
                    <div className="mt-1 pl-7 text-xs text-[#52525B]">
                      {ch.unit} · {ch.weightageMarks}M weightage · {ch.competencyFocus}
                    </div>
                  </div>

                  <div className="md:col-span-3">
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="text-[#52525B]">Mastery</span>
                      <span className="font-semibold text-[#111111]">{mastery}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full bg-[#E4E4E7]">
                      <div
                        className="h-1.5 bg-[#FF4F00] transition-all"
                        style={{ width: `${mastery}%` }}
                      />
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    {status === "mastered" ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mastered
                      </span>
                    ) : status === "needs_remedial" ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF4F00]">
                        <AlertCircle className="h-3.5 w-3.5" />
                        Needs Remedial
                      </span>
                    ) : status === "in_progress" ? (
                      <span className="text-xs font-medium text-[#111111]">
                        In Progress
                      </span>
                    ) : (
                      <span className="text-xs text-[#52525B]">Not Started</span>
                    )}
                  </div>

                  <div className="flex justify-end md:col-span-2">
                    <Link
                      href={`/study/${activeSubject.id}/${ch.id}`}
                      className="inline-flex items-center gap-1.5 border border-[#111111] px-3 py-1.5 text-xs font-semibold text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
                    >
                      Study Loop
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
