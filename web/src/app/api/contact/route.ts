import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Stores every submission regardless of whether outbound email is
 * configured — Resend requires a verified sending domain to work in
 * production, which is a manual setup step, so the contact form must
 * not depend on it to "work". If RESEND_API_KEY + CONTACT_TO_EMAIL are
 * set, it also emails the message; if not, the submission still lands
 * in contact_messages for staff to read in /admin/contact.
 */
export async function POST(request: Request) {
  const limited = await rateLimit(request, "contact", 5, 3600);
  if (limited) return limited;

  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  // Honeypot: a real visitor never fills this hidden field in.
  const website = typeof body.website === "string" ? body.website.trim() : "";

  if (website) return NextResponse.json({ ok: true });

  if (!name || name.length > 200) {
    return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
  }
  if (!email || email.length > 320 || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Please enter a valid email." }, { status: 400 });
  }
  if (!message || message.length > 5000) {
    return NextResponse.json({ error: "Please enter a message under 5000 characters." }, { status: 400 });
  }

  const supabase = await createClient();
  const { error } = await supabase.from("contact_messages").insert({ name, email, message });
  if (error) {
    console.error("contact_messages insert failed", error);
    return NextResponse.json({ error: "Couldn't send your message. Please try again." }, { status: 502 });
  }

  const resendKey = process.env.RESEND_API_KEY;
  const toEmail = process.env.CONTACT_TO_EMAIL;
  if (resendKey && toEmail) {
    try {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: "Loksewa Plus <onboarding@resend.dev>",
          to: toEmail,
          reply_to: email,
          subject: `Contact form: ${name}`,
          text: `From: ${name} <${email}>\n\n${message}`,
        }),
      });
    } catch (e) {
      // The message is already saved — email is a best-effort extra,
      // not something a visitor's submission should fail over.
      console.error("contact email send failed", e);
    }
  }

  return NextResponse.json({ ok: true });
}
