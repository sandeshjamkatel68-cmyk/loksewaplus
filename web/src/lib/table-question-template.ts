/** Skeleton text for the admin "Insert table template" helper button —
 *  matches the TABLE:/QUESTION: convention parse-table-question.ts
 *  looks for. Appended (not overwriting) to whatever's already typed,
 *  since an admin may have already started the intro/instruction line. */
export const TABLE_TEMPLATE_EN = `TABLE:
| Header 1 | Header 2 | Header 3 |
|----------|----------|----------|
| Row 1    |          |          |
| Row 2    |          |          |
QUESTION:
Your question about the table goes here.`;

export const TABLE_TEMPLATE_NE = `तालिका:
| हेडर १ | हेडर २ | हेडर ३ |
|---------|---------|---------|
| पङ्क्ति १ |         |         |
| पङ्क्ति २ |         |         |
प्रश्न:
तालिकासँग सम्बन्धित प्रश्न यहाँ लेख्नुहोस्।`;

export function insertTableTemplate(current: string, template: string): string {
  const trimmed = current.trim();
  return trimmed ? `${trimmed}\n\n${template}` : template;
}
