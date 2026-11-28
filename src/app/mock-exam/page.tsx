"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { CBSE_CLASS_10_SUBJECTS } from "@/data/cbse10";
import { Clock, FileCheck2, Sparkles } from "lucide-react";

interface MockPaper {
  subjectId: string;
  subjectName: string;
  mode: "mini" | "full";
  totalMarks: number;
  durationMinutes: number;
  mcqs: Array<{
    id: string;
    section: "A";
    marks: 1;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
  subjective: Array<{
    id: string;
    section: "B" | "C" | "D" | "E";
    marks: number;
    question: string;
    keyValuePoints: string[];
  }>;
}

interface MockResult {
  mcqScore: number;
  mcqTotal: number;
  subjScore: number;
  totalAwarded: number;
  totalMarks: number;
  percentage: number;
  evaluations: Array<{
    id: string;
    marksAwarded: number;
    maxMarks: number;
    feedback: string;
  }>;
  overallExaminerRemark: string;
}

export default function MockExamPage() {
  const router = useRouter();
  const [student, setStudent] = useState<{
    name: string;
    roll_number: string;
    target_percentage: number;
  } | null>(null);
  const [subjectId, setSubjectId] = useState("mathematics");
  const [mode, setMode] = useState<"mini" | "full" | "board80">("mini");
  const [paper, setPaper] = useState<MockPaper | null>(null);
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [subjAnswers, setSubjAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<MockResult | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => {
        if (r.status === 401) {
          router.push("/login");
          return null;
        }
        return r.json();
      })
      .then((d) => {
        if (d?.student) setStudent(d.student);
      });
  }, [router]);

  useEffect(() => {
    if (!paper || result || secondsLeft <= 0) return;
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [paper, result, secondsLeft]);

  async function startExam() {
    setLoading(true);
    setError("");
    setResult(null);
    setMcqAnswers({});
    setSubjAnswers({});
    try {
      const res = await fetch("/api/ai/mock-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId, mode }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setPaper(json);
      setSecondsLeft(json.durationMinutes * 60);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate mock exam.");
    } finally {
      setLoading(false);
    }
  }

  async function submitExam() {
    if (!paper) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/ai/mock-exam", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paper,
          mcqAnswers,
          subjectiveAnswers: subjAnswers,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setResult(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not grade mock exam.");
    } finally {
      setLoading(false);
    }
  }

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="min-h-screen bg-white">
      <Navbar
        studentName={student?.name}
        rollNumber={student?.roll_number}
        targetPercentage={student?.target_percentage}
      />

      <main className="mx-auto max-w-5xl px-6 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E4E7] pb-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#FF4F00]">
              CBSE Board Exam Simulator (Sections A–E)
            </div>
            <h1 className="mt-2 text-2xl font-bold text-[#111111]">
              Timed Board Practice Paper
            </h1>
            <p className="mt-1 text-xs text-[#52525B]">
              Auto-grades Section A MCQs and step-marks Sections B–E against CBSE
              value points.
            </p>
          </div>

          {paper && !result && (
            <div className="flex items-center gap-2 border border-[#111111] bg-[#F7F7F8] px-4 py-2 text-sm font-bold tabular-nums">
              <Clock className="h-4 w-4 text-[#FF4F00]" />
              {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
            </div>
          )}
        </div>

        {/* Exam Setup */}
        <div className="mt-6 grid gap-4 border border-[#E4E4E7] bg-[#F7F7F8] p-5 md:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[#52525B]">
              Subject
            </label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="mt-1 w-full border border-[#E4E4E7] bg-white px-3 py-2 text-xs font-semibold"
            >
              {CBSE_CLASS_10_SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#52525B]">
              Paper Format
            </label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as "mini" | "full" | "board80")}
              className="mt-1 w-full border border-[#E4E4E7] bg-white px-3 py-2 text-xs font-semibold"
            >
              <option value="mini">Mini Board Paper (25 min · Sections A–E)</option>
              <option value="full">Extended Board Paper (90 min · Sections A–E)</option>
              <option value="board80">Full 80-Mark CBSE Board Paper (3 hr · 38 Qs)</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={startExam}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF4F00] disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {loading ? "Preparing Paper..." : "Generate Board Paper"}
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 border border-[#FF4F00] bg-[#FFF5F0] px-4 py-2 text-xs font-medium">
            {error}
          </div>
        )}

        {paper && (
          <div className="mt-8 space-y-8">
            {/* Section A */}
            <section className="space-y-4">
              <h2 className="border-b border-[#111111] pb-2 text-sm font-bold uppercase tracking-wider">
                Section A · Objective &amp; Assertion-Reason (1 Mark Each)
              </h2>
              {paper.mcqs.map((m, idx) => (
                <div key={m.id} className="border border-[#E4E4E7] p-4">
                  <p className="text-sm font-semibold text-[#111111]">
                    <span className="mr-2 text-[#FF4F00] tabular-nums">
                      A{idx + 1}.
                    </span>
                    {m.question}
                  </p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {m.options.map((opt, oIdx) => (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() =>
                          setMcqAnswers((prev) => ({ ...prev, [m.id]: oIdx }))
                        }
                        className={`border px-3 py-2 text-left text-xs ${
                          mcqAnswers[m.id] === oIdx
                            ? "border-[#FF4F00] bg-[#FFF5F0] font-semibold"
                            : "border-[#E4E4E7] hover:border-[#111111]"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {result && (
                    <div className="mt-2 text-xs text-[#52525B]">
                      <strong className="text-[#111111]">
                        Correct: {m.options[m.correctIndex]}
                      </strong>{" "}
                      — {m.explanation}
                    </div>
                  )}
                </div>
              ))}
            </section>

            {/* Sections B - E */}
            <section className="space-y-4">
              <h2 className="border-b border-[#111111] pb-2 text-sm font-bold uppercase tracking-wider">
                Sections B–E · Short, Long &amp; Case-Based Questions
              </h2>
              {paper.subjective.map((q, idx) => {
                const evalItem = result?.evaluations.find((e) => e.id === q.id);
                return (
                  <div key={q.id} className="border border-[#E4E4E7] p-4">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-[#FF4F00]">
                        Section {q.section} · Q{idx + 1}
                      </span>
                      <span className="tabular-nums">{q.marks} Marks</span>
                    </div>
                    <p className="mt-2 text-sm font-semibold text-[#111111]">
                      {q.question}
                    </p>
                    <textarea
                      rows={4}
                      value={subjAnswers[q.id] || ""}
                      onChange={(e) =>
                        setSubjAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      placeholder="Write step-by-step CBSE answer..."
                      className="mt-3 w-full border border-[#E4E4E7] p-3 text-xs focus:border-[#111111] focus:outline-none"
                    />
                    {evalItem && (
                      <div className="mt-3 border-l-2 border-[#FF4F00] bg-[#F7F7F8] p-3 text-xs">
                        <div className="font-bold text-[#111111] tabular-nums">
                          Awarded: {evalItem.marksAwarded} / {evalItem.maxMarks} Marks
                        </div>
                        <div className="mt-1 text-[#52525B]">{evalItem.feedback}</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </section>

            {!result ? (
              <button
                onClick={submitExam}
                disabled={loading}
                className="inline-flex items-center gap-2 bg-[#FF4F00] px-6 py-3 text-sm font-semibold text-white hover:bg-[#111111] disabled:opacity-50"
              >
                <FileCheck2 className="h-4 w-4" />
                {loading ? "Grading Full Paper..." : "Submit & Grade Board Paper"}
              </button>
            ) : (
              <div className="border border-[#111111] bg-[#F7F7F8] p-6">
                <div className="text-xs font-bold uppercase text-[#FF4F00]">
                  CBSE Mock Board Result Saved
                </div>
                <div className="mt-1 text-2xl font-bold tabular-nums">
                  Total Score: {result.totalAwarded} / {result.totalMarks} (
                  {result.percentage}%)
                </div>
                <p className="mt-2 text-xs text-[#52525B]">
                  Section A: {result.mcqScore}/{result.mcqTotal} · Sections B–E:{" "}
                  {result.subjScore} Marks · {result.overallExaminerRemark}
                </p>
                <Link
                  href="/reports"
                  className="mt-4 inline-block bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF4F00]"
                >
                  Open Updated 1-Click Report →
                </Link>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
