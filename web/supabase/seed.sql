-- Manual seed — NOT an auto-applied migration. Mirrors the shapes in
-- web/src/lib/mock/data.ts so the first screen swapped off mock data
-- has real rows to point at. Run by hand after the migrations above.

insert into categories (id, name_en, name_ne, slug, icon, sort_order) values
  ('00000000-0000-0000-0000-000000000001', 'Nepal Police', 'नेपाल प्रहरी', 'nepal-police', 'shield', 1),
  ('00000000-0000-0000-0000-000000000002', 'Shikshak Sewa', 'शिक्षक सेवा', 'shikshak-sewa', 'grad-cap', 2),
  ('00000000-0000-0000-0000-000000000003', 'Bank & Financial', 'बैंकिङ तथा वित्तीय', 'bank-financial', 'bank', 3),
  ('00000000-0000-0000-0000-000000000004', 'Civil Service (Kharidar)', 'खरिदार', 'kharidar', 'file-lock', 4)
on conflict (id) do nothing;

insert into levels (id, category_id, name_en, name_ne, slug, sort_order) values
  ('00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000004', 'Kharidar', 'खरिदार', 'kharidar', 1)
on conflict (id) do nothing;

insert into subjects (id, level_id, name_en, name_ne, slug, sort_order) values
  ('00000000-0000-0000-0000-000000000020', '00000000-0000-0000-0000-000000000010', 'General Knowledge', 'सामान्य ज्ञान', 'general-knowledge', 1)
on conflict (id) do nothing;

insert into topics (subject_id, name_en, name_ne, slug, sort_order) values
  ('00000000-0000-0000-0000-000000000020', 'Nepal History & Geography', 'नेपालको इतिहास र भूगोल', 'history-geography', 1),
  ('00000000-0000-0000-0000-000000000020', 'Constitution of Nepal', 'नेपालको संविधान', 'constitution', 2),
  ('00000000-0000-0000-0000-000000000020', 'Economic Development', 'आर्थिक विकास', 'economic-development', 3),
  ('00000000-0000-0000-0000-000000000020', 'Science & Technology', 'विज्ञान र प्रविधि', 'science-technology', 4),
  ('00000000-0000-0000-0000-000000000020', 'International Relations', 'अन्तर्राष्ट्रिय सम्बन्ध', 'international-relations', 5)
on conflict (subject_id, slug) do nothing;

-- Sample published questions
insert into questions (id, type, question_en, question_ne, explanation_en, explanation_ne, difficulty, marks, source, status)
values
  (
    '00000000-0000-0000-0000-000000000101', 'mcq_single',
    'Which is the first bank of Nepal?', 'नेपालको पहिलो बैंक कुन हो?',
    'Nepal Bank Limited is the first bank of Nepal, established Kartik 30, 1994 BS.',
    'नेपाल बैंक लिमिटेड नेपालको पहिलो बैंक हो। यसको स्थापना वि.सं. १९९४ कार्तिक ३० गते भएको थियो।',
    'medium', 1, 'Loksewa 2078 Kharidar, Set B', 'published'
  ),
  (
    '00000000-0000-0000-0000-000000000102', 'mcq_single',
    'Where is Mount Everest located?', 'सगरमाथा कहाँ अवस्थित छ?',
    'Mount Everest lies on the border of Nepal and China (Tibet).',
    'सगरमाथा नेपाल र चीन (तिब्बत) को सीमानामा अवस्थित छ।',
    'easy', 1, null, 'published'
  )
on conflict (id) do nothing;

insert into question_options (question_id, label, text_en, text_ne, is_correct, sort_order) values
  ('00000000-0000-0000-0000-000000000101', 'A', 'Rastriya Banijya Bank', 'राष्ट्रिय वाणिज्य बैंक', false, 1),
  ('00000000-0000-0000-0000-000000000101', 'B', 'Nepal Rastra Bank', 'नेपाल राष्ट्र बैंक', false, 2),
  ('00000000-0000-0000-0000-000000000101', 'C', 'Nepal Bank Limited', 'नेपाल बैंक लिमिटेड', true, 3),
  ('00000000-0000-0000-0000-000000000101', 'D', 'Agricultural Development Bank', 'कृषि विकास बैंक', false, 4),
  ('00000000-0000-0000-0000-000000000102', 'A', 'India', 'भारत', false, 1),
  ('00000000-0000-0000-0000-000000000102', 'B', 'Nepal', 'नेपाल', true, 2),
  ('00000000-0000-0000-0000-000000000102', 'C', 'China', 'चीन', false, 3),
  ('00000000-0000-0000-0000-000000000102', 'D', 'Bhutan', 'भुटान', false, 4)
on conflict (question_id, label) do nothing;

insert into question_sets (id, title_en, title_ne, slug, category_id, level_id, subject_id, set_number, duration_seconds, total_marks, mode, access, status, published_at)
values (
  '00000000-0000-0000-0000-000000000201', 'General Knowledge Set 2.3', 'सामान्य ज्ञान सेट २.३', 'kharidar-gk-set-2-3',
  '00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000020',
  '2.3', 2700, 2, 'practice', 'free', 'published', now()
) on conflict (id) do nothing;

insert into set_questions (set_id, question_id, sort_order) values
  ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000101', 1),
  ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000102', 2)
on conflict (set_id, question_id) do nothing;
