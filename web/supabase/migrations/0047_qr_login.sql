-- WhatsApp-Web-style QR login: a laptop shows a QR code, a phone that's
-- already signed in scans + approves it, and the laptop gets a session
-- handed to it. Token is stored only as a hash, single-use (deleted the
-- moment status/route.ts delivers an approved result), 2-minute expiry.
create table qr_login_requests (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  status text not null default 'pending' check (status in ('pending', 'approved', 'denied')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  approved_by uuid references profiles (id),
  access_token text,
  refresh_token text,
  request_ip text,
  request_user_agent text
);
create index qr_login_requests_expires_idx on qr_login_requests (expires_at);

alter table qr_login_requests enable row level security;
-- No policies: every access goes through service-role route handlers
-- (src/app/api/qr-login/*), never queried directly from client code.
