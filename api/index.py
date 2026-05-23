from __future__ import annotations
from fastapi import FastAPI, Request
from fastapi.responses import StreamingResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from api.models import PipelineRequest, Complaint
from api.core.orchestrator import run_pipeline
import json

app = FastAPI(title="VoxAlert Agent Orchestrator")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health():
    return {"status": "ok", "service": "vox-alert-orchestrator"}


@app.post("/api/pipeline")
async def pipeline(req: PipelineRequest):
    async def event_stream():
        async for event in run_pipeline(req.brand, req.complaints):
            yield f"data: {event.model_dump_json()}\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")


@app.post("/api/pipeline/sync")
async def pipeline_sync(req: PipelineRequest):
    events = []
    async for event in run_pipeline(req.brand, req.complaints):
        events.append(event.model_dump())
    return JSONResponse({"events": events})
