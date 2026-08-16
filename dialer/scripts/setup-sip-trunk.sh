#!/usr/bin/env bash
# Opretter (eller opdaterer) den udgående SIP-trunk i LiveKit via LiveKit CLI.
#
# Forudsætninger:
#   - `brew install livekit-cli`
#   - `lk cloud auth` er kørt, eller LIVEKIT_URL/LIVEKIT_API_KEY/LIVEKIT_API_SECRET
#     er sat (fx via .env, se README.md)
#   - dialer/trunk/outbound-trunk.json er udfyldt med jeres SIP-udbyders
#     oplysninger (address, numre, brugernavn/kodeord)
#
# Kør fra dialer/-mappen: ./scripts/setup-sip-trunk.sh

set -euo pipefail
cd "$(dirname "$0")/.."

if [ -f .env ]; then
  set -a
  source .env
  set +a
fi

echo "Opretter outbound SIP-trunk i LiveKit-projektet..."
lk sip outbound create trunk/outbound-trunk.json

echo
echo "Kopiér 'sipTrunkId' fra output ovenfor ind i .env som SIP_OUTBOUND_TRUNK_ID."
