"""
Rishv AI — Local Post-Meeting Intelligence Worker
Runs on http://127.0.0.1:8100
1. Tries local Ollama (http://127.0.0.1:11434) for structured JSON extraction.
2. Falls back to context-scoped heuristic extraction when Ollama is not running.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
import httpx
import json
import os
import re

app = FastAPI(title="Rishv AI Post-Meeting Worker", version="0.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class EnrolledPerson(BaseModel):
    name: str
    role: str = "Team Member"


class ExtractRequest(BaseModel):
    meeting_id: str
    transcript_text: str
    enrolled_people: List[EnrolledPerson] = []
    ollama_url: str = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434")
    ollama_model: str = os.getenv("OLLAMA_MODEL", "llama3.2")


def detect_people_from_transcript(transcript_text: str) -> List[EnrolledPerson]:
    # Skip roll-call / apologies lines when detecting active participants
    active_lines = [
        ln for ln in transcript_text.splitlines()
        if not re.search(r"\b(apologies|any others|family crisis)\b", ln, re.I)
    ]
    active_text = "\n".join(active_lines)
    matches = re.findall(
        r"\b(?:Councillor|Mr|Mrs|Ms|Miss|Dr)\.?\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?",
        active_text,
    )
    seen = set()
    detected: List[EnrolledPerson] = []
    for m in matches:
        clean = m.strip()
        if clean.lower() not in seen:
            seen.add(clean.lower())
            detected.append(EnrolledPerson(name=clean, role="Participant"))
        if len(detected) >= 6:
            break
    if not detected:
        detected = [EnrolledPerson(name="Organizer", role="Host")]
    return detected


def heuristic_extract(transcript_text: str, enrolled_people: List[EnrolledPerson]):
    lines = [ln.strip() for ln in transcript_text.splitlines() if ln.strip()]
    sentences = []
    for ln in lines:
        parts = re.split(r"(?<=[.?!])\s+", ln)
        for p in parts:
            p = p.strip()
            if len(p) >= 25:
                sentences.append(p)

    q_pat = re.compile(r"(\?|\bcan we\b|\bhave we got\b|\bcould we\b|\bdoes that\b|\bis there any\b)", re.I)
    sol_pat = re.compile(r"\b(agreed|accepted|propose|recommendation|condition|will be cleared|no objection|approval|management plan)\b", re.I)
    task_pat = re.compile(r"\b(need to|should|will be|required to|submitted to|approved|propose another condition|please)\b", re.I)
    boilerplate_pat = re.compile(r"\b(closed circuit television|fire alarm|different levels of flooring|apologies for absence)\b", re.I)

    people = enrolled_people if enrolled_people else detect_people_from_transcript(transcript_text)
    breakdowns = []
    for person in people:
        # Only use sentences within +/- 2 sentences of where this person appears (no cross-person recycling)
        indices = [i for i, s in enumerate(sentences) if person.name.lower() in s.lower()]
        scoped: List[str] = []
        for idx in indices:
            start = max(0, idx)
            end = min(len(sentences), idx + 3)
            scoped.extend(sentences[start:end])

        p_q = [s for s in scoped if q_pat.search(s) and not boilerplate_pat.search(s)]
        p_sol = [s for s in scoped if sol_pat.search(s) and not boilerplate_pat.search(s)]
        p_task = [s for s in scoped if task_pat.search(s) and not boilerplate_pat.search(s)]

        breakdowns.append(
            {
                "personName": person.name,
                "role": person.role,
                "questionRaised": p_q[0] if p_q else "None",
                "solutionGiven": p_sol[0] if p_sol else "None",
                "taskAssigned": p_task[0] if p_task else "None",
            }
        )

    tasks_raw = [s for s in sentences if task_pat.search(s) and not boilerplate_pat.search(s)]
    tasks = []
    seen_quotes = set()
    for s in tasks_raw:
        if s in seen_quotes:
            continue
        seen_quotes.add(s)
        tasks.append(
            {
                "title": s[:90] + ("..." if len(s) > 90 else ""),
                "assignee": people[0].name if people else "Organizer",
                "transcriptQuote": s,
                "timestamp": "00:00",
            }
        )
        if len(tasks) >= 5:
            break

    return {"ok": True, "mode": "offline-heuristic", "personBreakdowns": breakdowns, "tasks": tasks}


@app.get("/health")
def health():
    return {"status": "ok", "service": "rishv-ai-worker"}


@app.post("/extract")
async def extract_intelligence(req: ExtractRequest):
    people_list = ", ".join(f"{p.name} ({p.role})" for p in req.enrolled_people) or "Participants"
    prompt = f"""You are Rishv AI, an enterprise meeting intelligence engine.
Participants: {people_list}

Transcript:
{req.transcript_text[:12000]}

Return ONLY valid JSON with this exact structure:
{{
  "personBreakdowns": [
    {{
      "personName": "Name",
      "role": "Role",
      "questionRaised": "Question or issue they raised (or 'None')",
      "solutionGiven": "Solution or input they gave (or 'None')",
      "taskAssigned": "Task assigned to them (or 'None')"
    }}
  ],
  "tasks": [
    {{
      "title": "Actionable task title",
      "assignee": "Person Name",
      "transcriptQuote": "Exact short quote from transcript",
      "timestamp": "00:00"
    }}
  ]
}}"""

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.post(
                f"{req.ollama_url}/api/chat",
                json={
                    "model": req.ollama_model,
                    "messages": [{"role": "user", "content": prompt}],
                    "format": "json",
                    "stream": False,
                },
            )
            resp.raise_for_status()
            content = resp.json().get("message", {}).get("content", "{}")
            data = json.loads(content)
            return {
                "ok": True,
                "mode": "ollama",
                "personBreakdowns": data.get("personBreakdowns", []),
                "tasks": data.get("tasks", []),
            }
    except Exception:
        return heuristic_extract(req.transcript_text, req.enrolled_people)
