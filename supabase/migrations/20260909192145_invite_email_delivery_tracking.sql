alter table public.space_invites
  add column if not exists email_sent_at timestamptz null,
  add column if not exists email_send_count integer not null default 0;

alter table public.space_invites
  drop constraint if exists space_invites_email_send_count_check;

alter table public.space_invites
  add constraint space_invites_email_send_count_check
  check (email_send_count >= 0 and email_send_count <= 5);
