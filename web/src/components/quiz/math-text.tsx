import { Fragment, useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { parseMathSegments } from "@/lib/parse-math-segments";

/**
 * Drop-in replacement for rendering plain question/option/explanation
 * text that may contain LaTeX math ($...$ inline, $$...$$ display) —
 * see parse-math-segments.ts for the exact convention. Text with no
 * "$" in it renders completely unchanged (same string, same
 * whitespace), so this is safe to use everywhere such text already
 * renders, with zero risk to existing content.
 */
export function MathText({ text, className }: { text: string; className?: string }) {
  const segments = useMemo(() => parseMathSegments(text), [text]);
  if (segments.length === 1 && segments[0].type === "text") {
    // No "$" at all — identical to rendering {text} directly, no wrapper.
    return <>{text}</>;
  }
  return (
    <span className={className}>
      {segments.map((seg, i) => {
        if (seg.type === "text") return <Fragment key={i}>{seg.value}</Fragment>;
        const html = renderMath(seg.value, seg.display);
        if (html == null) return <Fragment key={i}>{seg.display ? `$$${seg.value}$$` : `$${seg.value}$`}</Fragment>;
        return seg.display ? (
          <span key={i} className="my-1 block overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
          <span key={i} dangerouslySetInnerHTML={{ __html: html }} />
        );
      })}
    </span>
  );
}

function renderMath(latex: string, display: boolean): string | null {
  try {
    return katex.renderToString(latex, { displayMode: display, throwOnError: false, strict: "ignore" });
  } catch {
    // Malformed LaTeX in admin-entered content shouldn't ever take the
    // whole question down — fall back to showing the raw $...$ text.
    return null;
  }
}
