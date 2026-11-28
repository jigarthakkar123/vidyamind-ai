"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  FileBarChart2,
  FileCheck2,
  LogOut,
  Menu,
  RotateCw,
  User,
  X,
} from "lucide-react";

interface NavbarProps {
  studentName?: string;
  rollNumber?: string;
  targetPercentage?: number;
  avatarUrl?: string;
}

export function Navbar({
  studentName,
  rollNumber,
  targetPercentage,
  avatarUrl,
}: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/me", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const navLinks = [
    { href: "/", label: "Curriculum", icon: BookOpen },
    { href: "/mock-exam", label: "Mock Exam", icon: FileCheck2 },
    { href: "/review", label: "Review", icon: RotateCw },
    { href: "/reports", label: "1-Click Reports", icon: FileBarChart2 },
  ];

  return (
    <header className="no-print border-b border-[#E4E4E7] bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <span className="inline-block h-3 w-3 bg-[#FF4F00]" />
            <span className="text-base font-semibold tracking-tight text-[#111111]">
              VidyaMind
            </span>
            <span className="hidden border-l border-[#E4E4E7] pl-3 text-xs font-medium text-[#52525B] tabular-nums sm:inline">
              CBSE · NCERT
            </span>
          </Link>

          <nav className="hidden items-center gap-5 lg:flex">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium transition-colors ${
                    active
                      ? "text-[#FF4F00]"
                      : "text-[#52525B] hover:text-[#111111]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {studentName && (
            <>
              <Link
                href="/profile"
                className="hidden items-center gap-2.5 text-right hover:opacity-80 lg:flex"
              >
                <div>
                  <div className="flex items-center justify-end gap-1.5 whitespace-nowrap text-sm font-medium text-[#111111]">
                    {!avatarUrl && <User className="h-3.5 w-3.5 text-[#52525B]" />}
                    {studentName}
                  </div>
                  <div className="whitespace-nowrap text-xs text-[#52525B] tabular-nums">
                    Roll {rollNumber || "X-101"} · Target {targetPercentage || 95}%
                  </div>
                </div>
                {avatarUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={avatarUrl}
                    alt={studentName}
                    className="h-8 w-8 border border-[#111111] object-cover"
                  />
                )}
              </Link>
              <button
                onClick={handleLogout}
                className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap border border-[#E4E4E7] px-3 py-1.5 text-xs font-medium text-[#111111] transition-colors hover:border-[#111111] lg:flex"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </>
          )}

          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((v) => !v)}
            className="border border-[#E4E4E7] p-2 text-[#111111] lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile & Tablet Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E4E4E7] bg-[#F7F7F8] px-4 py-4 lg:hidden">
          <div className="grid gap-2">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2 border px-3 py-2.5 text-sm font-medium ${
                    active
                      ? "border-[#111111] bg-white text-[#FF4F00]"
                      : "border-[#E4E4E7] bg-white text-[#111111]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
          {studentName && (
            <div className="mt-4 flex items-center justify-between border-t border-[#E4E4E7] pt-3">
              <Link
                href="/profile"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5"
              >
                {avatarUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={avatarUrl}
                    alt={studentName}
                    className="h-8 w-8 border border-[#111111] object-cover"
                  />
                )}
                <div>
                  <div className="text-xs font-semibold text-[#111111]">
                    {studentName} · <span className="text-[#FF4F00]">Edit Profile</span>
                  </div>
                  <div className="text-[11px] text-[#52525B] tabular-nums">
                    Roll {rollNumber || "X-101"} · Target {targetPercentage || 95}%
                  </div>
                </div>
              </Link>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 border border-[#111111] bg-white px-3 py-1.5 text-xs font-semibold text-[#111111]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
