-- The category cards in the UI show a short description and a code
-- badge (design/Screenshot 073906) that weren't in the original §3.2
-- schema. Adding them here rather than faking them client-side.
alter table categories
  add column if not exists code text,
  add column if not exists description_en text,
  add column if not exists description_ne text;

-- Backfill the four categories from supabase/seed.sql, if present.
update categories set
  code = 'GOV-01', description_en = 'Inspector, ASI, and Constable level examinations.',
  description_ne = 'इन्स्पेक्टर, सहायक निरीक्षक र कन्स्टेबल तहका परीक्षाहरू।'
where slug = 'nepal-police';

update categories set
  code = 'EDU-02', description_en = 'Primary, Lower Secondary, and Secondary levels.',
  description_ne = 'प्राथमिक, निम्न माध्यमिक र माध्यमिक तह।'
where slug = 'shikshak-sewa';

update categories set
  code = 'FIN-03', description_en = 'NRB, RBB, NBL, and ADBL preparation materials.',
  description_ne = 'NRB, RBB, NBL, र ADBL तयारी सामग्रीहरू।'
where slug = 'bank-financial';

-- NOTE: this category actually holds the seeded question set below, so
-- it stays active (unlike the mock UI's original "locked" placeholder).
update categories set
  code = 'CIV-04', description_en = 'Kharidar level foundation course and practice papers.',
  description_ne = 'खरिदार तहको आधारभूत कोर्स र अभ्यास प्रश्नपत्रहरू।'
where slug = 'kharidar';
