import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { getCurrentStudent } from "@/lib/auth";
import { getSubjectAndChapterAnyGrade } from "@/data/cbseAllGrades";

export async function POST(req: Request) {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { subjectId, chapterId, summaryLines } = (await req.json()) as {
      subjectId: string;
      chapterId: string;
      summaryLines?: string[];
    };

    const found = getSubjectAndChapterAnyGrade(subjectId, chapterId);
    if (!found) {
      return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GEMINI_API_KEY missing" }, { status: 500 });
    }

    const ai = new GoogleGenAI({ apiKey });
    const script =
      summaryLines && summaryLines.length > 0
        ? `Quick CBSE Class ${found.grade} revision for ${found.chapter.title}. ${summaryLines.join(" ")}`
        : `Welcome to VidyaMind AI quick revision for CBSE Class ${found.grade} ${found.subject.name}, chapter ${found.chapter.title}. Key focus areas are: ${found.chapter.keyTopics.join(", ")}. Remember to practice competency case studies and step-marking value points!`;

    const ttsModels = ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"];
    let lastErr: unknown;

    for (const model of ttsModels) {
      try {
        const interaction = await ai.interactions.create({
          model,
          input: `Read clearly and enthusiastically like a friendly Indian CBSE tutor: ${script}`,
          response_modalities: ["audio"],
          generation_config: {
            speech_config: [{ voice: "achernar", language: "en-IN" }],
          },
          stream: false,
        });

        const audio = interaction.output_audio;
        if (audio?.data) {
          return NextResponse.json({
            audioDataUrl: `data:${audio.mime_type || "audio/wav"};base64,${audio.data}`,
          });
        }
      } catch (err) {
        lastErr = err;
      }
    }

    throw lastErr ?? new Error("TTS model returned no audio");
  } catch (err) {
    console.error("AI Audio TTS error:", err);
    return NextResponse.json(
      { error: "AI Audio generation unavailable right now." },
      { status: 500 }
    );
  }
}
