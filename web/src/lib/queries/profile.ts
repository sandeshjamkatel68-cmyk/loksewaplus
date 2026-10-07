"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

const PROFILE_QUERY_KEY = ["current-profile"];

/**
 * Client-side session + profile hook, used by the app chrome (sidebar,
 * topbar, settings) to show the real logged-in user instead of the
 * mock. Backed by the shared React Query cache (not local component
 * state) so every instance of this hook across the app — sidebar,
 * topbar, settings page, admin shell — reflects the same data. That
 * matters concretely for things like avatar upload: without a shared
 * cache, uploading a new picture on the Settings page updated only
 * that page's own state, leaving the sidebar/topbar showing the old
 * picture until a full reload.
 */
export function useCurrentProfile() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      setUser(data.user);
      setAuthLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
      queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY });
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: [...PROFILE_QUERY_KEY, user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Profile | null> => {
      const supabase = createClient();
      const { data } = await supabase.from("profiles").select("*").eq("id", user!.id).single();
      return data;
    },
  });

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
  }

  async function refreshProfile() {
    await queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY });
  }

  return {
    user,
    profile: profile ?? null,
    isLoading: authLoading || (!!user && profileLoading),
    signOut,
    refreshProfile,
  };
}

/**
 * Uploads to the public `avatars` Storage bucket under <user_id>/<file>
 * (RLS restricts writes to a user's own folder — see
 * supabase/migrations/0022_avatars_storage.sql), then points
 * profiles.avatar_url at the resulting public URL.
 */
export function useUploadAvatar() {
  async function uploadAvatar(userId: string, file: File): Promise<string> {
    const supabase = createClient();
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${userId}/avatar-${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, file, { upsert: true, cacheControl: "3600" });
    if (uploadError) throw uploadError;

    const { data: publicUrlData } = supabase.storage.from("avatars").getPublicUrl(path);
    const avatarUrl = publicUrlData.publicUrl;

    const { error: updateError } = await supabase
      .from("profiles")
      .update({ avatar_url: avatarUrl })
      .eq("id", userId);
    if (updateError) throw updateError;

    return avatarUrl;
  }

  return { uploadAvatar };
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { userId: string; firstName: string; lastName: string }) => {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({ first_name: input.firstName, last_name: input.lastName })
        .eq("id", input.userId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY }),
  });
}

export function useUpdatePhone() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { userId: string; phone: string }) => {
      const supabase = createClient();
      const { error } = await supabase.from("profiles").update({ phone: input.phone }).eq("id", input.userId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY }),
  });
}

/** `categoryIds: null` means "no preference" — dashboard shows every
 *  category, same as before this feature existed. */
export function useUpdateCategoryPreferences() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { userId: string; categoryIds: string[] | null }) => {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({ preferred_category_ids: input.categoryIds, onboarding_complete: true })
        .eq("id", input.userId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY }),
  });
}

/** Asked once, as the forced onboarding step (replacing the old
 *  category-preferences-only ask) — also drives preferred_category_ids
 *  (the dashboard's display filter) so picking a major/minor actually
 *  changes what the student sees, not just an admin analytics signal. */
export function useUpdateMajorMinor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { userId: string; majorCategoryId: string | null; minorCategoryIds: string[] }) => {
      const supabase = createClient();
      const preferredCategoryIds = input.majorCategoryId
        ? [input.majorCategoryId, ...input.minorCategoryIds]
        : null;
      const { error } = await supabase
        .from("profiles")
        .update({
          major_category_id: input.majorCategoryId,
          minor_category_ids: input.minorCategoryIds,
          preferred_category_ids: preferredCategoryIds,
          onboarding_complete: true,
        })
        .eq("id", input.userId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY }),
  });
}

export function useUpdateDailyReminder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { userId: string; enabled: boolean }) => {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({ daily_reminder_enabled: input.enabled })
        .eq("id", input.userId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY }),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (newPassword: string) => {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
    },
  });
}
