# Magnora Outbound

A modern, lightweight outbound sales cockpit. Import leads, open the dialer, call, log an outcome, and
move automatically to the next lead — built with Next.js, Supabase, and Telnyx.

## Stack

- **Next.js** (App Router) + **TypeScript** + **Tailwind CSS**
- **Supabase** — Postgres database, Auth, and Row Level Security
- **Telnyx** — outbound calling *and* in-app phone number search/purchase (with a built-in demo mode
  when it isn't configured)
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

   The service role key is server-only — it's never sent to the browser and is only used by the Telnyx
   webhook route (`/api/telnyx/webhook`), which runs without a logged-in user session.

### Run the database schema

In the Supabase dashboard, open **SQL Editor** and run the migrations in `supabase/migrations/` **in order**:

```
0001_initial_schema.sql
0002_rls_policies.sql
0003_functions.sql
0004_campaign_stats_view.sql
0005_profile_phone.sql
0006_phone_numbers.sql
0007_calling_preferences.sql
```

Or, if you use the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started):

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

This creates:

- Tables: `profiles`, `campaigns`, `leads`, `calls`, `callbacks`, `activities`, `phone_numbers`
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

## 3. Configure Telnyx (optional — the app works in demo mode without it)

1. Create an account at [telnyx.com](https://telnyx.com) and verify it (Telnyx requires ID verification
   before you can buy numbers or place calls — this can take a few minutes).
2. **Create an Outbound Voice Profile**: Portal → **Voice** → **Outbound Voice Profiles** → *Add new*.
   This is what actually authorizes and bills outbound calls — a Call Control Application without one
   attached will place calls but see them fail. The portal's Call Control App wizard usually prompts you
   to create/attach one; if you skip it, come back and attach it afterward. **Settings → Calling** in the
   app shows a live "Telnyx setup" check that flags a missing profile.
3. **Create a Call Control Application**: Portal → **Voice** → **Programmable Voice** → **Call Control
   Applications** → *Add new*, and attach the Outbound Voice Profile from the previous step. You don't
   need to set a webhook URL here — the app sends `webhook_url` on every API call it makes, so a single
   Call Control App works for everything. Copy its **Application ID** — this is your
   `TELNYX_CONNECTION_ID`.
4. **Get your API key**: Portal → **Account Settings** → **Auth** → **API Keys** → create one. This is
   `TELNYX_API_KEY`.
5. **Get your public key**: same page, **Public Key** — used to verify that webhooks really came from
   Telnyx (Ed25519 signatures, not a shared secret). This is `TELNYX_PUBLIC_KEY`.
6. Add to `.env.local`:

   ```env
   TELNYX_API_KEY=
   TELNYX_PUBLIC_KEY=
   TELNYX_CONNECTION_ID=
   NEXT_PUBLIC_APP_URL=https://your-deployed-domain.com
   ```

7. **Get a phone number.** You don't need to leave the app for this — go to **Settings → Phone Numbers**,
   search by country/area code/type, and buy one directly through the Telnyx Numbers API. It's
   automatically attached to your Call Control Application and set up as your outbound caller ID. (You
   can also buy a number in the Telnyx portal and paste it into the "Fallback caller ID" field in
   **Settings → Calling** instead.)
8. In the app, go to **Settings → Calling** and enter **your own phone number**. The dialer's calling
   pattern is a click-to-call bridge: when you press *Call*, Telnyx calls **you** first; once you pick
   up, it dials the lead and bridges the two calls together. This means no browser microphone or WebRTC
   setup is required. The same screen also has **Answering Machine Detection** (off / standard / premium)
   and a **caller ID name** — both are real Telnyx Call Control parameters passed straight into the call
   to the lead.

### What's wired up beyond just calling

Since the ask was to lean on Telnyx "as much as possible," this isn't just call placement:

- **Number search & purchase** (`/api/telnyx/numbers/search`, `/api/telnyx/numbers/order`) — the Telnyx
  Numbers API, searchable by country, area code, and number type (local/toll-free/mobile/national),
  with live monthly/upfront pricing and voice/SMS feature badges shown before you buy.
- **Number management** (`/api/telnyx/numbers`, `/api/telnyx/numbers/[id]`) — list every number you've
  bought, set which one is the default outbound caller ID, or release a number you no longer need.
