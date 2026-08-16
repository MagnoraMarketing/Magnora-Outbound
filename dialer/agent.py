from __future__ import annotations

import asyncio
import json
import logging
import os
from typing import Any

from dotenv import load_dotenv
from livekit import rtc, api
from livekit.agents import (
    Agent,
    AgentSession,
    JobContext,
    RoomInputOptions,
    RunContext,
    WorkerOptions,
    cli,
    function_tool,
    get_job_context,
)
from livekit.plugins import cartesia, deepgram, noise_cancellation, openai, silero

load_dotenv()
logger = logging.getLogger("outbound-dialer")
logger.setLevel(logging.INFO)

OUTBOUND_TRUNK_ID = os.getenv("SIP_OUTBOUND_TRUNK_ID")

# Standardscript agenten bruger, hvis dispatch-metadata ikke angiver sine egne
# "instructions". Tilpas frit til jeres salgs-/leadscript, eller send et
# custom script pr. opkald via metadata (se call_lead.py / call_leads_batch.py).
DEFAULT_INSTRUCTIONS = """
Du er en udgående salgsassistent for Magnora, der ringer til {lead_name}.
Din stemme er samtalens eneste interface, så vær naturlig, kortfattet og
professionel. Forklar kort hvorfor du ringer, og find ud af om {lead_name}
er interesseret i en opfølgende samtale.

Hvis personen ønsker at blive stillet om til et menneske, bekræft det først,
og brug derefter transfer_call-værktøjet.
Hvis personen beder om ikke at blive ringet op igen, respekter det og afslut
opkaldet med end_call.
Hvis du rammer en telefonsvarer, brug detected_answering_machine.
"""


class LeadCaller(Agent):
    """Tilpasselig outbound-agent. Ret DEFAULT_INSTRUCTIONS ovenfor, eller send
    dit eget script pr. lead via dispatch-metadata's "instructions"-felt."""

    def __init__(self, *, dial_info: dict[str, Any]):
        instructions = dial_info.get("instructions") or DEFAULT_INSTRUCTIONS.format(
            lead_name=dial_info.get("lead_name", "kunden")
        )
        super().__init__(instructions=instructions)
        self.dial_info = dial_info
        self.participant: rtc.RemoteParticipant | None = None

    def set_participant(self, participant: rtc.RemoteParticipant):
        self.participant = participant

    async def hangup(self):
        job_ctx = get_job_context()
        await job_ctx.api.room.delete_room(api.DeleteRoomRequest(room=job_ctx.room.name))

    @function_tool()
    async def transfer_call(self, ctx: RunContext):
        """Stil opkaldet om til et menneske, efter det er bekræftet med brugeren."""
        transfer_to = self.dial_info.get("transfer_to")
        if not transfer_to:
            return "der er ikke sat et omstillingsnummer op for dette opkald"

        await ctx.session.generate_reply(
            instructions="fortæl brugeren at du stiller om nu"
        )
        job_ctx = get_job_context()
        try:
            await job_ctx.api.sip.transfer_sip_participant(
                api.TransferSIPParticipantRequest(
                    room_name=job_ctx.room.name,
                    participant_identity=self.participant.identity,
                    transfer_to=f"tel:{transfer_to}",
                )
            )
        except Exception as e:
            logger.error(f"fejl ved omstilling: {e}")
            await ctx.session.generate_reply(
                instructions="fortæl at der desværre opstod en fejl ved omstillingen"
            )
            await self.hangup()

    @function_tool()
    async def end_call(self, ctx: RunContext):
        """Afslut opkaldet, når brugeren ønsker det."""
        current_speech = ctx.session.current_speech
        if current_speech:
            await current_speech.wait_for_playout()
        await self.hangup()

    @function_tool()
    async def detected_answering_machine(self, ctx: RunContext):
        """Kaldes når opkaldet rammer en telefonsvarer."""
        logger.info(f"telefonsvarer detekteret for {self.dial_info.get('phone_number')}")
        await self.hangup()


async def entrypoint(ctx: JobContext):
    await ctx.connect()

    # Dispatch-metadata sættes af call_lead.py / call_leads_batch.py, eller via
    # `lk dispatch create --agent-name outbound-caller --metadata '{"phone_number": "+45..."}'`
    dial_info = json.loads(ctx.job.metadata or "{}")
    phone_number = dial_info.get("phone_number")
    if not phone_number:
        logger.error("job metadata mangler 'phone_number' - kan ikke ringe ud")
        ctx.shutdown()
        return

    if not OUTBOUND_TRUNK_ID:
        logger.error("SIP_OUTBOUND_TRUNK_ID er ikke sat (se .env / scripts/setup-sip-trunk.sh)")
        ctx.shutdown()
        return

    agent = LeadCaller(dial_info=dial_info)

    session = AgentSession(
        vad=silero.VAD.load(),
        stt=deepgram.STT(language="da"),
        llm=openai.LLM(model="gpt-4o"),
        tts=cartesia.TTS(),
    )

    # Start sessionen, før vi ringer op, så agenten ikke misser det brugeren
    # siger lige efter opkaldet bliver besvaret.
    session_started = asyncio.create_task(
        session.start(
            agent=agent,
            room=ctx.room,
            room_input_options=RoomInputOptions(
                noise_cancellation=noise_cancellation.BVCTelephony(),
            ),
        )
    )

    try:
        await ctx.api.sip.create_sip_participant(
            api.CreateSIPParticipantRequest(
                room_name=ctx.room.name,
                sip_trunk_id=OUTBOUND_TRUNK_ID,
                sip_call_to=phone_number,
                participant_identity=phone_number,
                wait_until_answered=True,
            )
        )
        await session_started
        participant = await ctx.wait_for_participant(identity=phone_number)
        agent.set_participant(participant)
        logger.info(f"lead svarede: {participant.identity}")

    except api.TwirpError as e:
        logger.error(
            f"kunne ikke oprette SIP-opkald: {e.message}, "
            f"sip status: {e.metadata.get('sip_status_code')} {e.metadata.get('sip_status')}"
        )
        ctx.shutdown()


if __name__ == "__main__":
    # agent_name gør dispatch eksplicit: agenten ringer KUN op når den bliver
    # dispatchet med navnet "outbound-caller" - den joiner ikke automatisk
    # ethvert rum.
    cli.run_app(WorkerOptions(entrypoint_fnc=entrypoint, agent_name="outbound-caller"))
