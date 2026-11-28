"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { InteractiveLab } from "@/components/InteractiveLab";
import { getSubjectAndChapterAnyGrade } from "@/data/cbseAllGrades";
import {
  ArrowLeft,
  CheckCircle2,
  Send,
  Sparkles,
  Upload,
  RotateCcw,
} from "lucide-react";

type Stage = "diagnostic" | "interactive" | "case_study" | "step_grader" | "remedial";

interface DiagnosticQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  prerequisiteSkill: string;
}

interface StudyAids {
  summary: string[];
  mindMapNodes: Array<{ branchTitle: string; subPoints: string[] }>;
  flashcards: Array<{ front: string; back: string }>;
  formulasOrRules: Array<{ title: string; expression: string; usageTip: string }>;
}

interface CaseStudy {
  caseTitle: string;
  scenarioPassage: string;
  dataHighlight: string;
  subQuestions: Array<{
    id: string;
    competencyTag: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

interface GradeResult {
  totalAwarded: number;
  maxMarks: number;
  percentage: number;
  recognizedAnswer: string;
  stepBreakdown: Array<{
    stepNumber: number;
    criterion: string;
    marksAwarded: number;
    maxMarks: number;
    feedback: string;
    status: "full" | "partial" | "missing";
  }>;
  missingValuePoints: string[];
  idealCbseAnswer: string;
  improvementTip: string;
}

interface RemedialData {
  rootCauseDiagnosis: string;
  microLessonSteps: Array<{ title: string; explanation: string }>;
  memoryHook: string;
  drills: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

function StudyChapterContent() {
  const params = useParams<{ subjectId: string; chapterId: string }>();
  const router = useRouter();
  const found = getSubjectAndChapterAnyGrade(params.subjectId, params.chapterId);

  const [student, setStudent] = useState<{
    name: string;
    roll_number: string;
    target_percentage: number;
  } | null>(null);
  const [stage, setStage] = useState<Stage>("diagnostic");

  // Stage 1: Diagnostic
  const [diagQuestions, setDiagQuestions] = useState<DiagnosticQuestion[]>([]);
  const [diagAnswers, setDiagAnswers] = useState<Record<number, number>>({});
  const [diagResult, setDiagResult] = useState<{
    score: number;
    maxScore: number;
    percentage: number;
    weakSkills: string[];
  } | null>(null);
  const [diagLoading, setDiagLoading] = useState(false);

  // Stage 2: Interactive Studio + Socratic Tutor
  const [studyAids, setStudyAids] = useState<StudyAids | null>(null);
  const [aidsLoading, setAidsLoading] = useState(false);
  const [flippedCard, setFlippedCard] = useState<number | null>(null);
  const [langMode, setLangMode] = useState<"english" | "hinglish">("english");
  const [tutorInput, setTutorInput] = useState("");
  const [tutorMessages, setTutorMessages] = useState<
    Array<{ role: "user" | "ai"; text: string }>
  >([]);
  const [interactionId, setInteractionId] = useState<string | null>(null);
  const [tutorLoading, setTutorLoading] = useState(false);

  // Stage 3: Case Study
  const [caseStudy, setCaseStudy] = useState<CaseStudy | null>(null);
  const [caseAnswers, setCaseAnswers] = useState<Record<number, number>>({});
  const [caseResult, setCaseResult] = useState<{
    score: number;
    maxScore: number;
    percentage: number;
    weakCompetencies: string[];
    needsRemedial: boolean;
  } | null>(null);
  const [caseLoading, setCaseLoading] = useState(false);

  // Stage 4: CBSE Step Grader
  const [marksType, setMarksType] = useState<2 | 3 | 5>(3);
  const [boardQuestion, setBoardQuestion] = useState<{
    yearBadge?: string;
    commonMistake?: string;
    question: string;
    marks: number;
    valuePoints: string[];
  } | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [imageBase64, setImageBase64] = useState<string | undefined>();
  const [imageMime, setImageMime] = useState<string | undefined>();
  const [imageName, setImageName] = useState<string>("");
  const [gradeResult, setGradeResult] = useState<GradeResult | null>(null);
  const [gradeLoading, setGradeLoading] = useState(false);

  // Stage 5: Remedial Loop
  const [remedial, setRemedial] = useState<RemedialData | null>(null);
  const [remedialAnswers, setRemedialAnswers] = useState<Record<number, number>>({});
  const [remedialResult, setRemedialResult] = useState<{
    score: number;
    maxScore: number;
    percentage: number;
    passed: boolean;
  } | null>(null);
  const [remedialLoading, setRemedialLoading] = useState(false);

  const [errorMsg, setErrorMsg] = useState("");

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

  if (!found) {
    return (
      <div className="min-h-screen bg-white p-8">
        <p className="text-sm">Chapter not found.</p>
        <Link href="/" className="mt-4 inline-block text-sm font-semibold text-[#FF4F00]">
          Back to Curriculum
        </Link>
      </div>
    );
  }

  const { subject, chapter } = found;

  async function runDiagnostic() {
    setErrorMsg("");
    setDiagLoading(true);
    setDiagResult(null);
    setDiagAnswers({});
    try {
      const res = await fetch("/api/ai/diagnostic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId: subject.id, chapterId: chapter.id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setDiagQuestions(json.questions || []);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Failed to load diagnostic");
    } finally {
      setDiagLoading(false);
    }
  }

  async function submitDiagnostic() {
    setDiagLoading(true);
    try {
      const selectedAnswers = diagQuestions.map((_, i) => diagAnswers[i] ?? -1);
      const res = await fetch("/api/ai/diagnostic", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId: subject.id,
          chapterId: chapter.id,
          questions: diagQuestions,
          selectedAnswers,
        }),
      });
      const json = await res.json();
      setDiagResult(json);
    } finally {
      setDiagLoading(false);
    }
  }

