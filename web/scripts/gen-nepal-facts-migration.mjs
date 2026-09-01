// One-off: generates supabase/migrations/0043_nepal_facts_cms.sql from
// scripts/data/nepal-district-facts.mjs. Run manually, not part of build.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DISTRICTS, PEAK_FACTS } from "./data/nepal-district-facts.mjs";
import { PEAK_MARKERS } from "../src/lib/nepal-map/districts.generated.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function esc(s) {
  if (s === null || s === undefined) return "null";
  if (typeof s === "number") return String(s);
  return `'${String(s).replace(/'/g, "''")}'`;
}

const header = `-- Powers the interactive Nepal map on the dashboard/tools area: hover/tap
-- reveals real GK facts per district (and per major peak) that double as
-- exam-prep content, not just decoration. Mirrors gorkhapatra_entries'
-- admin-editable CMS pattern (0038) so staff can refine facts post-launch
-- without a code deploy, while geometry (SVG paths/centroids) stays static
-- in code (src/lib/nepal-map/districts.generated.ts) since it never
-- changes and doesn't belong in a content table.
create table if not exists nepal_facts (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('district', 'peak')),
  slug text not null unique,
  name_en text not null,
  name_ne text not null,
  province int,
  headquarters_en text,
  headquarters_ne text,
  area_sq_km numeric,
  population int,
  elevation_m int,
  famous_places_en text,
  famous_places_ne text,
  facts_en text not null default '',
  facts_ne text not null default '',
  status text not null default 'published' check (status in ('draft', 'published')),
  created_by uuid references profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger nepal_facts_set_updated_at before update on nepal_facts
  for each row execute function set_updated_at();
create index if not exists nepal_facts_kind_idx on nepal_facts (kind);

alter table nepal_facts enable row level security;
create policy nepal_facts_select on nepal_facts for select
  using (status = 'published' or is_staff_or_above());
create policy nepal_facts_write on nepal_facts for all
  using (is_staff_or_above()) with check (is_staff_or_above());

insert into nepal_facts (kind, slug, name_en, name_ne, province, headquarters_en, headquarters_ne, area_sq_km, population, elevation_m, famous_places_en, famous_places_ne, facts_en, facts_ne, status) values
`;

// nameEn isn't stored in DISTRICTS; join against the generated geometry file by slug for exactness.
import { DISTRICT_PATHS } from "../src/lib/nepal-map/districts.generated.ts";
const nameBySlug = Object.fromEntries(DISTRICT_PATHS.map((d) => [d.slug, d.nameEn]));
const provinceBySlug = Object.fromEntries(DISTRICT_PATHS.map((d) => [d.slug, d.province]));

const districtRowsFinal = DISTRICTS.map((d) => {
  const nameEn = nameBySlug[d.slug];
  const province = provinceBySlug[d.slug];
  if (!nameEn) throw new Error(`No geometry match for district slug: ${d.slug}`);
  return `  ('district', ${esc(d.slug)}, ${esc(nameEn)}, ${esc(d.nameNe)}, ${province}, ${esc(d.hqEn)}, ${esc(d.hqNe)}, ${d.area}, ${d.pop}, null, ${esc(d.famousEn)}, ${esc(d.famousNe)}, ${esc(d.factEn)}, ${esc(d.factNe)}, 'published')`;
});

const peakRows = PEAK_MARKERS.map((p) => {
  const facts = PEAK_FACTS[p.slug];
  if (!facts) throw new Error(`No facts for peak slug: ${p.slug}`);
  return `  ('peak', ${esc(p.slug)}, ${esc(p.nameEn)}, ${esc(facts.nameNe)}, null, null, null, null, null, ${p.elevationM}, ${esc(facts.famousEn)}, ${esc(facts.famousNe)}, ${esc(facts.factEn)}, ${esc(facts.factNe)}, 'published')`;
});

const allRows = [...districtRowsFinal, ...peakRows];
const sql = header + allRows.join(",\n") + ";\n";

const outPath = path.join(__dirname, "../supabase/migrations/0043_nepal_facts_cms.sql");
writeFileSync(outPath, sql);
console.log(`Wrote ${allRows.length} rows (${districtRowsFinal.length} districts + ${peakRows.length} peaks) to ${outPath}`);
