-- Outbound-calling preferences backed directly by Telnyx Call Control
-- features: Answering Machine Detection and a caller ID name shown to leads.

create type amd_mode as enum ('disabled', 'detect', 'premium');

alter table public.profiles add column amd_mode amd_mode not null default 'disabled';
alter table public.profiles add column caller_id_name text;
