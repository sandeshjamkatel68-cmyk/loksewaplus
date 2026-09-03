import "server-only";
import { XMLParser } from "fast-xml-parser";
import { createAdminClient } from "@/lib/supabase/admin";

const RSS_URL = "https://gorkhapatraonline.com/rss";
const MAX_ITEMS = 12;
const MAX_MCQS = 10;
const MAX_QA_PER_SECTION = 5;

type RssItem = {
  title: string;
  link: string;
  description: string;
  pubDate: string;
  thumbnailUrl: string | null;
};

type AiArticleSummary = { title_en: string; body_en: string };
type AiMcq = {
  question_en: string;
  question_ne: string;
  options: { text_en: string; text_ne: string; correct: boolean }[];
};
type AiQaPair = { question_en: string; question_ne: string; answer_en: string; answer_ne: string };

export type GorkhapatraPullResult = {
  ok: boolean;
  newsInserted: number;
  mcqsDrafted: number;
  bastugatPublished: number;
  bisayagatPublished: number;
  skippedDuplicate: number;
  error?: string;
};

const EMPTY_COUNTS = { newsInserted: 0, mcqsDrafted: 0, bastugatPublished: 0, bisayagatPublished: 0 };

async function fetchRssItems(): Promise<RssItem[]> {
  const res = await fetch(RSS_URL, {
    headers: { "User-Agent": "LoksewaPlusBot/1.0 (+https://www.loksewaplus.com)" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`RSS fetch failed: ${res.status}`);
  const xml = await res.text();
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
  const parsed = parser.parse(xml);
  const rawItems = parsed?.rss?.channel?.item;
  const items: unknown[] = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : [];

  return items.slice(0, MAX_ITEMS).map((raw) => {
    const item = raw as Record<string, unknown>;
    const thumb = item["media:thumbnail"] as Record<string, unknown> | undefined;
    return {
      title: String(item.title ?? "").trim(),
      link: String(item.link ?? "").trim(),
      description: String(item.description ?? "").trim(),
      pubDate: String(item.pubDate ?? ""),
      thumbnailUrl: thumb?.["@_url"] ? String(thumb["@_url"]) : null,
    };
  }).filter((i) => i.title && i.link);
}

async function callGroq(prompt: string, apiKey: string): Promise<string> {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: "openai/gpt-oss-120b",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
      max_tokens: 6000,
    }),
  });
  if (!res.ok) throw new Error(`Groq error: ${res.status} ${(await res.text().catch(() => "")).slice(0, 200)}`);
  const data = await res.json();
  const content: string | undefined = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("Groq returned an empty response");
  return content;
}

function parseJsonLoose<T>(text: string): T | null {
  try {
    return JSON.parse(text) as T;
  } catch {
    const match = text.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]) as T;
    } catch {
      return null;
    }
  }
}

/**
 * Pulls the newest Gorkhapatra RSS items, skips ones already stored
 * (dedup by source_url), summarizes+drafts MCQs for the new ones via
 * one Groq call, and writes:
 *  - news as published current_affairs rows (short excerpt + real
 *    link back to gorkhapatraonline.com — not full-text reproduction)
 *  - MCQs as draft questions (ai_generated=true) + draft current_affairs
 *    rows daily (feeds the growing current-affairs practice bank, so
 *    this part runs every day), invisible to students until an admin
 *    reviews and publishes
 *  - the same MCQs additionally queue as draft gorkhapatra_entries rows,
 *    and bastugat/bisayagat Q&A publish directly — but ONLY on a
 *    Wednesday. The real Gorkhapatra GK column only ever runs on
 *    Wednesdays, and /app/app/gorkhapatra groups strictly by Wednesday
 *    date, so writing these on any other day would just be permanently
 *    invisible dead rows.
 */
