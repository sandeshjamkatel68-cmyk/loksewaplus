require("dotenv").config({ path: ".env.local" });
const { createClient } = require("@supabase/supabase-js");
const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);
(async () => {
  const { data, error } = await s.from("topics").insert({
    subject_id: "00cdc06f-abd5-45f7-93a5-76ca8b740a34",
    parent_topic_id: "3fe73dbe-d4e4-45e4-9e7a-a96c67b14214",
    name_en: "SCRATCH TEST STRAY TOPIC", name_ne: "SCRATCH TEST STRAY TOPIC",
    slug: "scratch-test-stray-topic",
  }).select().single();
  if (error) throw error;
  console.log("created test stray topic:", data.id);
})();
