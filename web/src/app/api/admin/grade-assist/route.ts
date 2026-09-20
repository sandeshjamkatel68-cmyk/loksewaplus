import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";

const BodySchema = z.object({
  questionEn: z.string().max(5000),
  questionNe: z.string().max(5000),
  rubric: z
    .array(z.object({ criterionEn: z.string().max(1000), criterionNe: z.string().max(1000), points: z.number().min(0).max(1000) }))
    .max(30),
  modelAnswerEn: z.string().max(10000),
  modelAnswerNe: z.string().max(10000),
  candidateAnswer: z.string().max(20000),
  maxMarks: z.number().min(0).max(1000),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (!profile || !["reviewer", "admin"].includes(profile.role)) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const limited = await rateLimit(request, "grade-assist", 30, 3600, user.id);
  if (limited) return limited;

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "AI grading assist isn't configured (missing GROQ_API_KEY)." }, { status: 502 });
  }

  const parsedBody = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsedBody.success) {
    return NextResponse.json({ error: "Invalid grading request." }, { status: 400 });
  }
  const body = parsedBody.data;
  const rubricText = body.rubric.length
    ? body.rubric.map((r) => `- ${r.criterionEn || r.criterionNe} (${r.points} pts)`).join("\n")
    : "No rubric provided — grade holistically against the model answer.";

  const prompt = `You are grading a Loksewa (Nepal civil service exam) subjective answer.

Question (English): ${body.questionEn}
Question (Nepali): ${body.questionNe}

Rubric:
${rubricText}

Model answer (English): ${body.modelAnswerEn || "(none provided)"}
Model answer (Nepali): ${body.modelAnswerNe || "(none provided)"}

Maximum marks: ${body.maxMarks}

Candidate's answer:
"""
${body.candidateAnswer}
"""

Grade the candidate's answer against the rubric and model answer. Respond with ONLY a JSON object, no other text, in this exact shape:
{"marks": <number between 0 and ${body.maxMarks}>, "feedback": "<2-3 sentence written feedback for the candidate>"}`;

  let aiResponse: Response;
  try {
    aiResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-120b",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.2,
        max_tokens: 400,
      }),
    });
  } catch {
    return NextResponse.json({ error: "Couldn't reach the AI grading service." }, { status: 502 });
  }

  if (!aiResponse.ok) {
    console.error("grade-assist upstream error", aiResponse.status, await aiResponse.text().catch(() => ""));
    return NextResponse.json({ error: `AI grading service error (${aiResponse.status}).` }, { status: 502 });
  }

  const data = await aiResponse.json();
  const content: string | undefined = data.choices?.[0]?.message?.content;
  if (!content) {
    return NextResponse.json({ error: "AI grading service returned an empty response." }, { status: 502 });
  }

  let parsed: { marks: number; feedback: string } | null = null;
  try {
    parsed = JSON.parse(content);
  } catch {
    const match = content.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        parsed = JSON.parse(match[0]);
      } catch {
        parsed = null;
      }
    }
  }

  if (!parsed || typeof parsed.marks !== "number" || typeof parsed.feedback !== "string") {
    return NextResponse.json({ error: "Couldn't parse the AI grading response." }, { status: 502 });
  }

  const marks = Math.max(0, Math.min(body.maxMarks, parsed.marks));
  return NextResponse.json({ marks, feedback: parsed.feedback });
}
