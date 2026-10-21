const MARKERS = [
  { shape: "SHAPE:", question: "QUESTION:" },
  { shape: "आकृति:", question: "प्रश्न:" },
];

export type ShapeKind = "circle" | "square" | "rectangle" | "triangle" | "line" | "angle";

export interface ParsedShapeCommand {
  kind: ShapeKind;
  params: Record<string, number>;
  label?: string;
}

export interface ParsedShapeQuestion {
  intro: string;
  shapes: ParsedShapeCommand[];
  question: string;
}

const NUMERIC_KEYS = ["radius", "side", "width", "height", "base", "length", "degrees"];

function parseShapeLine(line: string): ParsedShapeCommand | null {
  const tokens = line.trim().split(/\s+/);
  if (tokens.length === 0) return null;
  const kind = tokens[0].toLowerCase();
  if (!["circle", "square", "rectangle", "triangle", "line", "angle"].includes(kind)) return null;

  const params: Record<string, number> = {};
  let label: string | undefined;
  for (const token of tokens.slice(1)) {
    const [key, value] = token.split("=");
    if (!key || value === undefined) continue;
    if (key === "label") {
      label = value;
    } else if (NUMERIC_KEYS.includes(key)) {
      const num = Number(value);
      if (!Number.isNaN(num)) params[key] = num;
    }
  }
  return { kind: kind as ShapeKind, params, label };
}

export function parseShapeQuestion(text: string): ParsedShapeQuestion | null {
  for (const { shape: sMarker, question: qMarker } of MARKERS) {
    const sIdx = text.indexOf(sMarker);
    const qIdx = text.indexOf(qMarker, sIdx + sMarker.length);
    if (sIdx === -1 || qIdx === -1) continue;

    const intro = text.slice(0, sIdx).trim();
    const shapeBlock = text.slice(sIdx + sMarker.length, qIdx).trim();
    const question = text.slice(qIdx + qMarker.length).trim();
    if (!shapeBlock || !question) continue;

    const lines = shapeBlock.split("\n").map((l) => l.trim()).filter(Boolean);
    const shapes = lines.map(parseShapeLine).filter((s): s is ParsedShapeCommand => s !== null);
    if (shapes.length === 0 || shapes.length !== lines.length) continue;

    return { intro, shapes, question };
  }
  return null;
}
