import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";
import { writeAuditLog } from "./audit-log";

export function useAdminLiveClasses() {
  return useQuery({
    queryKey: ["admin-live-classes"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("live_classes")
        .select("*, categories(name_en)")
        .order("starts_at", { ascending: false });
      if (error) throw error;
      return data as unknown as Array<{
        id: string;
        title_en: string;
        title_ne: string;
        description_en: string | null;
        description_ne: string | null;
        instructor: string | null;
        starts_at: string;
        duration_minutes: number;
        join_url: string | null;
        category_id: string | null;
        access: "free" | "premium";
        status: "scheduled" | "live" | "ended" | "cancelled";
        recording_url: string | null;
        categories: { name_en: string } | null;
      }>;
    },
  });
}

export function useAdminLiveClassAttendance(liveClassId: string | undefined) {
  return useQuery({
    queryKey: ["admin-live-class-attendance", liveClassId],
    enabled: !!liveClassId,
    queryFn: async () => {
      const supabase = createClient();
      const { count, error } = await supabase
        .from("live_class_joins")
        .select("*", { count: "exact", head: true })
        .eq("live_class_id", liveClassId!);
      if (error) throw error;
      return count ?? 0;
    },
  });
}

export type LiveClassInput = {
  titleEn: string;
  titleNe: string;
  descriptionEn: string;
  descriptionNe: string;
  instructor: string;
  startsAt: string;
  durationMinutes: number;
  joinUrl: string;
  categoryId: string | null;
  access: "free" | "premium";
  status: "scheduled" | "live" | "ended" | "cancelled";
  recordingUrl: string;
};

function toRow(input: LiveClassInput) {
  return {
    title_en: input.titleEn,
    title_ne: input.titleNe,
    description_en: input.descriptionEn || null,
    description_ne: input.descriptionNe || null,
    instructor: input.instructor || null,
    starts_at: input.startsAt,
    duration_minutes: input.durationMinutes,
    join_url: input.joinUrl || null,
    category_id: input.categoryId,
    access: input.access,
    status: input.status,
    recording_url: input.recordingUrl || null,
  };
}

export function useCreateLiveClass() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: LiveClassInput) => {
      const supabase = createClient();
      const { data, error } = await supabase.from("live_classes").insert(toRow(input)).select().single();
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "create_live_class", entityType: "live_class", entityId: data.id, after: data });
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-live-classes"] }),
  });
}

export function useUpdateLiveClass(liveClassId: string) {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: LiveClassInput) => {
      const supabase = createClient();
      const { data, error } = await supabase.from("live_classes").update(toRow(input)).eq("id", liveClassId).select().single();
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "update_live_class", entityType: "live_class", entityId: liveClassId, after: data });
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-live-classes"] }),
  });
}

export function useDeleteLiveClass() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (liveClassId: string) => {
      const supabase = createClient();
      const { error } = await supabase.from("live_classes").delete().eq("id", liveClassId);
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "delete_live_class", entityType: "live_class", entityId: liveClassId });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-live-classes"] }),
  });
}