- **Call Control webhooks** (`/api/telnyx/webhook`) — a single endpoint handles the whole call lifecycle
  (`call.initiated`, `call.answered`, `call.hangup`) for both legs of the bridge and drives the `calls`
  table, which stays the source of truth regardless of what the browser thinks is happening.
- **Answering Machine Detection** — standard or premium AMD on the leg dialed to the lead
  (`answering_machine_detection`). When it flags likely voicemail (`call.machine.*.detection.ended`),
  the app logs it to the lead's activity feed — it doesn't auto-set an outcome, the agent still decides.
- **Caller ID name** (`from_display_name`) — shown on the lead's phone alongside the number, where the
  carrier supports it.
- **Setup diagnostics** (`/api/telnyx/status`, shown in **Settings → Calling**) — checks that your Call
  Control Application is active and has an Outbound Voice Profile attached, and surfaces a warning
  in-app if not, instead of failing silently on the first real call.

### Configure Telnyx webhooks

`NEXT_PUBLIC_APP_URL` must be a publicly reachable HTTPS URL for Telnyx to call back into the app (use a
tool like `ngrok` for local testing). The app passes `webhook_url` on every call it places, so there's
nothing to configure in the Telnyx portal itself — one endpoint handles everything:

- `POST /api/telnyx/webhook` — receives `call.initiated` / `call.answered` / `call.hangup` (and, when AMD
  is enabled, `call.machine.detection.ended` / `call.machine.premium.detection.ended`) events for both
  call legs, dials the lead once the agent picks up, bridges the two legs together, and writes
  status/duration/timestamps to the `calls` table.

The route verifies the `telnyx-signature-ed25519` / `telnyx-timestamp` headers against
`TELNYX_PUBLIC_KEY` (asymmetric Ed25519, not an HMAC secret), so it only accepts genuine requests signed
by Telnyx.

**Without Telnyx configured**, the dialer runs in a clean demo mode: calls simulate ringing → connected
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
3. Set `NEXT_PUBLIC_APP_URL` to your production Vercel URL (needed for Telnyx webhooks and auth
   redirects).
4. Deploy. Update the Supabase **Site URL** / redirect URLs and re-check Telnyx calls once the domain is
   live.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anon/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-only key used by the Telnyx webhook route. Never exposed to the client. |
| `TELNYX_API_KEY` | No | Enables live calling and number search/purchase when set with the two variables below |
| `TELNYX_PUBLIC_KEY` | No | Verifies Telnyx webhook signatures (Ed25519) |
| `TELNYX_CONNECTION_ID` | No | ID of your Call Control Application — required for every call and number order |
| `TELNYX_PHONE_NUMBER` | No | Fallback caller ID (E.164, e.g. `+15551234567`) used if no number is bought/set as default in-app |
| `NEXT_PUBLIC_APP_URL` | Yes for live calls | Public base URL, used for Telnyx webhooks and auth email links |

## Project structure

```
app/
  (auth)/            Login, register, forgot/reset password
  (app)/              Authenticated app shell: dashboard, leads, campaigns, dialer, callbacks, activity, settings
  actions/            Server actions (campaigns, leads, callbacks, settings, demo data, dialer)
  api/
    calls/            start / status / [id] — call lifecycle, called from the browser
    telnyx/
      webhook/         Call Control webhook (no user session, Ed25519 signature-verified)
      numbers/         search / order / [id] (set default, release) — number search & purchase
      status/          Setup diagnostics — connection + Outbound Voice Profile check
    leads/import/     CSV import endpoint
  auth/callback/       Supabase auth email redirect handler
components/
  layout/, ui/, dashboard/, campaigns/, leads/, csv-import/, dialer/, callbacks/, settings/
lib/
  supabase/           Browser, server, admin (service-role) clients + middleware session refresh
  types/, constants.ts, utils.ts, csv.ts, telnyx.ts, env.ts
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
schema rework — Telnyx's Call Control API already supports server-side recording and real-time
transcription on the same call legs this app dials, so turning those on later is a parameter change, not
an architecture change. None of that is implemented in this MVP — only the underlying structure supports
it.
