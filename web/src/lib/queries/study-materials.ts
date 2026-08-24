import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export function useStudyMaterials(category: string, search: string) {
  return useQuery({
    queryKey: ["study-materials", category, search],
    queryFn: async () => {
      const supabase = createClient();
      let query = supabase
        .from("study_materials")
        .select("id, title_en, title_ne, category, access")
        .eq("status", "published")
        .order("sort_order")
        .order("created_at", { ascending: false });
      if (category) query = query.eq("category", category);
      if (search) query = query.or(`title_en.ilike.%${search}%,title_ne.ilike.%${search}%`);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}

export function useStudyMaterialCategoriesPublished() {
  return useQuery({
    queryKey: ["study-material-categories-published"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase.from("study_materials").select("category").eq("status", "published");
      if (error) throw error;
      return [...new Set(data.map((r) => r.category))].sort();
    },
  });
}

export function useStudyMaterial(id: string | undefined) {
  return useQuery({
    queryKey: ["study-material", id],
    enabled: !!id,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("study_materials")
        .select("*")
        .eq("id", id!)
        .eq("status", "published")
        .single();
      if (error) throw error;
      return data;
    },
  });
}
