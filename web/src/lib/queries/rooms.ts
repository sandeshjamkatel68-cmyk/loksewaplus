import { useEffect } from "react";
import { shownName } from "@/lib/anon-name";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";

// ---------- Lists ----------

export function useRoomsList() {
  return useQuery({
    queryKey: ["rooms-list"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("rooms")
        .select("*")
        .in("status", ["scheduled", "live"])
        .order("started_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useRoom(roomId: string) {
  return useQuery({
    queryKey: ["room", roomId],
    enabled: !!roomId,
    queryFn: async () => {
      const supabase = createClient();
      const { data: room, error } = await supabase.from("rooms").select("*").eq("id", roomId).single();
      if (error) throw error;

      const { data: set } = await supabase
        .from("question_sets")
        .select("title_en, title_ne")
        .eq("id", room.set_id)
        .single();

      const { count } = await supabase
        .from("room_participants")
        .select("*", { count: "exact", head: true })
        .eq("room_id", roomId);

      return { ...room, setTitle: set, participantCount: count ?? 0 };
    },
  });
}

export function useJoinRoom(roomId: string) {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not signed in");
      const supabase = createClient();
      const { error } = await supabase
        .from("room_participants")
        .upsert({ room_id: roomId, user_id: user.id }, { onConflict: "room_id,user_id", ignoreDuplicates: true });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["room-participants", roomId] }),
  });
}

// ---------- Room questions (ordered, for host pacing) ----------

export function useRoomQuestions(setId: string | undefined) {
  return useQuery({
    queryKey: ["room-questions", setId],
    enabled: !!setId,
    queryFn: async () => {
      const supabase = createClient();
      const { data: setQuestions, error } = await supabase
        .from("set_questions")
        .select("sort_order, questions(id, question_en, question_ne, marks)")
        .eq("set_id", setId!)
        .order("sort_order");
      if (error) throw error;

      return setQuestions.map((sq) => sq.questions as unknown as {
        id: string; question_en: string; question_ne: string; marks: number;
      });
    },
  });
}

// ---------- Live room event stream (question/reveal state) ----------

export type RoomEventPayload = {
  question_id?: string;
  question_index?: number;
  total_questions?: number;
  ends_at?: string;
  correct_option_ids?: string[];
  distribution?: Record<string, number>;
};

type RoomEvent = {
  id: string;
  room_id: string;
  type: "question_shown" | "answers_locked" | "leaderboard_update" | "ended";
  payload: RoomEventPayload;
  created_at: string;
};

export function useRoomEvents(roomId: string) {
  const queryClient = useQueryClient();
  const queryKey = ["room-events", roomId];

  const query = useQuery({
    queryKey,
    enabled: !!roomId,
    queryFn: async (): Promise<RoomEvent | null> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("room_events")
        .select("*")
        .eq("room_id", roomId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data as RoomEvent | null;
    },
  });

  useEffect(() => {
    if (!roomId) return;
    const supabase = createClient();
    let cancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (cancelled || !session) return;
      supabase.realtime.setAuth(session.access_token);

      channel = supabase
        .channel(`room-events-${roomId}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "room_events", filter: `room_id=eq.${roomId}` },
          (payload) => {
            queryClient.setQueryData(queryKey, payload.new as RoomEvent);
          },
        )
        .subscribe();
    });

    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  return query;
}

// ---------- Live leaderboard ----------

export type RoomParticipant = {
  room_id: string;
  user_id: string;
  score: number;
  rank: number | null;
  name: string;
};

export function useRoomParticipants(roomId: string) {
  const queryClient = useQueryClient();
  const queryKey = ["room-participants", roomId];

  const query = useQuery({
    queryKey,
    enabled: !!roomId,
    queryFn: async (): Promise<RoomParticipant[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("room_participants")
        .select("*")
        .eq("room_id", roomId)
        .order("score", { ascending: false });
      if (error) throw error;

      const userIds = data.map((p) => p.user_id);
      const { data: profiles } = userIds.length
        ? await supabase.from("public_profiles").select("id, display_name").in("id", userIds)
        : { data: [] as { id: string; display_name: string }[] };
      const nameMap = new Map((profiles ?? []).map((p) => [p.id, shownName(p.id, p.display_name)]));

      return data
        .map((p) => ({ ...p, name: nameMap.get(p.user_id) ?? "Aspirant" }))
        .sort((a, b) => b.score - a.score);
    },
  });

  useEffect(() => {
    if (!roomId) return;
    const supabase = createClient();
    let cancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (cancelled || !session) return;
      supabase.realtime.setAuth(session.access_token);

      channel = supabase
        .channel(`room-participants-${roomId}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "room_participants", filter: `room_id=eq.${roomId}` },
          () => queryClient.invalidateQueries({ queryKey }),
        )
        .subscribe();
    });

    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  return query;
}

