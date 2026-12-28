from fastapi import FastAPI, Depends, HTTPException, Header
from pydantic import BaseModel
from typing import List, Optional
import os

app = FastAPI(title="Rishv AI Team Server", version="0.1.0")


class SyncTaskPayload(BaseModel):
    id: str
    meeting_id: str
    title: str
    assignee_name: str
    status: str = "pending"
    approval_status: str = "ai_draft"
    evidence_quote: str
    evidence_timestamp: str


class SyncPushRequest(BaseModel):
    organization_id: str
    tasks: List[SyncTaskPayload] = []


def require_bearer_token(authorization: Optional[str] = Header(default=None)) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Bearer token")
    return authorization.split(" ", 1)[1]


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "rishv-ai-team-server",
        "database_configured": bool(os.getenv("DATABASE_URL")),
    }


@app.post("/sync/push")
def sync_push(payload: SyncPushRequest, _token: str = Depends(require_bearer_token)):
    # In production, sets `SET LOCAL app.current_org_id = payload.organization_id`
    # inside a PostgreSQL transaction so RLS enforces tenant isolation.
    return {
        "synced_tasks": len(payload.tasks),
        "organization_id": payload.organization_id,
    }
