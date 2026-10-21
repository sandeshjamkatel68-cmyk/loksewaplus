import type { ParsedShapeCommand, ParsedShapeQuestion } from "@/lib/parse-shape-question";
import { cn } from "@/lib/utils";
import { MathText } from "@/components/quiz/math-text";

const BOX = 120;
const PAD = 16;

function ShapeSvg({ shape }: { shape: ParsedShapeCommand }) {
  const { kind, params, label } = shape;
  const cx = BOX / 2;
  const cy = BOX / 2;
  const labelEl = label && (
    <text x={cx} y={BOX - 4} textAnchor="middle" fontSize="11" fill="currentColor" className="font-medium">
      {label}
    </text>
  );

  if (kind === "circle") {
    const r = Math.min((params.radius ?? 5) * 6, BOX / 2 - PAD / 2);
    return (
      <svg viewBox={`0 0 ${BOX} ${BOX}`} className="size-28 shrink-0 text-foreground">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeWidth="2" />
        {labelEl}
      </svg>
    );
  }

  if (kind === "square") {
    const side = Math.min((params.side ?? 8) * 6, BOX - PAD * 2);
    const x = cx - side / 2;
    const y = cy - side / 2;
    return (
      <svg viewBox={`0 0 ${BOX} ${BOX}`} className="size-28 shrink-0 text-foreground">
        <rect x={x} y={y} width={side} height={side} fill="none" stroke="currentColor" strokeWidth="2" />
        {labelEl}
      </svg>
    );
  }

  if (kind === "rectangle") {
    const w = Math.min((params.width ?? 10) * 6, BOX - PAD * 2);
    const h = Math.min((params.height ?? 6) * 6, BOX - PAD * 2);
    const x = cx - w / 2;
    const y = cy - h / 2;
    return (
      <svg viewBox={`0 0 ${BOX} ${BOX}`} className="size-28 shrink-0 text-foreground">
        <rect x={x} y={y} width={w} height={h} fill="none" stroke="currentColor" strokeWidth="2" />
        {labelEl}
      </svg>
    );
  }

  if (kind === "triangle") {
    const base = Math.min((params.base ?? 8) * 6, BOX - PAD * 2);
    const height = Math.min((params.height ?? 6) * 6, BOX - PAD * 2);
    const x1 = cx - base / 2;
    const x2 = cx + base / 2;
    const yBase = cy + height / 2;
    const yTop = cy - height / 2;
    return (
      <svg viewBox={`0 0 ${BOX} ${BOX}`} className="size-28 shrink-0 text-foreground">
        <polygon points={`${cx},${yTop} ${x1},${yBase} ${x2},${yBase}`} fill="none" stroke="currentColor" strokeWidth="2" />
        {labelEl}
      </svg>
    );
  }

  if (kind === "line") {
    const length = Math.min((params.length ?? 10) * 6, BOX - PAD * 2);
    const x1 = cx - length / 2;
    const x2 = cx + length / 2;
    return (
      <svg viewBox={`0 0 ${BOX} ${BOX}`} className="size-28 shrink-0 text-foreground">
        <line x1={x1} y1={cy} x2={x2} y2={cy} stroke="currentColor" strokeWidth="2" />
        {labelEl}
      </svg>
    );
  }

  // angle
  const degrees = params.degrees ?? 90;
  const radians = (degrees * Math.PI) / 180;
  const armLength = 40;
  const x1 = cx + armLength;
  const y1 = cy;
  const x2 = cx + armLength * Math.cos(radians);
  const y2 = cy - armLength * Math.sin(radians);
  return (
    <svg viewBox={`0 0 ${BOX} ${BOX}`} className="size-28 shrink-0 text-foreground">
      <line x1={cx} y1={cy} x2={x1} y2={y1} stroke="currentColor" strokeWidth="2" />
      <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="currentColor" strokeWidth="2" />
      <text x={cx + 14} y={cy - 6} fontSize="10" fill="currentColor">{degrees}°</text>
      {labelEl}
    </svg>
  );
}

/** Renders a parsed geometry question (SHAPE:/QUESTION:) as real SVG
 *  diagrams, same visual family as the table/passage blocks, followed
 *  by the actual question text. */
export function ShapeQuestionBlock({ parsed, langNe }: { parsed: ParsedShapeQuestion; langNe?: boolean }) {
  return (
    <div className="space-y-3">
      {parsed.intro && (
        <p className={cn("text-sm text-muted-foreground", langNe && "lang-ne")}><MathText text={parsed.intro} /></p>
      )}
      <div className="flex flex-wrap items-center justify-center gap-4 rounded-lg border border-border bg-muted/20 p-4">
        {parsed.shapes.map((shape, i) => (
          <ShapeSvg key={i} shape={shape} />
        ))}
      </div>
      <p className={cn("whitespace-pre-line text-lg font-semibold", langNe && "lang-ne")}>
        <MathText text={parsed.question} />
      </p>
    </div>
  );
}