  async function loadStudyAids() {
    setAidsLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/ai/study-aids", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId: subject.id, chapterId: chapter.id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setStudyAids(json);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Failed to load study aids");
    } finally {
      setAidsLoading(false);
    }
  }

  async function sendTutorMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!tutorInput.trim() || tutorLoading) return;
    const msg = tutorInput.trim();
    setTutorInput("");
    setTutorMessages((prev) => [...prev, { role: "user", text: msg }]);
    setTutorLoading(true);
    try {
      const res = await fetch("/api/ai/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId: subject.id,
          chapterId: chapter.id,
          message: msg,
          languageMode: langMode,
          previousInteractionId: interactionId,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setInteractionId(json.interactionId);
        setTutorMessages((prev) => [...prev, { role: "ai", text: json.reply }]);
      }
    } finally {
      setTutorLoading(false);
    }
  }

  async function generateCaseStudy() {
    setCaseLoading(true);
    setCaseResult(null);
    setCaseAnswers({});
    setErrorMsg("");
    try {
      const res = await fetch("/api/ai/case-study", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId: subject.id, chapterId: chapter.id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setCaseStudy(json);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Failed to generate case study");
    } finally {
      setCaseLoading(false);
    }
  }

  async function submitCaseStudy() {
    if (!caseStudy) return;
    setCaseLoading(true);
    try {
      const selectedAnswers = caseStudy.subQuestions.map(
        (_, i) => caseAnswers[i] ?? -1
      );
      const res = await fetch("/api/ai/case-study", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId: subject.id,
          chapterId: chapter.id,
          caseStudy,
          selectedAnswers,
        }),
      });
      const json = await res.json();
      setCaseResult(json);
    } finally {
      setCaseLoading(false);
    }
  }

  async function generatePyqQuestion() {
    setGradeLoading(true);
    setGradeResult(null);
    setErrorMsg("");
    try {
      const res = await fetch("/api/ai/pyq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId: subject.id,
          chapterId: chapter.id,
          marks: marksType,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setBoardQuestion(json);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Failed to generate PYQ");
    } finally {
      setGradeLoading(false);
    }
  }

  async function generateAiAudioPodcast() {
    setAudioLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/ai/audio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId: subject.id,
          chapterId: chapter.id,
          summaryLines: studyAids?.summary,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setAudioUrl(json.audioDataUrl);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Audio generation failed");
    } finally {
      setAudioLoading(false);
    }
  }

  async function generateBoardQuestion() {
    setGradeLoading(true);
    setGradeResult(null);
    setErrorMsg("");
    try {
      const res = await fetch("/api/ai/step-grader", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate_question",
          subjectId: subject.id,
          chapterId: chapter.id,
          marks: marksType,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setBoardQuestion(json);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Failed to generate question");
    } finally {
      setGradeLoading(false);
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageName(file.name);
    setImageMime(file.type || "image/png");
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const base64 = result.split(",")[1];
      setImageBase64(base64);
    };
    reader.readAsDataURL(file);
  }

  async function submitStepGrader() {
    if (!boardQuestion) return;
    setGradeLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/ai/step-grader", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "grade",
          subjectId: subject.id,
          chapterId: chapter.id,
          marks: boardQuestion.marks,
          question: boardQuestion.question,
          studentText: typedAnswer,
          imageBase64,
          imageMimeType: imageMime,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setGradeResult(json);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Evaluation failed");
    } finally {
      setGradeLoading(false);
    }
  }

  async function loadRemedial() {
    setRemedialLoading(true);
    setRemedialResult(null);
    setRemedialAnswers({});
    setErrorMsg("");
    try {
      const weakTopics = [
        ...(diagResult?.weakSkills ?? []),
        ...(caseResult?.weakCompetencies ?? []),
        ...(gradeResult?.missingValuePoints ?? []),
      ];
      const res = await fetch("/api/ai/remedial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId: subject.id,
          chapterId: chapter.id,
          weakTopics,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setRemedial(json);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Failed to build remedial lesson");
    } finally {
      setRemedialLoading(false);
    }
  }

  async function submitRemedial() {
    if (!remedial) return;
    setRemedialLoading(true);
    try {
      const selectedAnswers = remedial.drills.map(
        (_, i) => remedialAnswers[i] ?? -1
      );
      const res = await fetch("/api/ai/remedial", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId: subject.id,
          chapterId: chapter.id,
          drills: remedial.drills,
          selectedAnswers,
        }),
      });
      setRemedialResult(await res.json());
    } finally {
      setRemedialLoading(false);
    }
  }

  const stages: Array<{ id: Stage; num: string; label: string }> = [
    { id: "diagnostic", num: "01", label: "Diagnostic" },
    { id: "interactive", num: "02", label: "Interactive Lab & Tutor" },
    { id: "case_study", num: "03", label: "NEP Case Study" },
    { id: "step_grader", num: "04", label: "CBSE Step-Grader" },
    { id: "remedial", num: "05", label: "Remedial Mastery" },
  ];

  return (
    <div className="min-h-screen bg-white">
      <Navbar
        studentName={student?.name}
        rollNumber={student?.roll_number}
        targetPercentage={student?.target_percentage}
      />

      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E4E7] pb-6">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#52525B] hover:text-[#111111]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {subject.name}
            </Link>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#111111]">
              <span className="mr-3 text-[#FF4F00] tabular-nums">
                {chapter.number}
              </span>
              {chapter.title}
            </h1>
            <p className="mt-1 text-xs text-[#52525B]">
              {chapter.ncertBook} · {chapter.weightageMarks} Marks Weightage ·{" "}
              {chapter.competencyFocus}
            </p>
          </div>

          <Link
            href="/reports"
            className="border border-[#E4E4E7] px-4 py-2 text-xs font-semibold text-[#111111] hover:border-[#111111]"
          >
            View My Report Card
          </Link>
        </div>

        {/* 5-Stage Mastery Loop Rail */}
        <div className="mt-6 grid grid-cols-2 border border-[#E4E4E7] md:grid-cols-5">
          {stages.map((s, i) => {
            const active = stage === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setStage(s.id)}
                className={`px-4 py-3 text-left transition-colors ${
                  i !== 0 ? "border-t border-[#E4E4E7] md:border-t-0 md:border-l" : ""
                } ${
                  active
                    ? "bg-[#111111] text-white"
                    : "bg-[#F7F7F8] text-[#111111] hover:bg-white"
                }`}
              >
                <div
                  className={`text-[11px] font-bold tabular-nums ${
                    active ? "text-[#FF4F00]" : "text-[#52525B]"
                  }`}
                >
                  STAGE {s.num}
                </div>
                <div className="mt-0.5 text-xs font-semibold">{s.label}</div>
              </button>
            );
          })}
        </div>

        {errorMsg && (
          <div className="mt-4 border border-[#FF4F00] bg-[#FFF5F0] px-4 py-2.5 text-xs font-medium text-[#111111]">
            {errorMsg}
          </div>
        )}

        {/* STAGE 1: DIAGNOSTIC */}
        {stage === "diagnostic" && (
          <section className="mt-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold">01 · Adaptive Prerequisite Diagnostic</h2>
                <p className="text-xs text-[#52525B]">
                  Pinpoints foundational gaps before you study the chapter.
                </p>
              </div>
              <button
                onClick={runDiagnostic}
                disabled={diagLoading}
                className="inline-flex items-center gap-2 bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF4F00] disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                {diagLoading ? "Generating..." : "Start 5-Question Diagnostic"}
              </button>
            </div>

            {diagQuestions.length > 0 && (
              <div className="space-y-4">
                {diagQuestions.map((q, idx) => (
                  <div key={q.id || idx} className="border border-[#E4E4E7] p-5">
                    <div className="flex items-center justify-between text-xs text-[#52525B]">
                      <span className="font-bold text-[#FF4F00] tabular-nums">
                        Q{idx + 1}
                      </span>
                      <span>Skill: {q.prerequisiteSkill}</span>
                    </div>
                    <p className="mt-2 text-sm font-semibold text-[#111111]">
                      {q.question}
                    </p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {q.options.map((opt, oIdx) => (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() =>
                            setDiagAnswers((prev) => ({ ...prev, [idx]: oIdx }))
                          }
                          className={`border px-3 py-2 text-left text-xs ${
                            diagAnswers[idx] === oIdx
                              ? "border-[#FF4F00] bg-[#FFF5F0] font-semibold"
                              : "border-[#E4E4E7] hover:border-[#111111]"
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {diagResult && (
                      <div className="mt-3 border-t border-[#E4E4E7] pt-2 text-xs text-[#52525B]">
                        <strong className="text-[#111111]">
                          Correct: {q.options[q.correctIndex]}
                        </strong>{" "}
                        — {q.explanation}
                      </div>
                    )}
                  </div>
                ))}

                {!diagResult ? (
                  <button
                    onClick={submitDiagnostic}
                    disabled={diagLoading}
                    className="bg-[#FF4F00] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#111111]"
                  >
                    Submit Diagnostic &amp; Save to Report
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-4 border border-[#111111] bg-[#F7F7F8] p-5">
                    <div>
                      <div className="text-xs font-semibold uppercase text-[#FF4F00]">
                        Diagnostic Recorded
                      </div>
                      <div className="mt-1 text-lg font-bold tabular-nums">
                        Score: {diagResult.score}/{diagResult.maxScore} (
                        {diagResult.percentage}%)
                      </div>
                      {diagResult.weakSkills.length > 0 && (
                        <div className="mt-1 text-xs text-[#52525B]">
                          Added to Spaced Repetition:{" "}
                          {diagResult.weakSkills.join(", ")}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => setStage("interactive")}
                      className="bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF4F00]"
                    >
                      Proceed to Interactive Lab →
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* STAGE 2: INTERACTIVE STUDIO + SOCRATIC TUTOR */}
        {stage === "interactive" && (
          <section className="mt-8 space-y-8">
            <InteractiveLab
              labType={chapter.labType}
              subjectId={subject.id}
              chapterId={chapter.id}
              chapterTitle={chapter.title}
              keyTopics={chapter.keyTopics}
            />

            {/* NotebookLM-style NCERT Study Aids */}
            <div className="border border-[#E4E4E7] p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E4E7] pb-4">
                <div>
                  <h2 className="text-base font-bold">
                    NCERT Mind Map, Flashcards &amp; Formula Sheet
                  </h2>
                  <p className="text-xs text-[#52525B]">
                    100% grounded to CBSE Class 10 NCERT syllabus.
                  </p>
                </div>
                <button
                  onClick={loadStudyAids}
                  disabled={aidsLoading}
                  className="inline-flex items-center gap-2 bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF4F00] disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" />
                  {aidsLoading ? "Generating..." : "Generate Study Studio"}
                </button>
              </div>

              {studyAids && (
                <div className="mt-6 space-y-6">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-semibold uppercase text-[#FF4F00]">
                        Chapter Executive Summary
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={generateAiAudioPodcast}
                          disabled={audioLoading}
                          className="border border-[#111111] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#111111] hover:bg-[#111111] hover:text-white disabled:opacity-50"
                        >
                          {audioLoading ? "Generating AI Audio..." : "AI Audio Podcast (Gemini TTS)"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (typeof window !== "undefined" && "speechSynthesis" in window) {
                              window.speechSynthesis.cancel();
                              const u = new SpeechSynthesisUtterance(studyAids.summary.join(". "));
                              u.rate = 0.95;
                              window.speechSynthesis.speak(u);
                            }
                          }}
                          className="border border-[#E4E4E7] px-2.5 py-1 text-[11px] font-semibold text-[#111111] hover:border-[#111111]"
                        >
                          Quick Listen
                        </button>
                      </div>
                    </div>
                    {audioUrl && (
                      <audio controls src={audioUrl} className="mt-3 w-full" />
                    )}
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#111111]">
                      {studyAids.summary.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <div className="text-xs font-semibold uppercase text-[#FF4F00]">
                      Concept Mind Map
                    </div>
                    <div className="mt-2 grid gap-3 md:grid-cols-3">
                      {studyAids.mindMapNodes.map((node, i) => (
                        <div key={i} className="border border-[#E4E4E7] bg-[#F7F7F8] p-3.5">
                          <div className="text-xs font-bold text-[#111111]">
                            {node.branchTitle}
                          </div>
                          <ul className="mt-2 space-y-1 text-xs text-[#52525B]">
                            {node.subPoints.map((pt, j) => (
                              <li key={j}>• {pt}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-semibold uppercase text-[#FF4F00]">
                      Active Recall Flashcards (Click to Flip)
                    </div>
                    <div className="mt-2 grid gap-3 md:grid-cols-3">
                      {studyAids.flashcards.map((card, i) => {
                        const isFlipped = flippedCard === i;
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setFlippedCard(isFlipped ? null : i)}
                            className={`min-h-[100px] border p-4 text-left text-xs transition-colors ${
                              isFlipped
                                ? "border-[#FF4F00] bg-[#FFF5F0]"
                                : "border-[#E4E4E7] bg-white hover:border-[#111111]"
                            }`}
                          >
                            <div className="text-[10px] font-semibold uppercase text-[#52525B]">
                              {isFlipped ? "Answer" : "Question"}
                            </div>
                            <div className="mt-1.5 font-medium text-[#111111]">
                              {isFlipped ? card.back : card.front}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-semibold uppercase text-[#FF4F00]">
                      High-Yield Formulas &amp; Rules
                    </div>
                    <div className="mt-2 grid gap-3 md:grid-cols-2">
                      {studyAids.formulasOrRules.map((f, i) => (
                        <div key={i} className="border border-[#E4E4E7] p-3.5 text-xs">
                          <div className="font-bold text-[#111111]">{f.title}</div>
                          <div className="mt-1 font-mono text-[#FF4F00]">{f.expression}</div>
                          <div className="mt-1 text-[#52525B]">{f.usageTip}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Socratic AI Tutor */}
            <div className="border border-[#111111] p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E4E7] pb-4">
                <div>
                  <h2 className="text-base font-bold">Socratic AI Tutor</h2>
                  <p className="text-xs text-[#52525B]">
                    Guides you with step-by-step hints instead of spoiling the answer.
                  </p>
                </div>
                <div className="flex border border-[#E4E4E7] text-xs">
                  <button
                    type="button"
                    onClick={() => setLangMode("english")}
                    className={`px-3 py-1 font-semibold ${
                      langMode === "english" ? "bg-[#111111] text-white" : "text-[#52525B]"
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setLangMode("hinglish")}
                    className={`px-3 py-1 font-semibold ${
                      langMode === "hinglish" ? "bg-[#111111] text-white" : "text-[#52525B]"
                    }`}
                  >
                    Hinglish
                  </button>
                </div>
              </div>

              <div className="mt-4 max-h-72 space-y-3 overflow-y-auto border border-[#E4E4E7] bg-[#F7F7F8] p-4">
                {tutorMessages.length === 0 ? (
                  <p className="text-xs text-[#52525B]">
                    Ask any doubt from &quot;{chapter.title}&quot; — e.g. &quot;Explain{" "}
                    {chapter.keyTopics[0]} with a real-life example&quot; or paste a tricky
                    question.
                  </p>
                ) : (
                  tutorMessages.map((m, i) => (
                    <div
                      key={i}
                      className={`p-3 text-xs leading-relaxed ${
                        m.role === "user"
                          ? "ml-8 border border-[#E4E4E7] bg-white font-medium"
                          : "mr-8 border border-[#111111] bg-white"
                      }`}
                    >
                      <div className="mb-1 text-[10px] font-bold uppercase text-[#FF4F00]">
                        {m.role === "user" ? "You" : "VidyaMind Tutor"}
                      </div>
                      <div className="whitespace-pre-wrap">{m.text}</div>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={sendTutorMessage} className="mt-3 flex gap-2">
                <input
                  value={tutorInput}
                  onChange={(e) => setTutorInput(e.target.value)}
                  placeholder="Ask your doubt or share your approach..."
                  className="flex-1 border border-[#E4E4E7] px-3 py-2 text-xs focus:border-[#111111] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={tutorLoading}
                  className="inline-flex items-center gap-1.5 bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF4F00] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {tutorLoading ? "Thinking..." : "Ask"}
                </button>
              </form>
            </div>
          </section>
        )}

        {/* STAGE 3: NEP 2020 CASE STUDY LAB */}
        {stage === "case_study" && (
          <section className="mt-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold">
                  03 · NEP 2020 Competency Case-Study Lab
                </h2>
                <p className="text-xs text-[#52525B]">
                  50% of CBSE Class 10 Board marks come from unseen case-based &amp;
                  application questions.
                </p>
              </div>
              <button
                onClick={generateCaseStudy}
                disabled={caseLoading}
                className="inline-flex items-center gap-2 bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF4F00] disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                {caseLoading ? "Creating Case Study..." : "Generate Unseen Case Study"}
              </button>
            </div>

            {caseStudy && (
              <div className="space-y-5">
                <div className="border border-[#111111] bg-[#F7F7F8] p-6">
                  <div className="text-xs font-bold uppercase text-[#FF4F00]">
                    Case Study Stimulus
                  </div>
                  <h3 className="mt-1 text-base font-bold text-[#111111]">
                    {caseStudy.caseTitle}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#111111]">
                    {caseStudy.scenarioPassage}
                  </p>
                  <div className="mt-4 border-l-2 border-[#FF4F00] bg-white px-4 py-2.5 text-xs font-medium text-[#111111]">
                    Key Data: {caseStudy.dataHighlight}
                  </div>
                </div>

                {caseStudy.subQuestions.map((sq, idx) => (
                  <div key={sq.id || idx} className="border border-[#E4E4E7] p-5">
                    <div className="flex justify-between text-xs text-[#52525B]">
                      <span className="font-bold text-[#FF4F00] tabular-nums">
                        Sub-Question {idx + 1}
                      </span>
                      <span>Competency: {sq.competencyTag}</span>
                    </div>
                    <p className="mt-2 text-sm font-semibold text-[#111111]">
                      {sq.question}
                    </p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {sq.options.map((opt, oIdx) => (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() =>
                            setCaseAnswers((prev) => ({ ...prev, [idx]: oIdx }))
                          }
                          className={`border px-3 py-2 text-left text-xs ${
                            caseAnswers[idx] === oIdx
                              ? "border-[#FF4F00] bg-[#FFF5F0] font-semibold"
                              : "border-[#E4E4E7] hover:border-[#111111]"
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {caseResult && (
                      <div className="mt-3 border-t border-[#E4E4E7] pt-2 text-xs text-[#52525B]">
                        <strong className="text-[#111111]">
                          Answer: {sq.options[sq.correctIndex]}
                        </strong>{" "}
                        — {sq.explanation}
                      </div>
                    )}
                  </div>
                ))}

                {!caseResult ? (
                  <button
                    onClick={submitCaseStudy}
                    disabled={caseLoading}
                    className="bg-[#FF4F00] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#111111]"
                  >
                    Submit Case Study &amp; Update Mastery
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-4 border border-[#111111] bg-[#F7F7F8] p-5">
                    <div>
                      <div className="text-lg font-bold tabular-nums">
                        Case Study Score: {caseResult.score}/{caseResult.maxScore} (
                        {caseResult.percentage}%)
                      </div>
                      <div className="mt-1 text-xs text-[#52525B]">
                        {caseResult.needsRemedial
                          ? `Remedial recommended for: ${caseResult.weakCompetencies.join(", ")}`
                          : "Strong competency performance! Proceed to CBSE Step-Grader."}
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        setStage(caseResult.needsRemedial ? "remedial" : "step_grader")
                      }
                      className="bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF4F00]"
                    >
                      {caseResult.needsRemedial
                        ? "Fix Gaps in Remedial Loop →"
                        : "Proceed to CBSE Step-Grader →"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* STAGE 4: CBSE STEP-MARKING GRADER */}
        {stage === "step_grader" && (
          <section className="mt-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold">
                  04 · CBSE Step-Marking &amp; Handwritten Photo Grader
                </h2>
                <p className="text-xs text-[#52525B]">
                  Evaluates Formula, Substitution, Units &amp; CBSE Value Points from typed
                  answers or handwritten notebook photos.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={marksType}
                  onChange={(e) => setMarksType(Number(e.target.value) as 2 | 3 | 5)}
                  className="border border-[#E4E4E7] px-3 py-2 text-xs font-semibold"
                >
                  <option value={2}>2-Mark Question</option>
                  <option value={3}>3-Mark Board Question</option>
                  <option value={5}>5-Mark Long Question</option>
                </select>
                <button
                  onClick={generatePyqQuestion}
                  disabled={gradeLoading}
                  className="inline-flex items-center gap-2 border border-[#FF4F00] bg-[#FFF5F0] px-4 py-2 text-xs font-semibold text-[#111111] hover:bg-[#FF4F00] hover:text-white disabled:opacity-50"
                >
                  10-Year CBSE PYQ
                </button>
                <button
                  onClick={generateBoardQuestion}
                  disabled={gradeLoading}
                  className="inline-flex items-center gap-2 bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF4F00] disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" />
                  {gradeLoading ? "Loading..." : "Generate Board Question"}
                </button>
              </div>
            </div>

            {boardQuestion && (
              <div className="space-y-5">
                <div className="border border-[#111111] bg-[#F7F7F8] p-5">
                  <div className="text-xs font-bold uppercase text-[#FF4F00] tabular-nums">
                    {boardQuestion.yearBadge || `CBSE ${boardQuestion.marks}-Mark Question`}
                  </div>
                  <p className="mt-2 text-sm font-semibold text-[#111111]">
                    {boardQuestion.question}
                  </p>
                  {boardQuestion.commonMistake && (
                    <div className="mt-3 border-l-2 border-[#FF4F00] bg-white px-3 py-2 text-xs text-[#52525B]">
                      <strong className="text-[#111111]">Examiner Alert:</strong>{" "}
                      {boardQuestion.commonMistake}
                    </div>
                  )}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#111111]">
                      Option A: Type Your Step-by-Step Answer
                    </label>
                    <textarea
                      rows={6}
                      value={typedAnswer}
                      onChange={(e) => setTypedAnswer(e.target.value)}
                      placeholder="Write Given, Formula, Step-by-step substitution, and Final Answer with units..."
                      className="mt-2 w-full border border-[#E4E4E7] p-3 text-xs focus:border-[#111111] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#111111]">
                      Option B: Upload Handwritten Notebook Photo
                    </label>
                    <label className="mt-2 flex h-[138px] cursor-pointer flex-col items-center justify-center border border-dashed border-[#111111] bg-[#F7F7F8] p-4 text-center hover:bg-white">
                      <Upload className="h-5 w-5 text-[#FF4F00]" />
                      <span className="mt-2 text-xs font-semibold text-[#111111]">
                        {imageName ? `Uploaded: ${imageName}` : "Click to upload PNG / JPG photo"}
                      </span>
                      <span className="mt-1 text-[11px] text-[#52525B]">
                        Gemini Vision reads equations, diagrams &amp; handwriting
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <button
                  onClick={submitStepGrader}
                  disabled={gradeLoading || (!typedAnswer.trim() && !imageBase64)}
                  className="bg-[#FF4F00] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#111111] disabled:opacity-50"
                >
                  {gradeLoading ? "Evaluating Step-Marks..." : "Evaluate Against CBSE Rubric"}
                </button>

                {gradeResult && (
                  <div className="space-y-4 border border-[#111111] p-6">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E4E7] pb-4">
                      <div>
                        <div className="text-xs font-semibold uppercase text-[#FF4F00]">
                          CBSE Examiner Evaluation
                        </div>
                        <div className="mt-1 text-2xl font-bold tabular-nums">
                          {gradeResult.totalAwarded} / {gradeResult.maxMarks} Marks (
                          {gradeResult.percentage}%)
                        </div>
                      </div>
                      <button
                        onClick={() => setStage("remedial")}
                        className="border border-[#111111] px-4 py-2 text-xs font-semibold hover:bg-[#111111] hover:text-white"
                      >
                        Go to Remedial Loop →
                      </button>
                    </div>

                    <div className="space-y-2">
                      {gradeResult.stepBreakdown.map((step) => (
                        <div
                          key={step.stepNumber}
                          className="flex flex-wrap items-start justify-between gap-2 border border-[#E4E4E7] bg-[#F7F7F8] p-3 text-xs"
                        >
                          <div className="max-w-2xl">
                            <span className="font-bold text-[#111111]">
                              Step {step.stepNumber}: {step.criterion}
                            </span>
                            <p className="mt-1 text-[#52525B]">{step.feedback}</p>
                          </div>
                          <span className="font-bold text-[#FF4F00] tabular-nums">
                            {step.marksAwarded} / {step.maxMarks}
                          </span>
                        </div>
                      ))}
                    </div>

                    {gradeResult.missingValuePoints.length > 0 && (
                      <div className="border-l-2 border-[#FF4F00] bg-[#FFF5F0] p-3 text-xs">
                        <strong>Missing CBSE Value Points:</strong>{" "}
                        {gradeResult.missingValuePoints.join(" · ")}
                      </div>
                    )}

                    <div className="border border-[#E4E4E7] p-4 text-xs">
                      <div className="font-bold text-[#111111]">
                        100%-Mark Model CBSE Answer
                      </div>
                      <p className="mt-2 whitespace-pre-wrap leading-relaxed text-[#52525B]">
                        {gradeResult.idealCbseAnswer}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* STAGE 5: REMEDIAL LOOP */}
        {stage === "remedial" && (
          <section className="mt-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold">
                  05 · Targeted Remedial Mastery Loop
                </h2>
                <p className="text-xs text-[#52525B]">
                  Fixes your exact weak spots and re-tests until you cross the mastery
                  threshold.
                </p>
              </div>
              <button
                onClick={loadRemedial}
                disabled={remedialLoading}
                className="inline-flex items-center gap-2 bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF4F00] disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" />
                {remedialLoading ? "Building Micro-Lesson..." : "Build My Remedial Lesson"}
              </button>
            </div>

            {remedial && (
              <div className="space-y-5">
                <div className="border border-[#111111] bg-[#F7F7F8] p-5 text-xs">
                  <div className="font-bold uppercase text-[#FF4F00]">
                    Root-Cause Diagnosis
                  </div>
                  <p className="mt-1 text-sm font-medium text-[#111111]">
                    {remedial.rootCauseDiagnosis}
                  </p>
                  <div className="mt-4 grid gap-3 md:grid-cols-3">
                    {remedial.microLessonSteps.map((st, i) => (
                      <div key={i} className="border border-[#E4E4E7] bg-white p-3.5">
                        <div className="font-bold text-[#111111]">
                          0{i + 1}. {st.title}
                        </div>
                        <p className="mt-1 text-[#52525B]">{st.explanation}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 border-l-2 border-[#FF4F00] bg-white px-4 py-2 font-medium text-[#111111]">
                    Board Exam Memory Hook: {remedial.memoryHook}
                  </div>
                </div>

                {remedial.drills.map((d, idx) => (
                  <div key={idx} className="border border-[#E4E4E7] p-5">
                    <p className="text-sm font-semibold text-[#111111]">
                      Drill {idx + 1}: {d.question}
                    </p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {d.options.map((opt, oIdx) => (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() =>
                            setRemedialAnswers((prev) => ({ ...prev, [idx]: oIdx }))
                          }
                          className={`border px-3 py-2 text-left text-xs ${
                            remedialAnswers[idx] === oIdx
                              ? "border-[#FF4F00] bg-[#FFF5F0] font-semibold"
                              : "border-[#E4E4E7] hover:border-[#111111]"
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {remedialResult && (
                      <div className="mt-2 text-xs text-[#52525B]">
                        <strong className="text-[#111111]">
                          Answer: {d.options[d.correctIndex]}
                        </strong>{" "}
                        — {d.explanation}
                      </div>
                    )}
                  </div>
                ))}

                {!remedialResult ? (
                  <button
                    onClick={submitRemedial}
                    disabled={remedialLoading}
                    className="bg-[#FF4F00] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#111111]"
                  >
                    Complete Remedial Mastery Check
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-4 border border-[#111111] bg-[#F7F7F8] p-5">
                    <div className="flex items-center gap-2 text-sm font-bold">
                      <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                      Remedial Score: {remedialResult.score}/{remedialResult.maxScore} (
                      {remedialResult.percentage}%) —{" "}
                      {remedialResult.passed ? "Chapter Mastered!" : "Retry Drill"}
                    </div>
                    <Link
                      href="/reports"
                      className="bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF4F00]"
                    >
                      View Updated 1-Click Report →
                    </Link>
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default function StudyChapterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white px-6 py-16 text-sm text-[#52525B]">
          Loading Class 10 Study Loop...
        </div>
      }
    >
      <StudyChapterContent />
    </Suspense>
  );
}
