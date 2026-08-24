-- A readable reference library (not quizzes) — admin-authored study
-- documents tagged by a free-text category (Gorkhapatra, Bank, TSC,
-- etc.) rather than the 4-tier exam taxonomy, since these are flat
-- documents, not category>subject>topic>set content. Free to read;
-- download/export is gated by `access` (mirrors question_sets.access,
-- same free/premium convention — no payment processor wired in yet,
-- this is the gate a future payment integration will unlock).
create table if not exists study_materials (
  id uuid primary key default gen_random_uuid(),
  title_en text not null,
  title_ne text not null,
  category text not null,
  content_en text not null default '',
  content_ne text not null default '',
  source_url text,
  access text not null default 'free' check (access in ('free', 'premium')),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  sort_order int not null default 0,
  created_by uuid references profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger study_materials_set_updated_at before update on study_materials
  for each row execute function set_updated_at();
create index if not exists study_materials_category_status_idx on study_materials (category, status);

alter table study_materials enable row level security;
create policy study_materials_select on study_materials for select
  using (status = 'published' or is_staff_or_above());
create policy study_materials_write on study_materials for all
  using (is_staff_or_above()) with check (is_staff_or_above());
