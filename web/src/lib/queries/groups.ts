import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";

function generateJoinCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous chars
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

export function useMyGroups() {
  const { user } = useCurrentProfile();

  return useQuery({
    queryKey: ["my-groups", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const supabase = createClient();

      const { data: memberships, error } = await supabase
        .from("group_members")
        .select("group_id, study_groups(id, name, slug, join_code)")
        .eq("user_id", user!.id);
      if (error) throw error;

      const groups = memberships.map((m) => m.study_groups as unknown as {
        id: string; name: string; slug: string; join_code: string;
      });

      const results = await Promise.all(
        groups.map(async (g) => {
          const { count } = await supabase
            .from("group_members")
            .select("*", { count: "exact", head: true })
            .eq("group_id", g.id);
          const { data: lastMsg } = await supabase
            .from("group_messages")
            .select("body")
            .eq("group_id", g.id)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          return { ...g, memberCount: count ?? 0, lastMessage: lastMsg?.body ?? null };
        }),
      );

      return results;
    },
  });
}

/**
 * Reads whatever session is actually going to be attached to the next
 * REST call (getSession() reflects the client's local/cookie state
 * directly, no network round-trip — unlike getUser(), it can't fail
 * from a transient network blip, and it's exactly what the following
 * insert's Authorization header will carry). If that's missing, tries
 * one explicit refresh before giving up, in case the local session
 * cache just hasn't finished syncing yet (e.g. right after signup).
 * Logs the real failure to the console either way — the user-facing
 * message stays generic, but this makes a repeat report diagnosable
 * instead of another guess.
 */
async function requireFreshUser(supabase: ReturnType<typeof createClient>) {
  const { data, error } = await supabase.auth.getSession();
  if (!error && data.session?.user) return data.session.user;

  const refreshed = await supabase.auth.refreshSession();
  if (refreshed.error || !refreshed.data.user) {
    console.error("requireFreshUser: no valid session", { getSessionError: error, refreshError: refreshed.error });
    throw new Error("Your session has expired. Please sign in again.");
  }
  return refreshed.data.user;
}

export function useCreateGroup() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { name: string }) => {
      if (!user) throw new Error("Not signed in");
      const supabase = createClient();
      const freshUser = await requireFreshUser(supabase);
      const slug = input.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") + "-" + Date.now().toString(36);

      const { data: group, error } = await supabase
        .from("study_groups")
        .insert({ name: input.name, slug, owner_id: freshUser.id, join_code: generateJoinCode() })
        .select()
        .single();
      if (error) {
        console.error("create study_group failed", error);
        if (error.code === "42501") throw new Error("Your session has expired. Please sign in again.");
        throw new Error(`Couldn't create the group: ${error.message}`);
      }

      const { error: memberErr } = await supabase
        .from("group_members")
        .insert({ group_id: group.id, user_id: freshUser.id, role: "owner" });
      if (memberErr) {
        console.error("create group_members failed", memberErr);
        throw new Error("Group was created, but couldn't add you as a member. Please refresh.");
      }

      return group;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-groups"] }),
  });
}

export function useJoinGroup() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { joinCode: string }) => {
      if (!user) throw new Error("Not signed in");
      const supabase = createClient();
      await requireFreshUser(supabase);

      // A plain SELECT can't find the group here — study_groups RLS
      // only allows reading a group you're already a member of (or a
      // public one), and every group defaults to private. This RPC
      // looks the group up and adds you as a member in one step,
      // bypassing that chicken-and-egg gate safely server-side.
      const { data: groupId, error } = await supabase.rpc("join_group_by_code", {
        p_join_code: input.joinCode.trim(),
      });
      if (error) {
        if (error.message.includes("No group found")) throw new Error("No group found with that code.");
        if (error.message.includes("already in this group")) throw new Error("You're already in this group.");
        if (error.message.includes("group is full")) throw new Error("This group is full.");
        throw new Error("Couldn't join the group. Please try again.");
      }

      return { id: groupId as unknown as string };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-groups"] }),
  });
}

export function useGroup(groupId: string) {
  return useQuery({
    queryKey: ["group", groupId],
    enabled: !!groupId,
    queryFn: async () => {
      const supabase = createClient();
      const { data: group, error } = await supabase.from("study_groups").select("*").eq("id", groupId).single();
      if (error) throw error;

      const { count } = await supabase
        .from("group_members")
        .select("*", { count: "exact", head: true })
        .eq("group_id", groupId);

      return { ...group, memberCount: count ?? 0 };
    },
  });
}

