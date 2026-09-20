"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function ContactFormPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message, website }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setStatus("sent");
    } catch (e) {
      setStatus("error");
      setError((e as Error).message);
    }
  }

  return (
    <div className="min-h-screen bg-paper text-ink" data-theme="light">
      <header className="border-b border-border bg-paper/90 px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-lg bg-ink font-headline text-sm font-bold text-paper">L+</span>
            <span className="font-headline text-lg font-semibold">Loksewa Plus</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="font-headline text-3xl font-semibold sm:text-4xl">Contact us</h1>
        <p className="mt-3 text-slate">
          Found a bug, have a question, or want to suggest an exam category? Send it here — we read every message.
        </p>

        <Card className="mt-8 p-6 sm:p-8">
          {status === "sent" ? (
            <div className="flex flex-col items-center py-8 text-center">
              <CheckCircle2 className="size-10 text-correct-fg" />
              <p className="mt-3 font-headline text-lg font-semibold">Message sent</p>
              <p className="mt-1 text-sm text-slate">Thanks — we'll get back to you at {email}.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="name" className="text-sm font-medium">Name</label>
                <Input id="name" className="mt-1.5" value={name} onChange={(e) => setName(e.target.value)} required maxLength={200} />
              </div>
              <div>
                <label htmlFor="email" className="text-sm font-medium">Email</label>
                <Input id="email" type="email" className="mt-1.5" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={320} />
              </div>
              <div>
                <label htmlFor="message" className="text-sm font-medium">Message</label>
                <textarea
                  id="message"
                  className="mt-1.5 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  rows={6}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  maxLength={5000}
                />
              </div>
              {/* Honeypot: hidden from real visitors, bots that fill every field trip it. */}
              <input
                type="text"
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                className="absolute left-[-9999px]"
                aria-hidden="true"
              />

              {status === "error" && <p className="text-sm text-wrong-fg">{error}</p>}

              <Button type="submit" size="lg" disabled={status === "sending"} className="w-full sm:w-auto">
                {status === "sending" ? <Loader2 className="size-4 animate-spin" /> : "Send message"}
              </Button>
            </form>
          )}
        </Card>

        <p className="mt-6 text-center text-sm text-slate">
          Prefer email? Write to{" "}
          <a href="mailto:sandeshjamkatel68@gmail.com" className="text-secondary-fg underline">
            sandeshjamkatel68@gmail.com
          </a>
        </p>
      </main>
    </div>
  );
}
