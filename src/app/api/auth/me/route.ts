import { NextResponse } from "next/server";
import { clearSessionCookie, getCurrentStudent } from "@/lib/auth";

export async function GET() {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ student: null }, { status: 401 });
  }
  return NextResponse.json({ student });
}

export async function POST() {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
