/** Skeleton text for the admin "Insert shape template" helper button —
 *  matches the SHAPE:/QUESTION: convention parse-shape-question.ts
 *  looks for. Appended (not overwriting) to whatever's already typed,
 *  since an admin may have already started the intro/instruction line. */
export const SHAPE_TEMPLATE_EN = `SHAPE:
circle radius=5 label=A
triangle base=4 height=3 label=B
QUESTION:
Your geometry question goes here.`;

export const SHAPE_TEMPLATE_NE = `आकृति:
circle radius=5 label=A
triangle base=4 height=3 label=B
प्रश्न:
आकृतिसँग सम्बन्धित प्रश्न यहाँ लेख्नुहोस्।`;

export function insertShapeTemplate(current: string, template: string): string {
  const trimmed = current.trim();
  return trimmed ? `${trimmed}\n\n${template}` : template;
}
