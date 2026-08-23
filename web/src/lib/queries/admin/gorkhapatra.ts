import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";
import { writeAuditLog } from "./audit-log";

export type GorkhapatraSection = "mcq" | "bastugat" | "bisayagat";

export function useAdminGorkhapatraEntries(section: GorkhapatraSection) {
  return useQuery({
    queryKey: ["admin-gorkhapatra", section],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("gorkhapatra_entries")
        .select("*, questions(question_en, question_ne)")
        .eq("section", section)
        .order("published_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useSearchQuestionsForGorkhapatra(search: string) {
  return useQuery({
    queryKey: ["search-questions-gorkhapatra", search],
    enabled: search.length > 1,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("questions")
        .select("id, question_en, question_ne, type")
        .in("type", ["mcq_single", "mcq_multi", "true_false"])
        .eq("status", "published")
        .ilike("question_en", `%${search}%`)
        .limit(20);
      if (error) throw error;
      return data;
    },
  });
}

export type GorkhapatraEntryInput = {
  section: GorkhapatraSection;
  publishedDate: string;
  questionId: string | null;
  questionEn: string;
  questionNe: string;
  answerEn: string;
  answerNe: string;
  imageUrl: string;
  sourceUrl: string;
  status: "draft" | "published" | "archived";
};

export function useCreateGorkhapatraEntry() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: GorkhapatraEntryInput) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("gorkhapatra_entries")
        .insert({
          section: input.section,
          published_date: input.publishedDate,
          question_id: input.section === "mcq" ? input.questionId : null,
          question_en: input.section === "mcq" ? "" : input.questionEn,
          question_ne: input.section === "mcq" ? "" : input.questionNe,
          answer_en: input.section === "mcq" ? "" : input.answerEn,
          answer_ne: input.section === "mcq" ? "" : input.answerNe,
          image_url: input.imageUrl || null,
          source_url: input.sourceUrl || null,
          status: input.status,
        })
        .select()
        .single();
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "create_gorkhapatra_entry", entityType: "gorkhapatra_entry", entityId: data.id, after: data });
      return data;
    },
    onSuccess: (_, input) => queryClient.invalidateQueries({ queryKey: ["admin-gorkhapatra", input.section] }),
  });
}

export function useUpdateGorkhapatraEntry(id: string) {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: GorkhapatraEntryInput) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("gorkhapatra_entries")
        .update({
          section: input.section,
          published_date: input.publishedDate,
          question_id: input.section === "mcq" ? input.questionId : null,
          question_en: input.section === "mcq" ? "" : input.questionEn,
          question_ne: input.section === "mcq" ? "" : input.questionNe,
          answer_en: input.section === "mcq" ? "" : input.answerEn,
          answer_ne: input.section === "mcq" ? "" : input.answerNe,
          image_url: input.imageUrl || null,
          source_url: input.sourceUrl || null,
          status: input.status,
        })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "update_gorkhapatra_entry", entityType: "gorkhapatra_entry", entityId: id, after: data });
      return data;
    },
    onSuccess: (_, input) => queryClient.invalidateQueries({ queryKey: ["admin-gorkhapatra", input.section] }),
  });
}

export function useDeleteGorkhapatraEntry(section: GorkhapatraSection) {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const supabase = createClient();
      const { error } = await supabase.from("gorkhapatra_entries").delete().eq("id", id);
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "delete_gorkhapatra_entry", entityType: "gorkhapatra_entry", entityId: id });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-gorkhapatra", section] }),
  });
}
