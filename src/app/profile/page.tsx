"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { getDefaultAvatarSvgDataUrl } from "@/lib/avatar";
import { ArrowLeft, Sparkles, Upload, Save } from "lucide-react";

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [gradeLevel, setGradeLevel] = useState(10);
  const [schoolName, setSchoolName] = useState("CBSE Senior Secondary School");
  const [rollNumber, setRollNumber] = useState("X-101");
  const [targetPercentage, setTargetPercentage] = useState(95);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [seed, setSeed] = useState("student");
  const [parentName, setParentName] = useState("");
  const [parentEmail, setParentEmail] = useState("");
  const [parentWhatsapp, setParentWhatsapp] = useState("");
  const [weeklyReportEnabled, setWeeklyReportEnabled] = useState(true);

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => {
        if (r.status === 401) {
          router.push("/login");
          return null;
        }
        return r.json();
      })
      .then((d) => {
        if (d?.student) {
          const s = d.student;
          const parts = (s.name || "").split(" ");
          setFirstName(s.first_name || parts[0] || "");
          setLastName(s.last_name || parts.slice(1).join(" ") || "");
          setGradeLevel(s.grade_level || 10);
          setSchoolName(s.school_name || "CBSE Senior Secondary School");
          setRollNumber(s.roll_number || "X-101");
          setTargetPercentage(s.target_percentage || 95);
          setAvatarUrl(s.avatar_url || "");
          setSeed(s.phone || s.email || s.name);
          setParentName(s.parent_name || "");
          setParentEmail(s.parent_email || "");
          setParentWhatsapp(s.parent_whatsapp || "");
          setWeeklyReportEnabled(s.weekly_report_enabled !== 0);
        }
        setLoading(false);
      });
  }, [router]);

  const displayAvatar =
    avatarUrl ||
    getDefaultAvatarSvgDataUrl(
      seed,
      `${firstName} ${lastName}`.trim() || "Student"
    );

  function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setAvatarUrl(String(reader.result || ""));
    };
    reader.readAsDataURL(file);
  }

  async function handleGenerateAiAvatar() {
    setAiLoading(true);
    setError("");
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, gradeLevel }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setAvatarUrl(json.avatarUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate AI avatar.");
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName,
          lastName,
          gradeLevel,
          schoolName,
          rollNumber,
          targetPercentage,
          avatarUrl,
          parentName,
          parentEmail,
          parentWhatsapp,
          weeklyReportEnabled,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not save profile.");
        setSaving(false);
        return;
      }
      setMessage("Profile saved! Redirecting to your dashboard...");
      setTimeout(() => {
        router.push("/");
        router.refresh();
      }, 600);
    } catch {
      setError("Network error.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="mx-auto max-w-3xl px-6 py-16 text-xs text-[#52525B]">
          Loading student profile...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar
        studentName={`${firstName} ${lastName}`.trim() || "Student"}
        rollNumber={rollNumber}
        targetPercentage={targetPercentage}
        avatarUrl={displayAvatar}
      />

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#52525B] hover:text-[#111111]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>

        <div className="mt-4 border-b border-[#E4E4E7] pb-5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#FF4F00]">
            Student Identity &amp; Class Setup
          </div>
          <h1 className="mt-1 text-2xl font-bold text-[#111111]">
            Complete Your Profile
          </h1>
          <p className="mt-1 text-xs text-[#52525B]">
            Personalizes your CBSE study loop, progress dossier, and report card.
          </p>
        </div>

        {error && (
          <div className="mt-4 border border-[#FF4F00] bg-[#FFF5F0] px-4 py-2 text-xs font-medium">
            {error}
          </div>
        )}
        {message && (
          <div className="mt-4 border border-emerald-700 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-900">
            {message}
          </div>
        )}

        <form onSubmit={handleSave} className="mt-6 space-y-6">
          {/* Avatar Section */}
          <div className="flex flex-wrap items-center gap-6 border border-[#E4E4E7] bg-[#F7F7F8] p-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={displayAvatar}
              alt="Student Avatar"
              className="h-20 w-20 border border-[#111111] object-cover"
            />
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#111111]">
                Profile Picture (Optional)
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleGenerateAiAvatar}
                  disabled={aiLoading}
                  className="inline-flex items-center gap-1.5 border border-[#111111] bg-white px-3 py-1.5 text-xs font-semibold text-[#111111] hover:bg-[#111111] hover:text-white disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#FF4F00]" />
                  {aiLoading ? "Generating..." : "Generate AI Avatar"}
                </button>
                <label className="inline-flex cursor-pointer items-center gap-1.5 border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-semibold text-[#111111] hover:border-[#111111]">
                  <Upload className="h-3.5 w-3.5" />
                  Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl("")}
                    className="px-2 py-1.5 text-xs text-[#52525B] underline"
                  >
                    Use Default Monogram
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#52525B]">
                First Name *
              </label>
              <input
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="e.g. Aarav"
                className="mt-1 w-full border border-[#E4E4E7] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#52525B]">
                Last Name
              </label>
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="e.g. Patel"
                className="mt-1 w-full border border-[#E4E4E7] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#52525B]">
                CBSE Standard (Class)
              </label>
              <select
                value={gradeLevel}
                onChange={(e) => setGradeLevel(Number(e.target.value))}
                className="mt-1 w-full border border-[#E4E4E7] bg-white px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
              >
                {[5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                  <option key={g} value={g}>
                    Standard {g} (Class {g})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#52525B]">
                Roll Number
              </label>
              <input
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                className="mt-1 w-full border border-[#E4E4E7] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#52525B]">
                Target Exam %
              </label>
              <input
                type="number"
                min={50}
                max={100}
                value={targetPercentage}
                onChange={(e) => setTargetPercentage(Number(e.target.value))}
                className="mt-1 w-full border border-[#E4E4E7] px-3 py-2 text-sm tabular-nums focus:border-[#111111] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#52525B]">
              School Name
            </label>
            <input
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="mt-1 w-full border border-[#E4E4E7] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>

          {/* Parent Loop Section */}
          <div className="border border-[#E4E4E7] bg-[#F7F7F8] p-5 space-y-4">
            <div className="text-xs font-bold uppercase tracking-wider text-[#FF4F00]">
              Parent / Guardian Weekly Report Loop (Sunday Digest)
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#52525B]">
                  Parent Name
                </label>
                <input
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  placeholder="e.g. Rajesh Verma"
                  className="mt-1 w-full border border-[#E4E4E7] bg-white px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#52525B]">
                  Parent Email
                </label>
                <input
                  type="email"
                  value={parentEmail}
                  onChange={(e) => setParentEmail(e.target.value)}
                  placeholder="parent@gmail.com"
                  className="mt-1 w-full border border-[#E4E4E7] bg-white px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#52525B]">
                  Parent WhatsApp (+91)
                </label>
                <input
                  type="tel"
                  value={parentWhatsapp}
                  onChange={(e) => setParentWhatsapp(e.target.value)}
                  placeholder="9876543210"
                  className="mt-1 w-full border border-[#E4E4E7] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#111111] focus:outline-none"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-[#111111]">
              <input
                type="checkbox"
                checked={weeklyReportEnabled}
                onChange={(e) => setWeeklyReportEnabled(e.target.checked)}
                className="accent-[#FF4F00]"
              />
              Enable Automated Sunday Weekly Progress Summary (WhatsApp &amp; Email)
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 bg-[#111111] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#FF4F00] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Profile & Continue"}
          </button>
        </form>
      </main>
    </div>
  );
}