// ---------- Student: submit an answer ----------

export function useSubmitRoomAnswer() {
  return useMutation({
    mutationFn: async (input: { roomId: string; questionId: string; selectedOptionIds: string[] }) => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("submit_room_answer", {
        p_room_id: input.roomId,
        p_question_id: input.questionId,
        p_selected_option_ids: input.selectedOptionIds,
      });
      if (error) throw error;
      return data;
    },
  });
}

// ---------- Admin: host controls ----------

export function useCreateRoom() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { titleEn: string; titleNe: string; setId: string; questionDurationSeconds: number }) => {
      if (!user) throw new Error("Not signed in");
      const supabase = createClient();
      const { data, error } = await supabase
        .from("rooms")
        .insert({
          title_en: input.titleEn,
          title_ne: input.titleNe,
          set_id: input.setId,
          host_id: user.id,
          question_duration_seconds: input.questionDurationSeconds,
          status: "scheduled",
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-rooms-list"] }),
  });
}

export function useAdminRoomsList() {
  return useQuery({
    queryKey: ["admin-rooms-list"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase.from("rooms").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useStartRoom() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (roomId: string) => {
      const supabase = createClient();
      const { error } = await supabase
        .from("rooms")
        .update({ status: "live", started_at: new Date().toISOString() })
        .eq("id", roomId);
      if (error) throw error;
    },
    onSuccess: (_d, roomId) => queryClient.invalidateQueries({ queryKey: ["room", roomId] }),
  });
}

export function useShowQuestion(roomId: string) {
  return useMutation({
    mutationFn: async (input: {
      questionId: string;
      questionIndex: number;
      totalQuestions: number;
      durationSeconds: number;
    }) => {
      const supabase = createClient();
      const endsAt = new Date(Date.now() + input.durationSeconds * 1000).toISOString();
      const { error } = await supabase.from("room_events").insert({
        room_id: roomId,
        type: "question_shown",
        payload: {
          question_id: input.questionId,
          question_index: input.questionIndex,
          total_questions: input.totalQuestions,
          ends_at: endsAt,
        },
      });
      if (error) throw error;
    },
  });
}

export function useLockAndReveal(roomId: string) {
  return useMutation({
    mutationFn: async (questionId: string) => {
      const supabase = createClient();

      const { data: correctOptions } = await supabase
        .from("question_options")
        .select("id")
        .eq("question_id", questionId)
        .eq("is_correct", true);
      const correctOptionIds = (correctOptions ?? []).map((o) => o.id);

      // Real live distribution: how many room participants picked each option.
      const { data: options } = await supabase
        .from("question_options")
        .select("id, label")
        .eq("question_id", questionId)
        .order("label");

      const { data: answers } = await supabase
        .from("attempt_answers")
        .select("selected_option_ids, attempts!inner(room_id)")
        .eq("question_id", questionId)
        .eq("attempts.room_id", roomId);

      const distribution: Record<string, number> = {};
      for (const opt of options ?? []) distribution[opt.label] = 0;
      for (const a of answers ?? []) {
        for (const optId of a.selected_option_ids) {
          const opt = options?.find((o) => o.id === optId);
          if (opt) distribution[opt.label] = (distribution[opt.label] ?? 0) + 1;
        }
      }

      const { error } = await supabase.from("room_events").insert({
        room_id: roomId,
        type: "answers_locked",
        payload: { question_id: questionId, correct_option_ids: correctOptionIds, distribution },
      });
      if (error) throw error;
    },
  });
}

export function useEndRoom() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (roomId: string) => {
      const supabase = createClient();

      const { data: participants } = await supabase
        .from("room_participants")
        .select("user_id, score")
        .eq("room_id", roomId)
        .order("score", { ascending: false });

      if (participants) {
        await Promise.all(
          participants.map((p, i) =>
            supabase
              .from("room_participants")
              .update({ rank: i + 1, finished_at: new Date().toISOString() })
              .eq("room_id", roomId)
              .eq("user_id", p.user_id),
          ),
        );
      }

      await supabase.from("room_events").insert({ room_id: roomId, type: "ended", payload: {} });

      const { error } = await supabase
        .from("rooms")
        .update({ status: "ended", ended_at: new Date().toISOString() })
        .eq("id", roomId);
      if (error) throw error;
    },
    onSuccess: (_d, roomId) => {
      queryClient.invalidateQueries({ queryKey: ["room", roomId] });
      queryClient.invalidateQueries({ queryKey: ["admin-rooms-list"] });
    },
  });
}

export function useDeleteRoom() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (roomId: string) => {
      const supabase = createClient();
      const { error } = await supabase.from("rooms").delete().eq("id", roomId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-rooms-list"] }),
  });
}