export async function runGorkhapatraPull(): Promise<GorkhapatraPullResult> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return { ok: false, ...EMPTY_COUNTS, skippedDuplicate: 0, error: "GROQ_API_KEY not configured" };
  }

  const admin = createAdminClient();

  let items: RssItem[];
  try {
    items = await fetchRssItems();
  } catch (e) {
    return { ok: false, ...EMPTY_COUNTS, skippedDuplicate: 0, error: (e as Error).message };
  }
  if (items.length === 0) {
    return { ok: true, ...EMPTY_COUNTS, skippedDuplicate: 0, error: "No RSS items found" };
  }

  const { data: existing } = await admin
    .from("current_affairs")
    .select("source_url")
    .in("source_url", items.map((i) => i.link));
  const existingUrls = new Set((existing ?? []).map((r) => r.source_url));

  const newItems = items.filter((i) => !existingUrls.has(i.link));
  const skippedDuplicate = items.length - newItems.length;
  if (newItems.length === 0) {
    return { ok: true, ...EMPTY_COUNTS, skippedDuplicate };
  }

  const prompt = `You are helping a Nepal Loksewa (civil service) exam-prep app process today's Gorkhapatra news headlines.

Here are ${newItems.length} Nepali news items (title + short excerpt):
${newItems.map((it, i) => `${i + 1}. ${it.title}\n${it.description}`).join("\n\n")}

IMPORTANT: every question must stand alone — never reference "the first item", "the news above", or any numbering from this list. State the actual subject (place/person/organization) in the question itself.

Respond with ONLY a JSON object, no other text, in this exact shape:
{
  "articles": [ { "title_en": "<short factual English summary title, NOT a literal translation>", "body_en": "<a full, readable paragraph (5-8 sentences) covering who/what/when/where/why and any relevant numbers or quotes — written in your own words as a real news-style paragraph, NOT a verbatim translation of the original Nepali text>" }, ... one per item, same order ],
  "mcqs": [ { "question_en": "...", "question_ne": "...", "options": [ {"text_en":"...","text_ne":"...","correct":true}, {"text_en":"...","text_ne":"...","correct":false}, {"text_en":"...","text_ne":"...","correct":false}, {"text_en":"...","text_ne":"...","correct":false} ] }, ... up to ${MAX_MCQS} questions testing factual recall of these events, each with exactly 4 options and exactly one correct:true ],
  "bastugat": [ { "question_en": "...", "question_ne": "...", "answer_en": "<short, one-line factual answer>", "answer_ne": "..." }, ... up to ${MAX_QA_PER_SECTION} short objective Q&A pairs (crisp one-fact recall, e.g. "Who/What/When/How much") ],
  "bisayagat": [ { "question_en": "...", "question_ne": "...", "answer_en": "<answer with 1 sentence of subject-matter context, not just the bare fact>", "answer_ne": "..." }, ... up to ${MAX_QA_PER_SECTION} subject-wise Q&A pairs giving slightly more background/context than bastugat, not just a bare fact ]
}`;

  let aiText: string;
  try {
    aiText = await callGroq(prompt, apiKey);
  } catch (e) {
    return { ok: false, ...EMPTY_COUNTS, skippedDuplicate, error: (e as Error).message };
  }

  const parsed = parseJsonLoose<{ articles: AiArticleSummary[]; mcqs: AiMcq[]; bastugat: AiQaPair[]; bisayagat: AiQaPair[] }>(aiText);
  if (!parsed || !Array.isArray(parsed.articles)) {
    return { ok: false, ...EMPTY_COUNTS, skippedDuplicate, error: "Couldn't parse AI response" };
  }

  const today = new Date().toISOString().slice(0, 10);
  const isWednesdayToday = new Date().getUTCDay() === 3;
  let newsInserted = 0;
  for (let i = 0; i < newItems.length; i++) {
    const item = newItems[i];
    const summary = parsed.articles[i];
    const { error } = await admin.from("current_affairs").insert({
      title_en: summary?.title_en?.trim() || item.title,
      title_ne: item.title,
      body_en: summary?.body_en?.trim() || null,
      body_ne: item.description || null,
      event_date: today,
      source_url: item.link,
      image_url: item.thumbnailUrl,
      status: "published",
      content_type: "news",
    });
    if (!error) newsInserted++;
  }

  let mcqsDrafted = 0;
  const mcqs = Array.isArray(parsed.mcqs) ? parsed.mcqs.slice(0, MAX_MCQS) : [];
  for (const mcq of mcqs) {
    if (!mcq.question_en || !Array.isArray(mcq.options) || mcq.options.length !== 4) continue;
    if (mcq.options.filter((o) => o.correct).length !== 1) continue;

    const { data: question, error: qErr } = await admin
      .from("questions")
      .insert({
        type: "mcq_single",
        question_en: mcq.question_en,
        question_ne: mcq.question_ne || mcq.question_en,
        explanation_en: "",
        explanation_ne: "",
        difficulty: "medium",
        marks: 2,
        negative_marks: 0,
        status: "in_review",
        ai_generated: true,
      })
      .select("id")
      .single();
    if (qErr || !question) continue;

    const labels = ["A", "B", "C", "D"] as const;
    const optionRows = mcq.options.map((o, idx) => ({
      question_id: question.id,
      label: labels[idx],
      text_en: o.text_en,
      text_ne: o.text_ne || o.text_en,
      is_correct: o.correct,
      sort_order: idx,
    }));
    const { error: optErr } = await admin.from("question_options").insert(optionRows);
    if (optErr) continue;

    const { error: caErr } = await admin.from("current_affairs").insert({
      title_en: mcq.question_en,
      title_ne: mcq.question_ne || mcq.question_en,
      event_date: today,
      status: "draft",
      content_type: "mcq",
      question_id: question.id,
    });

    // Also queues in the Gorkhapatra MCQ tab (web/src/app/app/gorkhapatra)
    // — same question, same draft-until-reviewed gate, just a second
    // place it surfaces once approved. Only meaningful on a Wednesday:
    // that page groups strictly by Wednesday date and filters out
    // everything else (the real Gorkhapatra GK column is Wednesday-only),
    // so writing one on a Monday would just be a permanently-invisible row.
    let gpErr: { message: string } | null = null;
    if (isWednesdayToday) {
      ({ error: gpErr } = await admin.from("gorkhapatra_entries").insert({
        section: "mcq",
        published_date: today,
        question_id: question.id,
        question_en: "",
        question_ne: "",
        answer_en: "",
        answer_ne: "",
        status: "draft",
        sort_order: mcqsDrafted,
      }));
    }

    if (!caErr && !gpErr) mcqsDrafted++;
  }

  // Bastugat/bisayagat are plain reference Q&A, not part of any scored
  // exam set — same risk tier as the news teasers (a stated fact +
  // answer, not a graded question), so these auto-publish like news
  // does, unlike the MCQs above which feed a real timed practice exam.
  // Wednesday-only for the same reason as the gorkhapatra_entries MCQ
  // insert above — the page these feed only ever shows Wednesday content.
  let bastugatPublished = 0;
  let bisayagatPublished = 0;
  if (isWednesdayToday) {
    for (const qa of (Array.isArray(parsed.bastugat) ? parsed.bastugat.slice(0, MAX_QA_PER_SECTION) : [])) {
      if (!qa.question_en || !qa.answer_en) continue;
      const { error } = await admin.from("gorkhapatra_entries").insert({
        section: "bastugat",
        published_date: today,
        question_en: qa.question_en,
        question_ne: qa.question_ne || qa.question_en,
        answer_en: qa.answer_en,
        answer_ne: qa.answer_ne || qa.answer_en,
        status: "published",
        sort_order: bastugatPublished,
      });
      if (!error) bastugatPublished++;
    }

    for (const qa of (Array.isArray(parsed.bisayagat) ? parsed.bisayagat.slice(0, MAX_QA_PER_SECTION) : [])) {
      if (!qa.question_en || !qa.answer_en) continue;
      const { error } = await admin.from("gorkhapatra_entries").insert({
        section: "bisayagat",
        published_date: today,
        question_en: qa.question_en,
        question_ne: qa.question_ne || qa.question_en,
        answer_en: qa.answer_en,
        answer_ne: qa.answer_ne || qa.answer_en,
        status: "published",
        sort_order: bisayagatPublished,
      });
      if (!error) bisayagatPublished++;
    }
  }

  return { ok: true, newsInserted, mcqsDrafted, bastugatPublished, bisayagatPublished, skippedDuplicate };
}
