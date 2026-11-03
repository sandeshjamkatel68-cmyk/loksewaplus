import { Fragment, useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { parseMathSegments } from "@/lib/parse-math-segments";
import { splitInlineImages } from "@/lib/parse-inline-images";

/**
 * Drop-in replacement for rendering plain question/option/explanation
 * text that may contain LaTeX math ($...$ inline, $$...$$ display,
 * see parse-math-segments.ts) and/or inline images ([[img:url]],
 * placed anywhere the admin's cursor was, see parse-inline-images.ts).
 * Text with neither renders completely unchanged (same string, same
 * whitespace), so this is safe to use everywhere such text already
 * renders, with zero risk to existing content.
 */
export function MathText({ text, className }: { text: string; className?: string }) {
  const imageSegments = useMemo(() => splitInlineImages(text), [text]);
  if (imageSegments.length === 1 && imageSegments[0].type === "text" && !imageSegments[0].value.includes("$")) {
    // No "$" and no image marker, identical to rendering {text} directly.
    return <>{text}</>;
  }
  return (
    <span className={className}>
      {imageSegments.map((seg, i) =>
        seg.type === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={i}
            src={seg.value}
            alt=""
            className="my-2 block max-h-80 w-auto max-w-full rounded-lg border border-border"
            style={seg.width && seg.height ? { aspectRatio: `${seg.width} / ${seg.height}` } : undefined}
          />
        ) : (
          <MathOnlyText key={i} text={seg.value} />
        ),
      )}
    </span>
  );
}

function MathOnlyText({ text }: { text: string }) {
  const segments = useMemo(() => parseMathSegments(text), [text]);
  if (segments.length === 1 && segments[0].type === "text") return <>{text}</>;
  return (
    <>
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
    </>
  );
}

function renderMath(latex: string, display: boolean): string | null {
  try {
    return katex.renderToString(latex, { displayMode: display, throwOnError: false, strict: "ignore" });
  } catch {
    // Malformed LaTeX in admin-entered content shouldn't ever take the
    // whole question down, fall back to showing the raw $...$ text.
    return null;
  }
}
