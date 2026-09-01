import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";
import { writeAuditLog } from "./audit-log";

export type NepalFactKind = "district" | "peak";

export function useAdminNepalFacts(kind: NepalFactKind) {
  return useQuery({
    queryKey: ["admin-nepal-facts", kind],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("nepal_facts")
        .select("*")
        .eq("kind", kind)
        .order("name_en");
      if (error) throw error;
      return data;
    },
  });
}

export type NepalFactInput = {
  kind: NepalFactKind;
  slug: string;
  nameEn: string;
  nameNe: string;
  province: number | null;
  headquartersEn: string;
  headquartersNe: string;
  areaSqKm: number | null;
  population: number | null;
  elevationM: number | null;
  famousPlacesEn: string;
  famousPlacesNe: string;
  factsEn: string;
  factsNe: string;
  status: "draft" | "published";
};

function toRow(input: NepalFactInput) {
  return {
    kind: input.kind,
    slug: input.slug,
    name_en: input.nameEn,
    name_ne: input.nameNe,
    province: input.province,
    headquarters_en: input.headquartersEn || null,
    headquarters_ne: input.headquartersNe || null,
    area_sq_km: input.areaSqKm,
    population: input.population,
    elevation_m: input.elevationM,
    famous_places_en: input.famousPlacesEn || null,
    famous_places_ne: input.famousPlacesNe || null,
    facts_en: input.factsEn,
    facts_ne: input.factsNe,
    status: input.status,
  };
}

export function useCreateNepalFact() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: NepalFactInput) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("nepal_facts")
        .insert({ ...toRow(input), created_by: user?.id ?? null })
        .select()
        .single();
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "create_nepal_fact", entityType: "nepal_fact", entityId: data.id, after: data });
      return data;
    },
    onSuccess: (_, input) => queryClient.invalidateQueries({ queryKey: ["admin-nepal-facts", input.kind] }),
  });
}

export function useUpdateNepalFact(id: string) {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: NepalFactInput) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("nepal_facts")
        .update(toRow(input))
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "update_nepal_fact", entityType: "nepal_fact", entityId: id, after: data });
      return data;
    },
    onSuccess: (_, input) => queryClient.invalidateQueries({ queryKey: ["admin-nepal-facts", input.kind] }),
  });
}

export function useDeleteNepalFact(kind: NepalFactKind) {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const supabase = createClient();
      const { error } = await supabase.from("nepal_facts").delete().eq("id", id);
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "delete_nepal_fact", entityType: "nepal_fact", entityId: id });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-nepal-facts", kind] }),
  });
}
