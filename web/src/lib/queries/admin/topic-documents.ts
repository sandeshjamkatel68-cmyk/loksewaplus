import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";
import { writeAuditLog } from "./audit-log";

export type AdminTopicDocument = {
  id: string;
  topic_id: string;
  title_en: string;
  title_ne: string;
  file_path: string;
  pin_hash: string | null;
  status: "draft" | "published";
  created_at: string;
};

export function useAdminTopicDocuments(topicId: string | undefined) {
  return useQuery({
    queryKey: ["admin-topic-documents", topicId],
    enabled: !!topicId,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("topic_documents")
        .select("*")
        .eq("topic_id", topicId!)
        .order("created_at");
      if (error) throw error;
      return data as AdminTopicDocument[];
    },
  });
}

export function useUploadTopicDocument() {
  const { user, queryClient } = useAdminDocMutations();
  return useMutation({
    mutationFn: async (input: {
      topicId: string;
      titleEn: string;
      titleNe: string;
      file: File;
      pin: string | null;
    }) => {
      const supabase = createClient();
      const ext = input.file.name.split(".").pop() ?? "pdf";
      const path = `${input.topicId}/${crypto.randomUUID()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("topic-documents")
        .upload(path, input.file, { contentType: input.file.type || "application/pdf" });
      if (uploadError) throw uploadError;

      const { data: doc, error } = await supabase
        .from("topic_documents")
        .insert({ topic_id: input.topicId, title_en: input.titleEn, title_ne: input.titleNe, file_path: path })
        .select()
        .single();
      if (error) throw error;

      if (input.pin) {
        const { error: pinErr } = await supabase.rpc("admin_set_topic_document_pin", {
          p_document_id: doc.id,
          p_pin: input.pin,
        });
        if (pinErr) throw pinErr;
      }

      if (user) {
        await writeAuditLog({
          actorId: user.id,
          action: "upload_topic_document",
          entityType: "topic_document",
          entityId: doc.id,
          after: { title_en: input.titleEn, topic_id: input.topicId, has_pin: !!input.pin },
        });
      }
      return doc;
    },
    onSuccess: (_data, vars) => queryClient.invalidateQueries({ queryKey: ["admin-topic-documents", vars.topicId] }),
  });
}

export function useSetTopicDocumentPin() {
  const { user, queryClient } = useAdminDocMutations();
  return useMutation({
    mutationFn: async (input: { documentId: string; topicId: string; pin: string | null }) => {
      const supabase = createClient();
      const { error } = await supabase.rpc("admin_set_topic_document_pin", {
        p_document_id: input.documentId,
        p_pin: input.pin,
      });
      if (error) throw error;
      if (user) {
        await writeAuditLog({
          actorId: user.id,
          action: input.pin ? "reset_topic_document_pin" : "remove_topic_document_pin",
          entityType: "topic_document",
          entityId: input.documentId,
        });
      }
    },
    onSuccess: (_data, vars) => queryClient.invalidateQueries({ queryKey: ["admin-topic-documents", vars.topicId] }),
  });
}

export function useDeleteTopicDocument() {
  const { user, queryClient } = useAdminDocMutations();
  return useMutation({
    mutationFn: async (input: { documentId: string; topicId: string; filePath: string; titleEn: string }) => {
      const supabase = createClient();
      await supabase.storage.from("topic-documents").remove([input.filePath]);
      const { error } = await supabase.from("topic_documents").delete().eq("id", input.documentId);
      if (error) throw error;
      if (user) {
        await writeAuditLog({
          actorId: user.id,
          action: "delete_topic_document",
          entityType: "topic_document",
          entityId: input.documentId,
          before: { title_en: input.titleEn },
        });
      }
    },
    onSuccess: (_data, vars) => queryClient.invalidateQueries({ queryKey: ["admin-topic-documents", vars.topicId] }),
  });
}

function useAdminDocMutations() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();
  return { user, queryClient };
}
