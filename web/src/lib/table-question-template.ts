/** Appends a block (e.g. a converted TABLE:/QUESTION: block from a
 *  pasted spreadsheet table) to whatever's already typed, since an
 *  admin may have already started an intro/instruction line. */
export function insertTableTemplate(current: string, template: string): string {
  const trimmed = current.trim();
  return trimmed ? `${trimmed}\n\n${template}` : template;
}
