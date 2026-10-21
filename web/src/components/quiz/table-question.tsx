import type { ParsedTableQuestion } from "@/lib/parse-table-question";
import { cn } from "@/lib/utils";
import { MathText } from "@/components/quiz/math-text";

/** Renders a parsed data-interpretation table (TABLE:/QUESTION:) as a
 *  real scrollable HTML table, same visual family as the passage and
 *  match-question blocks, followed by the actual question kept bold
 *  and short. Cell values go through MathText too — a data table can
 *  legitimately hold a formula in a header or cell. */
export function TableQuestionBlock({ parsed, langNe }: { parsed: ParsedTableQuestion; langNe?: boolean }) {
  return (
    <div className="space-y-3">
      {parsed.intro && (
        <p className={cn("text-sm text-muted-foreground", langNe && "lang-ne")}><MathText text={parsed.intro} /></p>
      )}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-max text-sm">
          <thead>
            <tr className="bg-muted/50">
              {parsed.headers.map((h, i) => (
                <th key={i} className={cn("whitespace-nowrap px-3 py-2 text-left font-semibold", langNe && "lang-ne")}>
                  <MathText text={h} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {parsed.rows.map((row, i) => (
              <tr key={i} className="border-t border-border">
                {row.map((cell, j) => (
                  <td key={j} className={cn("whitespace-nowrap px-3 py-2", langNe && "lang-ne")}>
                    <MathText text={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={cn("whitespace-pre-line text-lg font-semibold", langNe && "lang-ne")}>
        <MathText text={parsed.question} />
      </p>
    </div>
  );
}
