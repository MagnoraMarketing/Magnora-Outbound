#!/usr/bin/env bash
# Ringer manuelt ud til et telefonnummer via LiveKit CLI.
#
# Nummeret forbindes ind i et LiveKit-rum via jeres SIP-trunk. En menneskelig
# agent joiner det samme rum (fx via LiveKit Meet: https://meet.livekit.io,
# eller jeres egen frontend) for at tale med den, der bliver ringet op.
#
# Brug: ./scripts/manual-call.sh +4512345678 [rum-navn]

set -euo pipefail
cd "$(dirname "$0")/.."

if [ -f .env ]; then
  set -a
  source .env
  set +a
fi

PHONE_NUMBER="${1:?Angiv telefonnummer, fx ./scripts/manual-call.sh +4512345678}"
ROOM_NAME="${2:-manual-call-$(date +%s)}"

: "${SIP_OUTBOUND_TRUNK_ID:?SIP_OUTBOUND_TRUNK_ID mangler - sæt den i .env (se scripts/setup-sip-trunk.sh)}"

echo "Ringer til $PHONE_NUMBER i rum '$ROOM_NAME'..."
lk sip participant create \
  --room "$ROOM_NAME" \
  --trunk "$SIP_OUTBOUND_TRUNK_ID" \
  --call "$PHONE_NUMBER" \
  --identity "phone-lead"

echo
echo "Join rummet '$ROOM_NAME' som menneskelig agent for at tale med opkaldet,"
echo "fx via https://meet.livekit.io med jeres LiveKit-URL og et token."
