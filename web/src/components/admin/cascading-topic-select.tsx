"use client";

import { useAdminTopics } from "@/lib/queries/admin/taxonomy";

/**
 * One topic dropdown per nesting level instead of one giant flat
 * (even if indented) list. A subject like Section Officer nests
 * General Awareness -> its ~8 real units -> some of those units' own
 * sub-items under one subject_id, so a single select mixing every
 * depth together is hard to scan even indented. This renders level 1
 * (direct children of the subject) as its own dropdown; picking one
 * that has children reveals a second dropdown scoped to just its
 * children, and so on — matching how the real syllabus actually
 * nests, and how the student-facing browsing page already works one
 * level at a time.
 *
 * `value` is always the single topic id actually selected, whatever
 * depth it sits at — picking a parent-level option (via the "— use
 * this level —" choice once a deeper select is showing) is valid, not
 * just leaves.
 */
export function CascadingTopicSelect({
  subjectId,
  value,
  onChange,
  disabled,
  firstPlaceholder = "Topic...",
  className = "w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm disabled:opacity-50",
  wrapClassName = "space-y-2",
}: {
  subjectId: string | undefined;
  value: string | undefined;
  onChange: (topicId: string | undefined) => void;
  disabled?: boolean;
  firstPlaceholder?: string;
  className?: string;
  /** Layout for the stack of level selects — vertical (form) by
   *  default; pass a flex-row class to sit inline in a filter bar. */
  wrapClassName?: string;
}) {
  const { data: topics } = useAdminTopics(subjectId);

  if (!topics || topics.length === 0) {
    return (
      <div className={wrapClassName}>
        <select className={className} disabled value="">
          <option value="">{firstPlaceholder}</option>
        </select>
      </div>
    );
  }

  const childrenOf = new Map<string, typeof topics>();
  for (const t of topics) {
    const key = t.parent_topic_id ?? "__root__";
    (childrenOf.get(key) ?? childrenOf.set(key, []).get(key)!).push(t);
  }
  const byId = new Map(topics.map((t) => [t.id, t]));

  // Walk up from the current value to build the full chain of
  // ancestor ids, so each level's dropdown knows what's selected.
  const chain: string[] = [];
  let cur = value ? byId.get(value) : undefined;
  while (cur) {
    chain.unshift(cur.id);
    cur = cur.parent_topic_id ? byId.get(cur.parent_topic_id) : undefined;
  }

  // One level per chain entry, plus one trailing empty level whenever
  // the deepest selected node still has children to drill into.
  const levels: { parentKey: string; selected: string | undefined }[] = [];
  let parentKey = "__root__";
  for (let i = 0; ; i++) {
    if (!(childrenOf.get(parentKey)?.length)) break;
    const selected = chain[i];
    levels.push({ parentKey, selected });
    if (!selected) break;
    parentKey = selected;
  }

  function pick(levelIndex: number, newId: string) {
    if (!newId) {
      // Cleared this level — fall back to whatever was selected one
      // level up (or nothing, at the first level).
      const fallbackParent = levels[levelIndex].parentKey;
      onChange(fallbackParent === "__root__" ? undefined : fallbackParent);
      return;
    }
    onChange(newId);
  }

  return (
    <div className={wrapClassName}>
      {levels.map((lvl, i) => (
        <select
          key={lvl.parentKey}
          className={className}
          disabled={disabled}
          value={lvl.selected ?? ""}
          onChange={(e) => pick(i, e.target.value)}
        >
          <option value="">{i === 0 ? firstPlaceholder : "— use this level —"}</option>
          {(childrenOf.get(lvl.parentKey) ?? []).map((t) => (
            <option key={t.id} value={t.id}>{t.name_en}</option>
          ))}
        </select>
      ))}
    </div>
  );
}
