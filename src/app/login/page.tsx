"use client";

import { Suspense, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, CheckSquare, Smartphone, Mail } from "lucide-react";
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type ConfirmationResult,
} from "firebase/auth";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebaseClient";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const googleNotice = searchParams.get("google_notice");

  const [authTab, setAuthTab] = useState<"email" | "mobile">("email");
  const [mode, setMode] = useState<"login" | "register">("login");

  // Email/Password state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [schoolName, setSchoolName] = useState("CBSE Senior Secondary School");
  const [rollNumber, setRollNumber] = useState("X-101");
  const [targetPercentage, setTargetPercentage] = useState(95);
  const [gradeLevel, setGradeLevel] = useState(10);

  // Mobile OTP state
  const [phone, setPhone] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [devOtpHint, setDevOtpHint] = useState("");
  const confirmationRef = useRef<ConfirmationResult | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : {
              name,
              email,
              password,
              schoolName,
              rollNumber,
              targetPercentage,
              gradeLevel,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        setLoading(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  async function handleSendOtp() {
    setError("");
    const cleanPhone = phone.replace(/\D/g, "").slice(-10);
    if (cleanPhone.length !== 10) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    setLoading(true);
    try {
      const auth = getFirebaseAuth();
      if (auth && isFirebaseConfigured()) {
        if (!recaptchaRef.current) {
          recaptchaRef.current = new RecaptchaVerifier(auth, "recaptcha-container", {
            size: "invisible",
          });
        }
        const confirmation = await signInWithPhoneNumber(
          auth,
          `+91${cleanPhone}`,
          recaptchaRef.current
        );
        confirmationRef.current = confirmation;
        setOtpSent(true);
        setDevOtpHint("");
        return;
      }

      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send", phone: cleanPhone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send OTP.");
        return;
      }
      setOtpSent(true);
      if (data.devOtp) {
        setDevOtpHint(data.devOtp);
      }
    } catch (err) {
      recaptchaRef.current?.clear();
      recaptchaRef.current = null;
      const msg = err instanceof Error ? err.message : "Could not send SMS OTP.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (confirmationRef.current) {
        const cred = await confirmationRef.current.confirm(otpCode.trim());
        const idToken = await cred.user.getIdToken();
        const res = await fetch("/api/auth/otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "firebase_verify",
            idToken,
            name,
            gradeLevel,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "OTP verification failed.");
          setLoading(false);
          return;
        }
        router.push("/");
        router.refresh();
        return;
      }

      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify",
          phone,
          code: otpCode,
          name,
          gradeLevel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "OTP verification failed.");
        setLoading(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Invalid OTP code.";
      setError(msg);
      setLoading(false);
    }
  }

  async function handleQuickLogin(quickEmail: string, quickPassword: string) {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: quickEmail,
          password: quickPassword,
        }),
      });
      if (!res.ok) {
        setError("Quick sign-in failed.");
        setLoading(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F7F8] px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto grid max-w-5xl border border-[#E4E4E7] bg-white md:grid-cols-12">
        {/* Left Editorial Column */}
        <div className="flex flex-col justify-between border-b border-[#E4E4E7] p-6 md:col-span-5 md:border-b-0 md:border-r md:p-10">
          <div>
            <div className="flex items-center gap-3">
              <span className="inline-block h-3 w-3 bg-[#FF4F00]" />
              <span className="text-sm font-semibold tracking-tight">
                VidyaMind AI
              </span>
            </div>

            <h1 className="mt-8 text-2xl font-bold tracking-tight text-[#111111] sm:text-3xl">
              CBSE Classes 5–12 Mastery System
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#52525B]">
              Interactive STEM labs, AI-generated concept diagrams, NEP 2020 case
              studies, CBSE step-marking evaluation, and 1-click progress dossiers.
            </p>
          </div>

          <div className="mt-8 space-y-3 border-t border-[#E4E4E7] pt-6 text-xs text-[#52525B]">
            <div className="flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-[#FF4F00]" />
              <span>5-Stage Closed-Loop Mastery per NCERT Chapter</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-[#FF4F00]" />
              <span>80-Mark CBSE Board Mock Exam Simulator</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-[#FF4F00]" />
              <span>Email, Mobile OTP &amp; Google Sign-In Support</span>
            </div>
          </div>
        </div>

        {/* Right Form Column */}
        <div className="p-6 md:col-span-7 md:p-10">
          {/* Google Direct Sign-In */}
          <a
            href="/api/auth/google"
            className="mb-5 flex w-full items-center justify-center gap-2.5 border border-[#111111] bg-white px-4 py-2.5 text-xs font-semibold text-[#111111] transition-colors hover:bg-[#F7F7F8]"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Continue directly with Google (Gmail)
          </a>

          {googleNotice && (
            <div className="mb-4 border border-[#E4E4E7] bg-[#F7F7F8] px-3 py-2 text-xs text-[#52525B]">
              {googleNotice}
            </div>
          )}

          {/* Auth Channel Switcher */}
          <div className="mb-5 grid grid-cols-2 border border-[#E4E4E7]">
            <button
              type="button"
              onClick={() => {
                setAuthTab("email");
                setError("");
              }}
              className={`flex items-center justify-center gap-2 py-2.5 text-xs font-semibold ${
                authTab === "email"
                  ? "bg-[#111111] text-white"
                  : "bg-[#F7F7F8] text-[#52525B]"
              }`}
            >
              <Mail className="h-3.5 w-3.5" />
              Email &amp; Password
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab("mobile");
                setError("");
              }}
              className={`flex items-center justify-center gap-2 border-l border-[#E4E4E7] py-2.5 text-xs font-semibold ${
                authTab === "mobile"
                  ? "bg-[#111111] text-white"
                  : "bg-[#F7F7F8] text-[#52525B]"
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              Mobile + OTP
            </button>
          </div>

          {error && (
            <div className="mb-4 border border-[#FF4F00] bg-[#FFF5F0] px-3 py-2 text-xs font-medium text-[#111111]">
              {error}
            </div>
          )}

          {authTab === "email" ? (
            <>
              <div className="mb-5 flex border-b border-[#E4E4E7]">
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className={`pb-2.5 pr-6 text-xs font-semibold ${
                    mode === "login"
                      ? "border-b-2 border-[#FF4F00] text-[#111111]"
                      : "text-[#52525B]"
                  }`}
                >
                  Student Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setMode("register")}
                  className={`px-6 pb-2.5 text-xs font-semibold ${
                    mode === "register"
                      ? "border-b-2 border-[#FF4F00] text-[#111111]"
                      : "text-[#52525B]"
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {mode === "register" && (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-[#52525B]">
                          Student Full Name
                        </label>
                        <input
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="e.g. Aarav Verma"
                          className="mt-1 w-full border border-[#E4E4E7] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#52525B]">
                          CBSE Class (5–12)
                        </label>
                        <select
                          value={gradeLevel}
                          onChange={(e) => setGradeLevel(Number(e.target.value))}
                          className="mt-1 w-full border border-[#E4E4E7] bg-white px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                        >
                          {[5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                            <option key={g} value={g}>
                              Class {g}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#52525B]">
                          Roll Number
                        </label>
                        <input
                          value={rollNumber}
                          onChange={(e) => setRollNumber(e.target.value)}
                          className="mt-1 w-full border border-[#E4E4E7] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#52525B]">
                          Target Board %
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
                      <label className="block text-xs font-medium text-[#52525B]">
                        School Name
                      </label>
                      <input
                        value={schoolName}
                        onChange={(e) => setSchoolName(e.target.value)}
                        className="mt-1 w-full border border-[#E4E4E7] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#52525B]">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@school.edu.in"
                    className="mt-1 w-full border border-[#E4E4E7] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#52525B]">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="mt-1 w-full border border-[#E4E4E7] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 bg-[#111111] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#FF4F00] disabled:opacity-50"
                >
                  {loading
                    ? "Please wait..."
                    : mode === "login"
                    ? "Sign in"
                    : "Create Student Account"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div id="recaptcha-container" />
              <div>
                <label className="block text-xs font-medium text-[#52525B]">
                  10-Digit Mobile Number (+91)
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="flex-1 border border-[#E4E4E7] px-3 py-2 text-sm tabular-nums focus:border-[#111111] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={loading}
                    className="border border-[#111111] bg-[#F7F7F8] px-4 py-2 text-xs font-semibold text-[#111111] hover:bg-[#111111] hover:text-white"
                  >
                    {otpSent ? "Resend OTP" : "Send OTP"}
                  </button>
                </div>
              </div>

              {devOtpHint && (
                <div className="border-l-2 border-[#FF4F00] bg-[#FFF5F0] px-3 py-2 text-xs text-[#111111] tabular-nums">
                  Local Dev OTP: <strong>{devOtpHint}</strong> (connect MSG91/Twilio
                  for live SMS)
                </div>
              )}

              {otpSent && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-[#52525B]">
                      Enter 6-Digit OTP
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="123456"
                      className="mt-1 w-full border border-[#E4E4E7] px-3 py-2 text-sm tracking-widest tabular-nums focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 bg-[#FF4F00] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#111111] disabled:opacity-50"
                  >
                    Verify OTP &amp; Sign In
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </>
              )}
            </form>
          )}

          <div className="mt-6 space-y-2 border-t border-[#E4E4E7] pt-5">
            <button
              type="button"
              onClick={() => handleQuickLogin("test.student@cbse10.in", "Test@2026")}
              disabled={loading}
              className="w-full border border-[#FF4F00] bg-[#FFF5F0] px-4 py-2 text-xs font-semibold text-[#111111] transition-colors hover:bg-[#FF4F00] hover:text-white"
            >
              Sign in as Test Student (Pre-loaded Progress &amp; Reports)
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin("demo@cbse10.in", "Demo@2026")}
              disabled={loading}
              className="w-full border border-[#E4E4E7] bg-[#F7F7F8] px-4 py-2 text-xs font-semibold text-[#111111] transition-colors hover:border-[#111111]"
            >
              Sign in with Fresh Demo Account (Class 10)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F7F8] px-6 py-12 text-xs text-[#52525B]">
          Loading sign-in...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
