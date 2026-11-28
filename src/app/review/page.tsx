"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { CheckCircle2, RotateCcw, Eye } from "lucide-react";

interface ReviewCard {
  id: number;
  subject_id: string;
  chapter_id: string;
  concept_title: string;
  prompt: string;
  answer: string;
  interval_days: number;
  next_review_at: string;
}

export default function ReviewPage() {
  const router = useRouter();
  const [student, setStudent] = useState<{
    name: string;
    roll_number: string;
    target_percentage: number;
  } | null>(null);
  const [cards, setCards] = useState<ReviewCard[]>([]);
  const [index, setIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [loading, setLoading] = useState(true);

  async function refreshDeck() {
    const revRes = await fetch("/api/review");
    if (revRes.ok) {
      const revJson = await revRes.json();
      setCards(revJson.cards || []);
      setIndex(0);
      setShowAnswer(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function init() {
      const meRes = await fetch("/api/auth/me");
      if (meRes.status === 401) {
        router.push("/login");
        return;
      }
      const meJson = await meRes.json();
      if (!cancelled && meJson?.student) setStudent(meJson.student);

      const revRes = await fetch("/api/review");
      if (!cancelled && revRes.ok) {
        const revJson = await revRes.json();
        setCards(revJson.cards || []);
        setIndex(0);
        setShowAnswer(false);
      }
      if (!cancelled) setLoading(false);
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleOutcome(outcome: "got_it" | "again") {
    const current = cards[index];
    if (!current) return;
    await fetch("/api/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cardId: current.id, outcome }),
    });
    setShowAnswer(false);
    if (index + 1 < cards.length) {
      setIndex(index + 1);
    } else {
      await refreshDeck();
    }
  }

  const current = cards[index];

  return (
    <div className="min-h-screen bg-white">
      <Navbar
        studentName={student?.name}
        rollNumber={student?.roll_number}
        targetPercentage={student?.target_percentage}
      />

      <main className="mx-auto max-w-3xl px-6 py-8">
        <div className="border-b border-[#E4E4E7] pb-6">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#FF4F00]">
            Spaced Repetition Memory Engine
          </div>
          <h1 className="mt-2 text-2xl font-bold text-[#111111]">
            Active Recall Mistake Review
          </h1>
          <p className="mt-1 text-xs text-[#52525B]">
            Every question you miss in Diagnostics or Case Studies is captured here and
            resurfaced before you forget it.
          </p>
        </div>

        {loading ? (
          <div className="py-12 text-xs text-[#52525B]">Loading revision deck...</div>
        ) : !current ? (
          <div className="mt-8 border border-[#E4E4E7] bg-[#F7F7F8] p-8">
            <div className="text-sm font-bold text-[#111111]">
              Your Spaced Repetition queue is empty!
            </div>
            <p className="mt-2 text-xs text-[#52525B]">
              Complete Diagnostics or Case Studies in any chapter to automatically
              capture weak concepts for long-term retention.
            </p>
            <Link
              href="/"
              className="mt-4 inline-block bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF4F00]"
            >
              Go to Curriculum →
            </Link>
          </div>
        ) : (
          <div className="mt-8 border border-[#111111] p-6">
            <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-3 text-xs tabular-nums">
              <span className="font-bold uppercase text-[#FF4F00]">
                {current.concept_title}
              </span>
              <span className="text-[#52525B]">
                Card {index + 1} / {cards.length} · Interval {current.interval_days}d
              </span>
            </div>

            <div className="py-8">
              <p className="text-base font-semibold leading-relaxed text-[#111111]">
                {current.prompt}
              </p>

              {showAnswer && (
                <div className="mt-6 border-l-2 border-[#FF4F00] bg-[#F7F7F8] p-4 text-sm text-[#111111]">
                  {current.answer}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3 border-t border-[#E4E4E7] pt-5">
              {!showAnswer ? (
                <button
                  onClick={() => setShowAnswer(true)}
                  className="inline-flex items-center gap-2 bg-[#111111] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#FF4F00]"
                >
                  <Eye className="h-4 w-4" />
                  Reveal Answer
                </button>
              ) : (
                <>
                  <button
                    onClick={() => handleOutcome("again")}
                    className="inline-flex items-center gap-2 border border-[#111111] px-4 py-2.5 text-xs font-semibold text-[#111111] hover:bg-[#F7F7F8]"
                  >
                    <RotateCcw className="h-4 w-4 text-[#FF4F00]" />
                    Review Again (1 day)
                  </button>
                  <button
                    onClick={() => handleOutcome("got_it")}
                    className="inline-flex items-center gap-2 bg-[#111111] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#FF4F00]"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Got It (Schedule {Math.min(30, Math.max(2, current.interval_days * 2))}d)
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
