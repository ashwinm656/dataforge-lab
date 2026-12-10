# DATAFORGE — Enterprise Data Simulation & Intelligence System (living spec)

## What it is
A platform that generates its own interconnected synthetic enterprise data, streams it through a Kafka-style
event stream into Bronze/Silver/Gold medallion pipelines, and analyses it (digital twin, what-if simulation,
explainable AI investigations, knowledge graph, ML lab, approval-gated DataOps agents, governance & fault injection).

## Architecture (all in-pod, no Kafka/Spark clusters — user choice)
- `backend/engine/generator.py` — deterministic generator (sha256(seed) → numpy RNG; uuid5 ids ⇒ same seed+config = same ids/values). 6 scenarios: baseline, demand_surge, supply_disruption, economic_downturn, high_growth, quality_degradation (6% defects). Cancellation risk depends on channel/segment/basket/region/discount.
- `engine/stream.py` — capped `event_stream` (512MB ring) + consumer (offsets/lag in `stream_status`) → `bronze_events`.
- `engine/medallion.py` — pandas silver cleaning/validation/dedupe/quarantine + quality checks; gold daily metrics, customer_360, supplier scorecard; watermarks in `pipeline_state`; serialized by a lock; empty incremental runs = `noop`.
- `engine/factory.py` — runs (on_demand/historical/scheduled/continuous), atomic claim, >300k events → bulk direct-to-bronze path, auto pipeline after run.
- `engine/twin.py`, `simulator.py`, `detect.py` (XAI), `knowledge.py`, `ml.py`, `ops.py` (agents), `narrate.py` (Claude via Emergent LLM key, deterministic fallback), `runtime.py` (5 background loops: consumer 1s, factory/continuous 10s + pipeline 60s + schedule, twin 15s, agents 30s, sweeper 60s).
- "Today" is server-anchored (`lib/dates.today_iso`): forecasting, simulator, anomaly scan and twin 7d KPIs use COMPLETED days only.
- Mongo client is `tz_aware=True`.

## API (all under /api; every data router requires a Clerk session — `/api/` + `/api/clerk/config` public)
factory: GET/PUT /factory/config, GET /factory/scenarios, GET/POST /factory/runs, POST /factory/runs/{id}/cancel, POST /factory/continuous, GET /factory/stats
pipelines: GET /pipelines/overview|runs|datasets|stream|quarantine, POST /pipelines/run {mode}
twin: GET /twin/live, POST /twin/tick, GET /twin/events
analytics: GET /analytics/exec|supply-chain|customers|products
simulator: POST /simulator/run {params, horizon_days}, GET /simulator/list
xai: GET /xai/anomalies, POST /xai/scan, POST /xai/investigate {anomaly_id}, GET /xai/investigations[/{id}], POST /xai/investigations/{id}/narrate (SSE)
graph: GET /graph/overview, /graph/neighborhood/{id}, /graph/impact/{id}, POST /graph/rebuild
ml: GET /ml/models, POST /ml/train {task}, POST /ml/drift {model_id}, GET /ml/drift
dataops: GET /dataops/agents, POST /dataops/agents/{id}/run {use_llm}, GET /dataops/actions, POST /dataops/actions/{id}/decide {approved, note}, GET /dataops/runs, GET /dataops/audit
governance: POST/GET /ops/faults (dirty_batch | event_flood), GET /governance/incidents|audit|catalog

## Seed facts (python seed.py, default config seed "42", baseline)
2,500 customers · 45 suppliers · 320 products · 50,000 orders (~91k items, ~43.5k shipments, ~45k payments) · ~17 incidents → ~141,790 events, 546 gold days, quality 1.0.
5 ML models (forecast MAPE ≈8%, classifier AUC ≈0.64). Agents: pipeline_monitor, data_quality, incident_investigator, recovery.
High-impact actions (quarantine_dataset, resolve_incident, recovery_playbook, retrain_model) → pending_approval.

## Frontend routes (Clerk-gated except /sign-in, /sign-up)
/ (Overview + Digital Twin), /factory, /pipelines, /kpis, /simulator, /xai, /knowledge-graph, /ml-lab, /dataops, /governance

## Auth
Emergent-managed Clerk, email + password. No roles. Credentials: memory/test_credentials.md.

## Known limitations / deviations
- Kafka/Spark are implemented as in-pod equivalents (capped-collection stream + pandas medallion) per user choice; no cloud deployment manifests yet.
- Simulator falls back to documented elasticity/delay assumptions when history shows no significant relation (flagged in model card).

## Executive report (PDF)
- Overview page → "Executive report" button (`executive-report-btn`) → `GET /api/reports/executive.pdf` (auth required; 401 otherwise), downloaded via `apiDownload()` in `frontend/src/lib/api.ts`.
- Built server-side in `backend/engine/report.py` (reportlab) from persisted data only: 7-day KPIs vs prior 7 days (same definition as the twin), 30-day Gold daily revenue chart, latest twin tick + 8 recent twin events, inventory-at-risk and supplier-risk tables, pipeline layer row counts, 24h run stats (no-op watermark checks excluded from run counts), latest run quality gates, and recent runs.
- Executive summary: LLM-written (Emergent key) using only the report's figures, with a deterministic fallback; the PDF labels which one was used.
- LLM note (`engine/narrate.py`): the model rejects a custom temperature and spends tokens on reasoning, so every narrative call gets max_tokens ≥ 4000 and the default temperature.
