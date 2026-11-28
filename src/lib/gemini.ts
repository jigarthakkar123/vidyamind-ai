import { GoogleGenAI } from "@google/genai";

const MODELS = ["gemini-4-hydrogen", "gemini-3.5-flash-lite", "gemini-4-argon"];

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in .env.local");
  }
  return new GoogleGenAI({ apiKey });
}

async function createWithFallback(
  params: Record<string, unknown>
): Promise<{ id: string; output_text?: string | null }> {
  const ai = getClient();
  let lastErr: unknown;
  for (const model of MODELS) {
    try {
      const res = await ai.interactions.create({
        ...params,
        model,
        stream: false,
      } as Parameters<GoogleGenAI["interactions"]["create"]>[0]);
      return res as unknown as { id: string; output_text?: string | null };
    } catch (err: unknown) {
      lastErr = err;
      const status = (err as { status?: number })?.status;
      if (status === 503 || status === 429) {
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

export async function generateStructuredJson<T>(
  prompt: string,
  schema: Record<string, unknown>,
  systemInstruction?: string
): Promise<T> {
  const response = await createWithFallback({
    input: prompt,
    system_instruction:
      systemInstruction ??
      "You are an expert CBSE Class 10 NCERT curriculum designer and examiner. Strictly follow NCERT Class 10 syllabus and NEP 2020 Competency-Based Education standards. Return valid JSON matching the schema.",
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema,
    },
  });

  const raw = response.output_text;
  if (!raw) {
    throw new Error("Empty response from Gemini API");
  }
  return JSON.parse(raw) as T;
}

export async function socraticTutorTurn(params: {
  subjectName: string;
  chapterTitle: string;
  keyTopics: string[];
  studentMessage: string;
  languageMode: "english" | "hinglish";
  previousInteractionId?: string | null;
}): Promise<{ reply: string; interactionId: string }> {
  const langRule =
    params.languageMode === "hinglish"
      ? "Respond in natural, clear Hinglish (Hindi concepts explained in Latin script mixed with accurate NCERT English terminology) so a Class 10 Indian student grasps it effortlessly."
      : "Respond in clear, encouraging academic English using exact NCERT Class 10 terminology.";

  const systemInstruction = `You are VidyaMind Socratic Tutor for CBSE Class 10 (${params.subjectName} — Chapter: ${params.chapterTitle}).
Key NCERT Topics: ${params.keyTopics.join(", ")}.
Pedagogy Rules:
1. NEVER give away the complete final answer immediately when a student asks how to solve a problem. Instead, guide them with 1–2 concise Socratic counter-questions or a small hint so they think actively.
2. If the student asks for a concept explanation, explain it intuitively in 3–5 crisp sentences with a real-life Indian context example, then ask one quick check-for-understanding question.
3. Stay strictly within CBSE Class 10 NCERT scope.
4. ${langRule}`;

  const response = await createWithFallback({
    input: params.studentMessage,
    system_instruction: systemInstruction,
    ...(params.previousInteractionId
      ? { previous_interaction_id: params.previousInteractionId }
      : {}),
  });

  return {
    reply: response.output_text ?? "Let us break this down step by step. What is given in the question?",
    interactionId: response.id,
  };
}

export interface StepMarkItem {
  stepNumber: number;
  criterion: string;
  marksAwarded: number;
  maxMarks: number;
  feedback: string;
  status: "full" | "partial" | "missing";
}

export interface GradeResult {
  totalAwarded: number;
  maxMarks: number;
  percentage: number;
  recognizedAnswer: string;
  stepBreakdown: StepMarkItem[];
  missingValuePoints: string[];
  idealCbseAnswer: string;
  improvementTip: string;
}

export async function gradeCbseAnswer(params: {
  subjectName: string;
  chapterTitle: string;
  question: string;
  maxMarks: number;
  studentText?: string;
  imageBase64?: string;
  imageMimeType?: string;
}): Promise<GradeResult> {
  const promptText = `You are a strict yet constructive CBSE Class 10 Board Examiner.
Subject: ${params.subjectName}
Chapter: ${params.chapterTitle}
Question (${params.maxMarks} Marks): ${params.question}
${params.studentText ? `Student's Typed Answer:\n${params.studentText}` : "The student uploaded a handwritten answer image."}

Evaluate strictly using the official CBSE Step-Marking & Value-Point Scheme:
- Award step marks for: Formula/Principle (+1), Correct Substitution/Diagram/Value Point (+1), Calculation/Explanation & SI Units/Conclusion.
- If an image is provided, first transcribe what the student wrote in 'recognizedAnswer'.
- Return exact JSON matching the schema.`;

  const inputPayload =
    params.imageBase64 && params.imageMimeType
      ? [
          { type: "text" as const, text: promptText },
          {
            type: "image" as const,
            data: params.imageBase64,
            mime_type: params.imageMimeType,
          },
        ]
      : promptText;

  const schema = {
    type: "object",
    properties: {
      totalAwarded: { type: "number" },
      maxMarks: { type: "number" },
      percentage: { type: "number" },
      recognizedAnswer: { type: "string" },
      stepBreakdown: {
        type: "array",
        items: {
          type: "object",
          properties: {
            stepNumber: { type: "number" },
            criterion: { type: "string" },
            marksAwarded: { type: "number" },
            maxMarks: { type: "number" },
            feedback: { type: "string" },
            status: { type: "string", enum: ["full", "partial", "missing"] },
          },
          required: ["stepNumber", "criterion", "marksAwarded", "maxMarks", "feedback", "status"],
        },
      },
      missingValuePoints: { type: "array", items: { type: "string" } },
      idealCbseAnswer: { type: "string" },
      improvementTip: { type: "string" },
    },
    required: [
      "totalAwarded",
      "maxMarks",
      "percentage",
      "recognizedAnswer",
      "stepBreakdown",
      "missingValuePoints",
      "idealCbseAnswer",
      "improvementTip",
    ],
  };

  const response = await createWithFallback({
    input: inputPayload,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema,
    },
  });

  const raw = response.output_text;
  if (!raw) {
    throw new Error("Empty grading response from Gemini");
  }
  return JSON.parse(raw) as GradeResult;
}
