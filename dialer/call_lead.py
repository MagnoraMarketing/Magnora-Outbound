"""Dispatch outbound-agenten (agent.py) til at ringe ét lead op.

Kræver at agenten kører (fx `python agent.py dev` eller `python agent.py start`
et andet sted / i produktion) - dette script beder blot LiveKit om at
dispatche agenten til et nyt rum og ringe op.

Brug:
    python call_lead.py +4512345678 \\
        --lead-name "Jens Jensen" \\
        --transfer-to +4587654321 \\
        --instructions "Custom script for dette opkald..."
"""

from __future__ import annotations

import argparse
import asyncio
import json
import uuid

from dotenv import load_dotenv
from livekit import api

AGENT_NAME = "outbound-caller"

load_dotenv()


async def dispatch_call(
    phone_number: str,
    lead_name: str | None = None,
    transfer_to: str | None = None,
    instructions: str | None = None,
) -> None:
    room_name = f"lead-call-{uuid.uuid4().hex[:8]}"
    metadata = json.dumps(
        {
            "phone_number": phone_number,
            "lead_name": lead_name,
            "transfer_to": transfer_to,
            "instructions": instructions,
        }
    )

    lkapi = api.LiveKitAPI()
    try:
        dispatch = await lkapi.agent_dispatch.create_dispatch(
            api.CreateAgentDispatchRequest(
                agent_name=AGENT_NAME,
                room=room_name,
                metadata=metadata,
            )
        )
        print(f"Dispatchet opkald til {phone_number} i rum '{room_name}' (dispatch id: {dispatch.id})")
    finally:
        await lkapi.aclose()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("phone_number", help="Telefonnummer der skal ringes til, fx +4512345678")
    parser.add_argument("--lead-name", default=None, help="Leadets navn (bruges i standard-scriptet)")
    parser.add_argument("--transfer-to", default=None, help="Nummer der kan stilles om til")
    parser.add_argument(
        "--instructions",
        default=None,
        help="Overskriv agentens standard-script for dette specifikke opkald",
    )
    args = parser.parse_args()

    asyncio.run(
        dispatch_call(
            phone_number=args.phone_number,
            lead_name=args.lead_name,
            transfer_to=args.transfer_to,
            instructions=args.instructions,
        )
    )


if __name__ == "__main__":
    main()
