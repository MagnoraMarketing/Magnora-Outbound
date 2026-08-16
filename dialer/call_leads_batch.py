"""Ring en hel leadliste op via outbound-agenten (agent.py).

Leser en CSV med kolonnerne: phone_number, lead_name, transfer_to, instructions
(kun phone_number er påkrævet - resten kan stå tomme, se leads.example.csv).

Brug:
    python call_leads_batch.py leads.csv --delay 5 --concurrency 2
"""

from __future__ import annotations

import argparse
import asyncio
import csv
import json
import uuid

from dotenv import load_dotenv
from livekit import api

AGENT_NAME = "outbound-caller"

load_dotenv()


def read_leads(path: str) -> list[dict]:
    with open(path, newline="", encoding="utf-8") as f:
        return [row for row in csv.DictReader(f) if row.get("phone_number")]


async def dispatch_one(lkapi: api.LiveKitAPI, lead: dict) -> None:
    room_name = f"lead-call-{uuid.uuid4().hex[:8]}"
    metadata = json.dumps(
        {
            "phone_number": lead["phone_number"],
            "lead_name": lead.get("lead_name") or None,
            "transfer_to": lead.get("transfer_to") or None,
            "instructions": lead.get("instructions") or None,
        }
    )
    dispatch = await lkapi.agent_dispatch.create_dispatch(
        api.CreateAgentDispatchRequest(agent_name=AGENT_NAME, room=room_name, metadata=metadata)
    )
    print(f"Dispatchet {lead['phone_number']} -> rum '{room_name}' (dispatch id: {dispatch.id})")


async def run(path: str, delay: float, concurrency: int) -> None:
    leads = read_leads(path)
    if not leads:
        print(f"Ingen leads fundet i {path}")
        return

    lkapi = api.LiveKitAPI()
    semaphore = asyncio.Semaphore(concurrency)

    async def worker(lead: dict, index: int) -> None:
        async with semaphore:
            await asyncio.sleep(index * delay / max(concurrency, 1))
            try:
                await dispatch_one(lkapi, lead)
            except Exception as e:
                print(f"Fejl ved dispatch af {lead['phone_number']}: {e}")

    try:
        await asyncio.gather(*(worker(lead, i) for i, lead in enumerate(leads)))
    finally:
        await lkapi.aclose()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv_path", help="Sti til leadliste, fx leads.csv")
    parser.add_argument("--delay", type=float, default=5.0, help="Sekunder mellem opkald pr. samtidighedsslot")
    parser.add_argument("--concurrency", type=int, default=2, help="Antal samtidige udgående opkald")
    args = parser.parse_args()

    asyncio.run(run(args.csv_path, args.delay, args.concurrency))


if __name__ == "__main__":
    main()
