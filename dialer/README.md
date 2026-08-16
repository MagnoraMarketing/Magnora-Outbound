# Dialer

Udgående opkald til Magnora Outbound, bygget på [LiveKit](https://livekit.io) SIP
+ [LiveKit Agents](https://docs.livekit.io/agents/). To måder at ringe på:

1. **Manuelt** – en menneskelig agent ringer selv ud til et nummer og joiner
   opkaldet via `scripts/manual-call.sh`.
2. **AI-agent** – en tilpasselig LiveKit-agent (`agent.py`) ringer selv leads
   op og fører samtalen, dispatchet via `call_lead.py` / `call_leads_batch.py`.

Begge dele kører oven på den samme LiveKit-opsætning og SIP-trunk.

## 1. Installér LiveKit CLI

```bash
brew install livekit-cli
```

Verificér: `lk --version`.

## 2. Log ind / forbind CLI'en til jeres LiveKit-projekt

Nemmeste vej (LiveKit Cloud, åbner browser til login):

```bash
lk cloud auth
```

Alternativt, sæt projektet op manuelt med nøglerne fra trin 3:

```bash
lk project add \
  --url "$LIVEKIT_URL" \
  --api-key "$LIVEKIT_API_KEY" \
  --api-secret "$LIVEKIT_API_SECRET" \
  --name magnora-outbound --default
```

## 3. API-nøgler – hvilke, og hvor

Kopiér `.env.example` til `.env` og udfyld:

```bash
cp .env.example .env
```

| Variabel | Hvad den bruges til | Hvor du finder den |
|---|---|---|
| `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | Forbindelse til jeres LiveKit-projekt (bruges af CLI, agent og dispatch-scripts) | [cloud.livekit.io](https://cloud.livekit.io) → jeres projekt → **Settings → API Keys**. Selv-hostet: nøglerne fra jeres `livekit.yaml`/deploy. |
| `SIP_OUTBOUND_TRUNK_ID` | Fortæller LiveKit hvilken SIP-trunk udgående opkald skal sendes gennem | Genereres i trin 4 ved at køre `scripts/setup-sip-trunk.sh` – ID'et printes i terminalen og skal indsættes her |
| `OPENAI_API_KEY` | LLM'en der fører samtalen i AI-agenten | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) |
| `DEEPGRAM_API_KEY` | Tale-til-tekst (STT) for AI-agenten | [console.deepgram.com](https://console.deepgram.com) |
| `CARTESIA_API_KEY` | Tekst-til-tale (TTS) for AI-agenten | [play.cartesia.ai](https://play.cartesia.ai) → API Keys |

`.env` er kun til lokal udvikling og læses af Python-scripts via `python-dotenv`
og af shell-scripts. Den er **ikke** git-tracket (se `.gitignore`) – i
produktion sættes de samme variabler som rigtige environment-variabler.

De tre AI-nøgler (OpenAI/Deepgram/Cartesia) skal kun bruges hvis I vil bruge
`agent.py`. Ren manuel opringning (`scripts/manual-call.sh`) kræver kun
LiveKit- og SIP-trunk-opsætningen.

## 4. Opsæt jeres udgående SIP-trunk

Udfyld `trunk/outbound-trunk.json` med jeres SIP/telefoni-udbyders
oplysninger (fx Twilio Elastic SIP Trunking, Telnyx, eller anden udbyder der
understøtter SIP trunking):

```json
{
  "trunk": {
    "name": "magnora-outbound-trunk",
    "address": "your-sip-provider.pstn.example.com",
    "numbers": ["+45XXXXXXXX"],
    "auth_username": "your-sip-username",
    "auth_password": "your-sip-password"
  }
}
```

Kør derefter:

```bash
./scripts/setup-sip-trunk.sh
```

Kopiér `sipTrunkId` fra output ind i `.env` som `SIP_OUTBOUND_TRUNK_ID`.

## 5. Ring manuelt ud

```bash
./scripts/manual-call.sh +4512345678
```

Dette opretter et LiveKit-rum og ringer nummeret op via SIP-trunken. En
menneskelig agent joiner det samme rum for at tale med den, der besvarer
opkaldet – fx via [meet.livekit.io](https://meet.livekit.io) (indsæt jeres
`LIVEKIT_URL` og et token), eller jeres egen frontend hvis I bygger en.

## 6. AI-agent der ringer til leads

Installér Python-afhængigheder (Python 3.9+):

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
```

Download modellen til turn-detection/VAD (kun nødvendigt første gang):

```bash
python agent.py download-files
```

Start agenten (dev-mode, kører lokalt og venter på dispatch-jobs):

```bash
python agent.py dev
```

### Tilpas agentens script

Rediger `DEFAULT_INSTRUCTIONS` i `agent.py` til jeres eget lead-script/tone.
I kan også overskrive det pr. opkald ved at sende `instructions` i metadata
(se `call_lead.py --instructions` eller `instructions`-kolonnen i CSV'en).

### Ring ét lead op

```bash
python call_lead.py +4512345678 --lead-name "Jens Jensen" --transfer-to +4587654321
```

### Ring en hel leadliste op

Udfyld en CSV som `leads.example.csv` (kolonner: `phone_number`, `lead_name`,
`transfer_to`, `instructions` – kun `phone_number` er påkrævet):

```bash
python call_leads_batch.py leads.csv --delay 5 --concurrency 2
```

`--concurrency` styrer hvor mange opkald der er i gang samtidig, `--delay`
hvor mange sekunder der går mellem opkald pr. samtidighedsslot – juster efter
hvad jeres SIP-trunk/udbyder tillader.

### Dispatch direkte via LiveKit CLI (alternativ til call_lead.py)

```bash
lk dispatch create \
  --new-room \
  --agent-name outbound-caller \
  --metadata '{"phone_number": "+4512345678", "lead_name": "Jens Jensen"}'
```

## Filoversigt

```
dialer/
  agent.py                  Tilpasselig AI-agent der ringer op og fører samtalen
  call_lead.py               Dispatch agenten til ét lead
  call_leads_batch.py         Dispatch agenten til en hel CSV-liste af leads
  leads.example.csv          Skabelon til leadliste
  trunk/outbound-trunk.json   SIP-trunk-konfiguration (udfyldes med jeres udbyder)
  scripts/setup-sip-trunk.sh  Opretter SIP-trunken i LiveKit via `lk`
  scripts/manual-call.sh      Ringer manuelt et nummer op via `lk`
  .env.example                Skabelon for API-nøgler/config
```

## I produktion

Kør `agent.py` som en langtidskørende worker (`python agent.py start`, fx i en
container/service) i stedet for `dev`-mode. Dispatch-scripts (`call_lead.py`,
`call_leads_batch.py`) eller `lk dispatch create` kan derefter kaldes fra
jeres CRM/backend, når I vil have agenten til at ringe et lead op.
