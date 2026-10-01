"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Mail, MessageCircle, X } from "lucide-react";

const DISMISS_KEY = "lsp-chat-widget-last-dismissed";
const AUTO_OPEN_DELAY_MS = 20_000; // give a visitor real time on the page first
const DONT_REPEAT_FOR_MS = 24 * 60 * 60 * 1000; // once dismissed, don't auto-pop again same day

const WHATSAPP_NUMBERS = [
  { label: "981-4509194", href: "https://wa.me/9779814509194" },
  { label: "986-5502859", href: "https://wa.me/9779865502859" },
];
const EMAIL = "sandeshjamkatel68@gmail.com";

/** A chat-bubble widget, same shape as Intercom/Crisp/Tawk.to — but it
 *  never pretends to be a live AI/human chat. Tapping a reply opens a
 *  real WhatsApp thread or a real email draft; there's no backend
 *  behind the "chat" at all, so it never promises something it can't
 *  deliver. Public marketing pages only (gated by pathname below) —
 *  never inside the authenticated app or admin, where it would just
 *  be noise over real product UI. */
export function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const isPublicPage =
    !!pathname &&
    !pathname.startsWith("/app") &&
    !pathname.startsWith("/admin") &&
    !pathname.startsWith("/signin") &&
    !pathname.startsWith("/signup") &&
    !pathname.startsWith("/mfa") &&
    !pathname.startsWith("/forgot") &&
    !pathname.startsWith("/reset") &&
    !pathname.startsWith("/qr-");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isPublicPage) return;
    let lastDismissed = 0;
    try {
      lastDismissed = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
    } catch {
      // localStorage blocked — just don't auto-open rather than crash.
      return;
    }
    if (Date.now() - lastDismissed < DONT_REPEAT_FOR_MS) return;
    const timer = setTimeout(() => setOpen(true), AUTO_OPEN_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isPublicPage, pathname]);

  function dismiss() {
    setOpen(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Best-effort only — a failed write just means it may pop up again.
    }
  }

  if (!mounted || !isPublicPage) return null;

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {open && (
        <div
          role="dialog"
          aria-label="Chat with Loksewa Plus"
          className="w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
        >
          <div className="flex items-center justify-between bg-ink px-4 py-3 text-paper">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15">
                <MessageCircle className="size-4.5" />
              </span>
              <div>
                <p className="text-sm font-semibold">Loksewa Plus</p>
                <p className="text-xs text-paper/70">Usually replies within a few hours</p>
              </div>
            </div>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Close chat"
              className="shrink-0 rounded-full p-1 text-paper/70 hover:bg-white/10 hover:text-paper"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="space-y-3 p-4">
            <p className="rounded-xl rounded-tl-sm bg-muted px-3.5 py-2.5 text-sm leading-relaxed">
              👋 Deciding which exam to prepare for, or have a question about a syllabus or a question? Message us
              directly — a real person replies, not a bot.
            </p>

            <div className="grid gap-2">
              {WHATSAPP_NUMBERS.map((n) => (
                <a
                  key={n.href}
                  href={n.href}
                  target="_blank"
                  rel="noreferrer"
                  onClick={dismiss}
                  className="flex items-center justify-center gap-2 rounded-lg border border-correct/40 bg-correct/10 px-3 py-2.5 text-sm font-medium text-correct-fg hover:bg-correct/20"
                >
                  <MessageCircle className="size-4" /> WhatsApp {n.label}
                </a>
              ))}
              <a
                href={`mailto:${EMAIL}`}
                onClick={dismiss}
                className="flex items-center justify-center gap-2 rounded-lg border border-border px-3 py-2.5 text-sm font-medium hover:bg-muted"
              >
                <Mail className="size-4" /> Email us
              </a>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close chat" : "Chat with us"}
        className="flex size-14 items-center justify-center rounded-full bg-ink text-paper shadow-lg transition-transform hover:scale-105"
      >
        {open ? <X className="size-6" /> : <MessageCircle className="size-6" />}
      </button>
    </div>
  );
}
