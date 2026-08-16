-- Agent's own phone number, used to bridge outbound calls (Twilio calls the
-- agent first, then connects them to the lead).

alter table public.profiles add column phone text;
