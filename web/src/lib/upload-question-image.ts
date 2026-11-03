import { createClient } from "@/lib/supabase/client";
import { readImageDimensions } from "@/lib/parse-inline-images";

/** Uploads a question's photo (a screenshot, scan, or pasted clipboard
 *  image, anything that can't be meaningfully described as text or a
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

/** Same upload, plus the image's real pixel dimensions (read from the
 *  file locally, no extra request) so the inline-image marker can
 *  carry them and the player can reserve exact space for the image
 *  before it loads — otherwise content below it visibly jumps once it
 *  finishes downloading, which is exactly the "options move around"
 *  complaint this exists to prevent. */
export async function uploadQuestionImageWithDimensions(
  file: File,
): Promise<{ url: string; width?: number; height?: number }> {
  const [url, dims] = await Promise.all([uploadQuestionImage(file), readImageDimensions(file)]);
  return { url, width: dims?.width, height: dims?.height };
}
