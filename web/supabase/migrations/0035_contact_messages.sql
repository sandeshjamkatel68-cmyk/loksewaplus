-- The footer's "Contact" link was a bare mailto:, which silently does
-- nothing for a visitor with no mail client configured (the common
-- case on a phone browser). Replaces it with a real form backed by a
-- table any admin/staff can read, independent of whether outbound
-- email (Resend) is wired up yet.
create table if not exists contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  status text not null default 'new' check (status in ('new', 'read', 'archived')),
  created_at timestamptz not null default now()
);
create index if not exists contact_messages_created_at_idx on contact_messages (created_at desc);

alter table contact_messages enable row level security;

-- Anyone can submit the public contact form; only staff can read
-- submissions back. Length caps here are a basic abuse guard — the
-- route handler validates the same before insert, this is the
-- database-level backstop.
create policy contact_messages_insert on contact_messages for insert
  with check (
    length(name) between 1 and 200
    and length(email) between 3 and 320
    and length(message) between 1 and 5000
  );

create policy contact_messages_select on contact_messages for select using (is_staff_or_above());
create policy contact_messages_update on contact_messages for update using (is_staff_or_above()) with check (is_staff_or_above());
