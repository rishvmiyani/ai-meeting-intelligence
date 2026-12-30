"""
Rishv AI / AI Meeting Intelligence — Post-Meeting Worker
Runs on http://127.0.0.1:8100
Priority order on /extract:
1. Cloud/API LLM (LLM_API_KEY + LLM_BASE_URL from .env — Groq/OpenAI/OpenRouter)
2. Local Ollama (http://127.0.0.1:11434)
3. Built-in offline context-scoped heuristic fallback
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import httpx
import json
import os
import re
from pathlib import Path


def load_root_env():
    env_path = Path(__file__).resolve().parent.parent / ".env"
    if not env_path.exists():
        return
    for line in env_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip())


load_root_env()

app = FastAPI(title="AI Meeting Intelligence Worker", version="0.3.0")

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
    audio_path: Optional[str] = None
    ollama_url: str = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434")
    ollama_model: str = os.getenv("OLLAMA_MODEL", "llama3.2")


def detect_people_from_transcript(transcript_text: str) -> List[EnrolledPerson]:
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
        indices = [i for i, s in enumerate(sentences) if person.name.lower() in s.lower()]
        scoped: List[str] = []
        for idx in indices:
            scoped.extend(sentences[idx : min(len(sentences), idx + 3)])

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
    return {
        "status": "ok",
        "service": "ai-meeting-intelligence-worker",
        "llm_api_configured": bool(os.getenv("LLM_API_KEY")),
        "pyannote_configured": bool(os.getenv("PYANNOTE_API_KEY")),
        "sarvam_configured": bool(os.getenv("SARVAM_API_KEY")),
    }


@app.post("/extract")
async def extract_intelligence(req: ExtractRequest):
    people_list = ", ".join(f"{p.name} ({p.role})" for p in req.enrolled_people) or "Participants"
    prompt = f"""You are an enterprise meeting intelligence engine.
Enrolled/Known Participants: {people_list}

Transcript:
{req.transcript_text[:16000]}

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

    llm_api_key = os.getenv("LLM_API_KEY", "").strip()
    llm_base_url = os.getenv("LLM_BASE_URL", "https://api.groq.com/openai/v1").rstrip("/")
    llm_model = os.getenv("LLM_MODEL", "llama-3.3-70b-versatile")

    if llm_api_key:
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                resp = await client.post(
                    f"{llm_base_url}/chat/completions",
                    headers={"Authorization": f"Bearer {llm_api_key}"},
                    json={
                        "model": llm_model,
                        "messages": [{"role": "user", "content": prompt}],
                        "response_format": {"type": "json_object"},
                        "temperature": 0.1,
                    },
                )
                resp.raise_for_status()
                content = resp.json()["choices"][0]["message"]["content"]
                data = json.loads(content)
                return {
                    "ok": True,
                    "mode": f"api:{llm_model}",
                    "personBreakdowns": data.get("personBreakdowns", []),
                    "tasks": data.get("tasks", []),
                }
        except Exception:
            pass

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
