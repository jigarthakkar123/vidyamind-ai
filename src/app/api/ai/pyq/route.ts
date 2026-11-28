import { NextResponse } from "next/server";
import { getCurrentStudent } from "@/lib/auth";
import { getSubjectAndChapterAnyGrade } from "@/data/cbseAllGrades";
import { generateStructuredJson } from "@/lib/gemini";

export async function POST(req: Request) {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { subjectId, chapterId, marks = 3 } = (await req.json()) as {
      subjectId: string;
      chapterId: string;
      marks?: number;
    };

    const found = getSubjectAndChapterAnyGrade(subjectId, chapterId);
    if (!found) {
      return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
    }

    const targetMarks = marks === 5 ? 5 : marks === 2 ? 2 : 3;
    const prompt = `Generate a realistic CBSE Class ${found.grade} Past-Year Board Question (PYQ style from 2016–2025 CBSE Delhi/Outside-Delhi/Compartment papers) for ${found.subject.name}, Chapter "${found.chapter.title}" (Topics: ${found.chapter.keyTopics.join(", ")}).
Marks: ${targetMarks}.
Return:
1. yearBadge: e.g. "CBSE 2024 · Set 2 (Delhi) · ${targetMarks} Marks"
2. question: Authentic CBSE board question text
3. marks: ${targetMarks}
4. valuePoints: Official CBSE marking scheme checkpoints (${targetMarks} points)
5. commonMistake: 1 crisp sentence explaining the #1 mistake CBSE examiners report on this question.`;

    const schema = {
      type: "object",
      properties: {
        yearBadge: { type: "string" },
        question: { type: "string" },
        marks: { type: "number" },
        valuePoints: { type: "array", items: { type: "string" } },
        commonMistake: { type: "string" },
      },
      required: ["yearBadge", "question", "marks", "valuePoints", "commonMistake"],
    };

    const data = await generateStructuredJson(prompt, schema);
    return NextResponse.json(data);
  } catch (err) {
    console.error("PYQ generation error:", err);
    return NextResponse.json(
      { error: "Failed to generate CBSE PYQ." },
      { status: 500 }
    );
  }
}
