import type { ParsedMatchQuestion } from "@/lib/parse-match-question";
import { cn } from "@/lib/utils";
import { MathText } from "@/components/quiz/math-text";

/**
 * Renders a parsed "match the pairs" question as a two-column table
 * instead of raw A)/B)/C)/D) text — those letters otherwise collide
 * visually with the lettered answer-option circles below the question.
 */
export function MatchQuestionTable({ parsed, langNe }: { parsed: ParsedMatchQuestion; langNe?: boolean }) {
  return (
    <div className="space-y-3">
      {parsed.intro.map((line, i) => (
        <p key={i} className={cn("font-semibold", langNe && "lang-ne")}>
          <MathText text={line} />
        </p>
      ))}
      <div className="overflow-hidden rounded-lg border border-border">
        <table className="w-full text-sm">
          <tbody>
            {parsed.pairs.map((pair, i) => (
              <tr key={i} className={i > 0 ? "border-t border-border" : undefined}>
                <td className={cn("w-1/2 px-3 py-2 align-top font-medium", langNe && "lang-ne")}><MathText text={pair.left} /></td>
                <td className={cn("w-1/2 px-3 py-2 align-top text-muted-foreground", langNe && "lang-ne")}><MathText text={pair.right} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