type GroupMessage = {
  id: string;
  group_id: string;
  user_id: string;
  body: string | null;
  attachment_url: string | null;
  created_at: string;
  author?: { first_name: string | null; last_name: string | null; display_name: string; avatar_url: string | null } | null;
};

export function useGroupMessages(groupId: string) {
  const queryClient = useQueryClient();
  const queryKey = ["group-messages", groupId];

  const query = useQuery({
    queryKey,
    enabled: !!groupId,
    queryFn: async (): Promise<GroupMessage[]> => {
      const supabase = createClient();
      const { data: messages, error } = await supabase
        .from("group_messages")
        .select("*")
        .eq("group_id", groupId)
        .order("created_at", { ascending: true })
        .limit(100);
      if (error) throw error;

      const userIds = [...new Set(messages.map((m) => m.user_id))];
      const { data: authors } = userIds.length
        ? await supabase.from("public_profiles").select("id, first_name, last_name, display_name, avatar_url").in("id", userIds)
        : { data: [] as { id: string; first_name: string | null; last_name: string | null; display_name: string; avatar_url: string | null }[] };
      const authorMap = new Map((authors ?? []).map((a) => [a.id, a]));

      return messages.map((m) => ({ ...m, author: authorMap.get(m.user_id) ?? null }));
    },
  });

  useEffect(() => {
    if (!groupId) return;
    const supabase = createClient();
    let cancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    // Realtime's Postgres Changes authorization needs realtime.setAuth()
    // to have run (wired up async via onAuthStateChange) before the
    // channel joins — otherwise RLS evaluates the subscription as
    // anonymous and silently drops every event with no error. Waiting
    // for a real session here avoids that race.
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (cancelled || !session) return;
      // Belt-and-suspenders: set it explicitly rather than trusting the
      // internal onAuthStateChange listener already fired by this point.
      supabase.realtime.setAuth(session.access_token);

      channel = supabase
        .channel(`group-messages-${groupId}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "group_messages", filter: `group_id=eq.${groupId}` },
          async (payload) => {
            const newMessage = payload.new as GroupMessage;
            const { data: author } = await supabase
              .from("public_profiles")
              .select("first_name, last_name, display_name, avatar_url")
              .eq("id", newMessage.user_id)
              .single();

            queryClient.setQueryData<GroupMessage[]>(queryKey, (prev) => {
              if (!prev) return prev;
              if (prev.some((m) => m.id === newMessage.id)) return prev;
              return [...prev, { ...newMessage, author }];
            });
          },
        )
        .subscribe();
    });

    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId]);

  return query;
}

const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

export function useSendMessage(groupId: string) {
  const { user } = useCurrentProfile();

  return useMutation({
    mutationFn: async (input: { body: string; file?: File | null }) => {
      if (!user) throw new Error("Not signed in");
      if (input.file && input.file.size > MAX_ATTACHMENT_BYTES) {
        throw new Error("File must be under 10MB.");
      }
      const supabase = createClient();

      let attachmentUrl: string | null = null;
      if (input.file) {
        const cleanName = input.file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `${groupId}/${crypto.randomUUID()}-${cleanName}`;
        const { error: uploadErr } = await supabase.storage
          .from("group-attachments")
          .upload(path, input.file);
        if (uploadErr) throw new Error(`Couldn't upload the file: ${uploadErr.message}`);
        attachmentUrl = supabase.storage.from("group-attachments").getPublicUrl(path).data.publicUrl;
      }

      const { error } = await supabase
        .from("group_messages")
        .insert({ group_id: groupId, user_id: user.id, body: input.body || null, attachment_url: attachmentUrl });
      if (error) throw error;
    },
  });
}

export function useGroupResources(groupId: string) {
  return useQuery({
    queryKey: ["group-resources", groupId],
    enabled: !!groupId,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("group_resources")
        .select("*")
        .eq("group_id", groupId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useGroupSharedQuestions(groupId: string) {
  return useQuery({
    queryKey: ["group-shared-questions", groupId],
    enabled: !!groupId,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("group_shared_questions")
        .select("*, questions(question_en, question_ne)")
        .eq("group_id", groupId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}
