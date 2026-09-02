import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export type HealthIssue = {
  id: string;
  kind:
    | "empty_set"
    | "empty_subject"
    | "empty_topic"
    | "duplicate_set_number"
    | "title_mismatch"
    | "missing_image";
  label: string;
  detail: string;
  href: string;
};

/**
 * Runs the same checks that, this session, kept getting done by hand
 * after a phantom-topic or mistitled-set bug was spotted in the app —
 * surfaces them proactively instead of waiting to notice.
 */
export function useContentHealth() {
  return useQuery({
    queryKey: ["admin-content-health"],
    staleTime: 60 * 1000,
    queryFn: async (): Promise<HealthIssue[]> => {
      const supabase = createClient();
      const issues: HealthIssue[] = [];

      const [
        { data: categories },
        { data: subjects },
        { data: topics },
        { data: sets },
      ] = await Promise.all([
        supabase.from("categories").select("id, name_en, image_url"),
        supabase.from("subjects").select("id, name_en, level_id, image_url"),
        supabase.from("topics").select("id, name_en, subject_id, image_url"),
        supabase
          .from("question_sets")
          .select("id, title_en, set_number, status, subject_id, topic_id, set_questions(count)")
          .eq("status", "published"),
      ]);

      type SetRow = NonNullable<typeof sets>[number];
      const setsBySubject = new Map<string, SetRow[]>();
      const setsByTopic = new Map<string, SetRow[]>();
      for (const s of sets ?? []) {
        if (s.subject_id) setsBySubject.set(s.subject_id, [...(setsBySubject.get(s.subject_id) ?? []), s]);
        if (s.topic_id) setsByTopic.set(s.topic_id, [...(setsByTopic.get(s.topic_id) ?? []), s]);
      }

      // Published sets with zero questions — reachable and clickable in
      // the browsing UI, but broken once opened.
      for (const s of sets ?? []) {
        const count = s.set_questions?.[0]?.count ?? 0;
        if (count === 0) {
          issues.push({
            id: `empty_set_${s.id}`,
            kind: "empty_set",
            label: s.title_en,
            detail: "Published with 0 questions — visible in browsing but breaks when opened.",
            href: `/admin/sets/${s.id}`,
          });
        }
      }

      // Subjects/topics with no published sets at all.
      for (const subj of subjects ?? []) {
        if (!setsBySubject.has(subj.id)) {
          issues.push({
            id: `empty_subject_${subj.id}`,
            kind: "empty_subject",
            label: subj.name_en,
            detail: "No published sets under this chapter yet.",
            href: `/admin/taxonomy`,
          });
        }
      }
      for (const top of topics ?? []) {
        if (!setsByTopic.has(top.id)) {
          issues.push({
            id: `empty_topic_${top.id}`,
            kind: "empty_topic",
            label: top.name_en,
            detail: "No published sets under this topic yet.",
            href: `/admin/taxonomy`,
          });
        }
      }

      // Duplicate set_number within the same topic (or subject, for
      // topic-less sets) — usually means fragmented/duplicated import.
      function findDuplicateNumbers(groups: Map<string, SetRow[]>, label: string) {
        for (const [, group] of groups) {
          const seen = new Map<string, number>();
          for (const s of group) {
            if (!s.set_number) continue;
            seen.set(s.set_number, (seen.get(s.set_number) ?? 0) + 1);
          }
          for (const [num, count] of seen) {
            if (count > 1) {
              const dupes = group.filter((s) => s.set_number === num);
              for (const d of dupes) {
                issues.push({
                  id: `dup_${d.id}`,
                  kind: "duplicate_set_number",
                  label: d.title_en,
                  detail: `Set number "${num}" is reused ${count} times in the same ${label} — likely fragmented content.`,
                  href: `/admin/sets/${d.id}`,
                });
              }
            }
          }
        }
      }
      findDuplicateNumbers(setsByTopic, "topic");
      findDuplicateNumbers(setsBySubject, "subject");

      // Title doesn't match its topic's real name — the exact shape of
      // bug found repeatedly this session (e.g. "World History Set 1"
      // sitting under the topic "Major World Historical Events").
      const topicById = new Map((topics ?? []).map((t) => [t.id, t]));
      for (const s of sets ?? []) {
        if (!s.topic_id) continue;
        const topic = topicById.get(s.topic_id);
        if (!topic) continue;
        // A topic that's just a year label (e.g. "2075" under a NASU/
        // Khardar-style exam-paper subject) deliberately isn't repeated
        // in its sets' titles — that's the exact "year shown twice" fix
        // from earlier this session, not a mismatch to re-flag.
        if (/^\d{4}$/.test(topic.name_en.trim())) continue;
        const expected = new RegExp(`^${escapeRegex(topic.name_en)} Set \\d+$`);
        if (!expected.test(s.title_en)) {
          issues.push({
            id: `title_${s.id}`,
            kind: "title_mismatch",
            label: s.title_en,
            detail: `Doesn't match its topic's name ("${topic.name_en}") — check for a stale title from before a merge.`,
            href: `/admin/sets/${s.id}`,
          });
        }
      }

      // Missing background images — cosmetic, lowest priority, still
      // worth surfacing since new taxonomy nodes won't have one by default.
      for (const c of categories ?? []) {
        if (!c.image_url) {
          issues.push({ id: `img_cat_${c.id}`, kind: "missing_image", label: c.name_en, detail: "Category has no background image.", href: "/admin/taxonomy" });
        }
      }
      for (const s of subjects ?? []) {
        if (!s.image_url) {
          issues.push({ id: `img_subj_${s.id}`, kind: "missing_image", label: s.name_en, detail: "Chapter has no background image.", href: "/admin/taxonomy" });
        }
      }
      for (const t of topics ?? []) {
        if (!t.image_url) {
          issues.push({ id: `img_topic_${t.id}`, kind: "missing_image", label: t.name_en, detail: "Sub-topic has no background image.", href: "/admin/taxonomy" });
        }
      }

      return issues;
    },
  });
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
