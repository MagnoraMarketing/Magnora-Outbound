# Magnora Outbound

A modern, lightweight outbound sales cockpit. Import leads, open the dialer, call, log an outcome, and
move automatically to the next lead — built with Next.js, Supabase, and Twilio.

## Stack

- **Next.js** (App Router) + **TypeScript** + **Tailwind CSS**
- **Supabase** — Postgres database, Auth, and Row Level Security
- **Twilio** — outbound calling (with a built-in demo mode when it isn't configured)
- Deploys to **Vercel**

## 1. Install

```bash
npm install
```

## 2. Configure Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In **Project Settings → API**, copy the **Project URL**, **anon public key**, and **service_role key**.
3. Copy `.env.example` to `.env.local` and fill in:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   SUPABASE_SERVICE_ROLE_KEY=
   ```

   The service role key is server-only — it's never sent to the browser and is only used by the Twilio
   webhook routes (`/api/twilio/*`), which run without a logged-in user session.

### Run the database schema

In the Supabase dashboard, open **SQL Editor** and run the migrations in `supabase/migrations/` **in order**:

```
0001_initial_schema.sql
0002_rls_policies.sql
0003_functions.sql
0004_campaign_stats_view.sql
0005_profile_phone.sql
```

Or, if you use the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started):

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

This creates:

- Tables: `profiles`, `campaigns`, `leads`, `calls`, `callbacks`, `activities`
- Row Level Security policies so every user only ever sees their own data
- `get_next_eligible_lead()` — an atomic, lock-based function the dialer uses to hand out the next lead
  without two sessions ever calling the same one at once
- `get_dashboard_stats()` and the `campaign_stats` view, used by the dashboard and campaign screens
- A trigger that creates a `profiles` row automatically when someone signs up

### Auth email redirects

In **Authentication → URL Configuration**, set the **Site URL** to your app's URL (e.g.
`http://localhost:3000` locally, or your Vercel domain in production), and add
`{SITE_URL}/auth/callback` to the allowed redirect URLs. This is used for email confirmation and
password reset links.

## 3. Configure Twilio (optional — the app works in demo mode without it)

1. Create a Twilio account at [twilio.com](https://twilio.com) and buy a phone number capable of voice.
2. From the [Twilio Console](https://console.twilio.com), copy your **Account SID** and **Auth Token**.
3. Add to `.env.local`:

   ```env
   TWILIO_ACCOUNT_SID=
   TWILIO_AUTH_TOKEN=
   TWILIO_PHONE_NUMBER=+1XXXXXXXXXX
   NEXT_PUBLIC_APP_URL=https://your-deployed-domain.com
   ```

4. In the app, go to **Settings → Calling** and enter **your own phone number**. The dialer's calling
   pattern is a standard click-to-call bridge: when you press *Call*, Twilio calls **you** first; once
   you pick up, it dials the lead and bridges the two calls together. This means no browser microphone
   or WebRTC setup is required.

### Configure Twilio webhooks

`NEXT_PUBLIC_APP_URL` must be a publicly reachable HTTPS URL for Twilio to call back into the app (use a
tool like `ngrok` for local testing). The app builds the webhook URLs itself when it starts a call —
you don't need to configure anything in the Twilio phone number settings for outbound calls to work. The
two webhook endpoints are:

- `POST /api/twilio/voice` — returns the TwiML that bridges the agent's call to the lead
- `POST /api/twilio/status` — receives call status updates (ringing, answered, completed, busy, failed,
  no-answer) and writes them to the `calls` table

Both routes verify the `X-Twilio-Signature` header against `TWILIO_AUTH_TOKEN`, so they only accept
genuine requests from Twilio.

**Without Twilio configured**, the dialer runs in a clean demo mode: calls simulate ringing → connected
locally in the browser, so the full flow (call → outcome → callback → next lead) can be tested end to
end without placing a real call.

## 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), create an account, and either import a CSV or click
**Load demo data** on the dashboard/settings page to populate a sample campaign with 15 fictional leads.

## 5. Deploy to Vercel

1. Push this repository to GitHub and import it in [Vercel](https://vercel.com/new).
2. Add the environment variables from `.env.example` in **Project Settings → Environment Variables**.
3. Set `NEXT_PUBLIC_APP_URL` to your production Vercel URL (needed for Twilio webhooks and auth
   redirects).
4. Deploy. Update the Supabase **Site URL** / redirect URLs and re-check Twilio calls once the domain is
   live.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anon/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-only key used by Twilio webhooks. Never exposed to the client. |
| `TWILIO_ACCOUNT_SID` | No | Enables live calling when set with the two variables below |
| `TWILIO_AUTH_TOKEN` | No | Also used to verify Twilio webhook signatures |
| `TWILIO_PHONE_NUMBER` | No | The number Twilio calls from (E.164 format, e.g. `+15551234567`) |
| `NEXT_PUBLIC_APP_URL` | Yes for live calls | Public base URL, used for Twilio webhooks and auth email links |

## Project structure

```
app/
  (auth)/            Login, register, forgot/reset password
  (app)/              Authenticated app shell: dashboard, leads, campaigns, dialer, callbacks, activity, settings
  actions/            Server actions (campaigns, leads, callbacks, settings, demo data, dialer)
  api/
    calls/            start / status / [id] — call lifecycle, called from the browser
    twilio/           voice / status — Twilio webhooks (no user session, signature-verified)
    leads/import/     CSV import endpoint
  auth/callback/       Supabase auth email redirect handler
components/
  layout/, ui/, dashboard/, campaigns/, leads/, csv-import/, dialer/, callbacks/, settings/
lib/
  supabase/           Browser, server, admin (service-role) clients + middleware session refresh
  types/, constants.ts, utils.ts, csv.ts, twilio.ts, env.ts
supabase/
  migrations/          SQL schema, RLS policies, and functions, in numeric order
```

## Core flow

Import a CSV → map columns → leads land in a campaign → **Start Dialer** → the dialer locks and shows
the next eligible lead (skipping `Sold` and `Do Not Call`, and leads with a future callback) → **Call** →
pick an outcome (keyboard shortcuts `1`–`7`, `Space` to call, `N` to skip) → if **Callback**, set a
date/time/note → the outcome and lead status save automatically, the lead's lock releases, and the next
eligible lead loads.

## Architecture notes for future expansion

The schema and RLS are scoped per-user (`user_id` on every table) rather than hardcoding a single-tenant
assumption, and the dialer's lead-locking function (`get_next_eligible_lead`) is written so multiple
concurrent sessions can safely pull from the same campaign without double-dialing a lead — this is the
seam multi-agent support would build on later. Call recording, transcripts, AI summaries, and CRM
integrations (HubSpot, Pipedrive) can hang off the existing `calls` and `activities` tables without a
schema rework. None of that is implemented in this MVP — only the underlying structure supports it.
