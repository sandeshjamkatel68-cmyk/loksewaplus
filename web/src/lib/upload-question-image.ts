import { createClient } from "@/lib/supabase/client";

/** Uploads a question's photo (a screenshot, scan, or pasted clipboard
 *  image — anything that can't be meaningfully described as text or a
 *  simple SHAPE: diagram) to the question-images bucket and returns its
 *  public URL, ready to store in questions.image_url. Same upload shape
 *  as the taxonomy-images flow (admin/taxonomy.ts). */
export async function uploadQuestionImage(file: File): Promise<string> {
  const supabase = createClient();
  const ext = file.name.split(".").pop()?.toLowerCase() || (file.type.split("/")[1] ?? "png");
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from("question-images").upload(path, file, {
    upsert: true,
    cacheControl: "3600",
    contentType: file.type || undefined,
  });
  if (error) throw error;
  const { data } = supabase.storage.from("question-images").getPublicUrl(path);
  return data.publicUrl;
}
