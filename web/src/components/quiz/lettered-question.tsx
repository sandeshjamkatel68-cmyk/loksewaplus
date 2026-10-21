import type { ParsedLetteredQuestion } from "@/lib/parse-lettered-question";
import { cn } from "@/lib/utils";
import { MathText } from "@/components/quiz/math-text";

/** Renders a question whose stem embeds lettered candidate sentences —
 *  "Which one is correct? (A) ... (B) ..." — as a short intro followed
 *  by a normal-weight list, instead of one run-on bold paragraph. */
export function LetteredQuestionBlock({ parsed, langNe }: { parsed: ParsedLetteredQuestion; langNe?: boolean }) {
  return (
    <div className="space-y-2.5">
      <p className={cn("whitespace-pre-line text-lg font-semibold", langNe && "lang-ne")}><MathText text={parsed.intro} /></p>
      <ul className="space-y-1.5 rounded-lg bg-muted/50 p-3.5 text-sm font-normal leading-relaxed sm:p-4">
        {parsed.items.map((item) => (
          <li key={item.label} className={cn("flex gap-2", langNe && "lang-ne")}>
            <span className="shrink-0 font-semibold">({item.label})</span>
            <span><MathText text={item.text} /></span>
          </li>
        ))}
      </ul>
    </div>
  );
}
