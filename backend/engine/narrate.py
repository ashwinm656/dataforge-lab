"""LLM narrative helper (Emergent Universal Key) with deterministic fallback.

Used for diagnosis narratives on demand: explainable investigations and DataOps
agent run summaries. Every caller supplies a deterministic fallback so the
platform stays fully functional without the key or during provider hiccups.
Model calls never run inside background loops — they are user-triggered only.
"""

from __future__ import annotations

import logging
import os
import uuid
from typing import AsyncIterator

from emergentintegrations.llm.chat import LlmChat, TextDelta, StreamDone, UserMessage

logger = logging.getLogger(__name__)

MODEL_PROVIDER, MODEL_NAME = "anthropic", "claude-sonnet-5-5"


def _key() -> str | None:
    return os.environ.get("EMERGENT_LLM_KEY") or None


async def stream_narrative(system: str, prompt: str, fallback: str, max_tokens: int = 900) -> AsyncIterator[str]:
    """Yield narrative tokens; on any failure yield the deterministic fallback once."""
    key = _key()
    if not key:
        yield fallback
        return
    try:
        chat = LlmChat(
            api_key=key,
            session_id=f"dataforge-{uuid.uuid4()}",
            system_message=system,
        ).with_model(MODEL_PROVIDER, MODEL_NAME).with_params(max_tokens=max(max_tokens, 4000))  # reasoning model: needs headroom beyond the visible text; default temperature only
        got_any = False
        async for ev in chat.stream_message(UserMessage(text=prompt)):
            if isinstance(ev, TextDelta):
                got_any = True
                yield ev.content
            elif isinstance(ev, StreamDone):
                break
        if not got_any:
            yield fallback
    except Exception as exc:
        logger.warning("LLM narrative failed, using deterministic fallback: %s", str(exc)[:200])
        yield fallback


async def narrative(system: str, prompt: str, fallback: str, max_tokens: int = 700) -> str:
    """One-shot narrative for persisted summaries (agent runs)."""
    parts: list[str] = []
    async for chunk in stream_narrative(system, prompt, fallback, max_tokens):
        parts.append(chunk)
    return "".join(parts)
