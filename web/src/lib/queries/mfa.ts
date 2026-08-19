import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export function useMfaFactors() {
  return useQuery({
    queryKey: ["mfa-factors"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) throw error;
      return data.totp;
    },
  });
}

export function useEnrollMfa() {
  return useMutation({
    mutationFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp" });
      if (error) throw error;
      return data;
    },
  });
}

export function useVerifyMfaEnrollment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { factorId: string; code: string }) => {
      const supabase = createClient();
      const { data: challenge, error: challengeErr } = await supabase.auth.mfa.challenge({
        factorId: input.factorId,
      });
      if (challengeErr) throw challengeErr;

      const { data, error } = await supabase.auth.mfa.verify({
        factorId: input.factorId,
        challengeId: challenge.id,
        code: input.code,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["mfa-factors"] }),
  });
}

export function useUnenrollMfa() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (factorId: string) => {
      const supabase = createClient();
      const { error } = await supabase.auth.mfa.unenroll({ factorId });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["mfa-factors"] }),
  });
}

export function useChallengeAndVerifyMfa() {
  return useMutation({
    mutationFn: async (input: { factorId: string; code: string }) => {
      const supabase = createClient();
      const { data: challenge, error: challengeErr } = await supabase.auth.mfa.challenge({
        factorId: input.factorId,
      });
      if (challengeErr) throw challengeErr;

      const { data, error } = await supabase.auth.mfa.verify({
        factorId: input.factorId,
        challengeId: challenge.id,
        code: input.code,
      });
      if (error) throw error;
      return data;
    },
  });
}
