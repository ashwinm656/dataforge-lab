"""Kafka-style event stream on a capped Mongo collection.

Producers (the Synthetic Data Factory) append immutable events; the stream
consumer (a background runtime loop) drains them in natural `_id` order into
the Bronze layer, tracking offsets and consumer lag in `stream_status`.
Topics: customers | suppliers | products | orders | shipments | payments | incidents.
"""

from __future__ import annotations

import asyncio
import logging
from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from pymongo.errors import BulkWriteError

from lib.db import db

logger = logging.getLogger(__name__)

CAP_BYTES = 512 * 1024 * 1024  # 512 MB ring buffer
BATCH = 2000


async def ensure_capped() -> None:
    """Create the capped event_stream collection once (idempotent)."""
    names = await db.list_collection_names()
    if "event_stream" not in names:
        try:
            await db.create_collection("event_stream", capped=True, size=CAP_BYTES)
            logger.info("created capped collection event_stream (%d bytes)", CAP_BYTES)
        except Exception as exc:  # created concurrently by the other worker
            if "NamespaceExists" not in str(exc):
                raise


async def _status_doc() -> dict:
    doc = await db.stream_status.find_one({"_id": "stream"}) or {}
    doc.setdefault("events_total", 0)
    doc.setdefault("events_consumed", 0)
    doc.setdefault("last_consumed_id", None)
    doc.setdefault("updated_at", None)
    return doc


async def publish_events(events: list[dict]) -> int:
    """Producer path: append events to the stream. Returns number appended."""
    if not events:
        return 0
    now = datetime.now(timezone.utc)
    docs = []
    for ev in events:
        docs.append({
            "event_id": ev["id"],
            "topic": ev["topic"],
            "type": ev["type"],
            "entity_id": ev.get("entity_id", ""),
            "payload": ev["payload"],
            "occurred_at": ev.get("occurred_at", now),
            "seed": ev.get("seed", ""),
            "produced_at": now,
        })
    for i in range(0, len(docs), BATCH):
        chunk = docs[i:i + BATCH]
        try:
            await db.event_stream.insert_many(chunk, ordered=False)
        except BulkWriteError as exc:  # capped eviction race — keep what landed
            logger.warning("stream insert partial: %s details=%s", exc, len(exc.details.get("writeErrors", [])))
    await db.stream_status.update_one(
        {"_id": "stream"},
        {"$inc": {"events_total": len(docs)}, "$set": {"updated_at": now}},
        upsert=True,
    )
    return len(docs)


async def drain(limit: int = BATCH) -> int:
    """Consumer path: move unconsumed events into Bronze. Returns count drained."""
    status = await _status_doc()
    last_raw = status.get("last_consumed_id")
    query: dict[str, Any] = {"_id": {"$gt": ObjectId(last_raw)}} if last_raw else {}
    cursor = db.event_stream.find(query).sort("_id", 1).limit(limit)
    events = await cursor.to_list(limit)
    if not events:
        await db.stream_status.update_one(
            {"_id": "stream"}, {"$set": {"consumer_lag": 0, "checked_at": datetime.now(timezone.utc)}})
        return 0

    now = datetime.now(timezone.utc)
    bronze_docs = [{
        "event_id": ev["event_id"],
        "topic": ev["topic"],
        "type": ev["type"],
        "entity_id": ev.get("entity_id", ""),
        "payload": ev["payload"],
        "occurred_at": ev.get("occurred_at"),
        "seed": ev.get("seed", ""),
        "via_stream": True,
        "ingested_at": now,
    } for ev in events]
    try:
        await db.bronze_events.insert_many(bronze_docs, ordered=False)
    except BulkWriteError as exc:
        dupes = [e for e in exc.details.get("writeErrors", []) if e.get("code") == 11000]
        if len(dupes) < len(bronze_docs):
            logger.warning("bronze landing partial: %s/%s dupes", len(dupes), len(bronze_docs))
        elif len(dupes) == len(bronze_docs):
            pass  # pure replay — already landed, just advance the offset
        else:
            raise
    max_oid = max(ev["_id"] for ev in events)
    consumed = status["events_consumed"] + len(events)
    await db.stream_status.update_one(
        {"_id": "stream"},
        {"$set": {
            "last_consumed_id": str(max_oid),
            "events_consumed": consumed,
            "consumer_lag": max(0, status["events_total"] - consumed),
            "last_consumed_at": now,
        }},
        upsert=True,
    )
    return len(events)


async def stream_overview() -> dict:
    status = await _status_doc()
    total_docs = await db.event_stream.estimated_document_count()
    topics = await db.event_stream.aggregate([
        {"$group": {"_id": "$topic", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
    ]).to_list(20)
    recent = await db.event_stream.find({}, {"payload": 0}).sort("_id", -1).limit(12).to_list(12)
    status["stream_retained"] = total_docs
    status["topics"] = topics
    status["recent"] = [{**ev, "_id": str(ev["_id"])} for ev in recent]
    status.pop("_id", None)
    return status


async def consume_forever(pipeline_tick: asyncio.Event | None = None) -> None:
    """Background consumer loop: drains the stream, nudging the pipeline after each drain."""
    from engine import medallion
    idle_cycles = 0
    while True:
        try:
            moved = await drain()
            if moved:
                idle_cycles = 0
                if moved >= 500 or idle_cycles == 0:
                    pass  # pipeline cadence is owned by the runtime loop
            else:
                idle_cycles += 1
        except asyncio.CancelledError:
            raise
        except Exception:
            logger.exception("stream consumer cycle failed")
        await asyncio.sleep(1.0)
