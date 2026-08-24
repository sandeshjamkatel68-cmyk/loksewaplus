import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";
import { writeAuditLog } from "./audit-log";

export function useAdminStudyMaterials(category: string) {
  return useQuery({
    queryKey: ["admin-study-materials", category],
    queryFn: async () => {
      const supabase = createClient();
      let query = supabase.from("study_materials").select("*").order("sort_order").order("created_at", { ascending: false });
      if (category) query = query.eq("category", category);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}

/** Distinct categories already in use, so the admin form can suggest reusing an existing tag instead of forking a new one by typo. */
export function useStudyMaterialCategories() {
  return useQuery({
    queryKey: ["study-material-categories"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase.from("study_materials").select("category");
      if (error) throw error;
      return [...new Set(data.map((r) => r.category))].sort();
    },
  });
}

export type StudyMaterialInput = {
  titleEn: string;
  titleNe: string;
  category: string;
  contentEn: string;
  contentNe: string;
  sourceUrl: string;
  access: "free" | "premium";
  status: "draft" | "published" | "archived";
};

export function useCreateStudyMaterial() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: StudyMaterialInput) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("study_materials")
        .insert({
          title_en: input.titleEn,
          title_ne: input.titleNe,
          category: input.category,
          content_en: input.contentEn,
          content_ne: input.contentNe,
          source_url: input.sourceUrl || null,
          access: input.access,
          status: input.status,
          created_by: user?.id ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "create_study_material", entityType: "study_material", entityId: data.id, after: data });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-study-materials"] });
      queryClient.invalidateQueries({ queryKey: ["study-material-categories"] });
    },
  });
}

export function useUpdateStudyMaterial(id: string) {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: StudyMaterialInput) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("study_materials")
        .update({
          title_en: input.titleEn,
          title_ne: input.titleNe,
          category: input.category,
          content_en: input.contentEn,
          content_ne: input.contentNe,
          source_url: input.sourceUrl || null,
          access: input.access,
          status: input.status,
        })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "update_study_material", entityType: "study_material", entityId: id, after: data });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-study-materials"] });
      queryClient.invalidateQueries({ queryKey: ["study-material-categories"] });
    },
  });
}

export function useDeleteStudyMaterial() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const supabase = createClient();
      const { error } = await supabase.from("study_materials").delete().eq("id", id);
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "delete_study_material", entityType: "study_material", entityId: id });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-study-materials"] }),
  });
}
