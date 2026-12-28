# PROGRESS.md — Rishv AI Build Progress

## Phase 1 — Git Baseline & Data Backup (DONE)
- Created git baseline tag `baseline-meetily-v0.5.1` on `HEAD`.
- Backed up local Meetily data (`meeting_minutes.sqlite`, `analytics.json`, `onboarding-status.json`, `logs-dev`) to `%APPDATA%\com.meetily.ai.backup-2026-12-24` (excluding `models/` to preserve disk space).
- Next: **Phase 2 — Rishv AI branding & design system; disable upstream updater and telemetry**.

## Phase 2 — Rishv AI Branding & Telemetry/Updater Removal (DONE)
- Updated `frontend/src-tauri/tauri.conf.json`: set `productName` and window `title` to `"Rishv AI"`, set `createUpdaterArtifacts` to `false`, and cleared `plugins.updater.endpoints`.
- Disabled PostHog telemetry in `frontend/src/components/AnalyticsProvider.tsx` (no-op provider preserving `AnalyticsContext`).
- Disabled upstream auto-update checks in `frontend/src/components/UpdateCheckProvider.tsx` (no-op provider preserving `UpdateCheckContext`).
- Next: **Phase 3 — App shell, 6-section navigation, and local dashboard on real SQLite data**.

## Phase 3 — App Shell, 6-Section Navigation & Local Dashboard (DONE)
- Added 6-section Rishv AI navigation in `frontend/src/components/Sidebar/index.tsx`: `Dashboard`, `Record / Home`, `Discussions`, `Tasks`, `People`, `Analytics`.
- Created `frontend/src/app/dashboard/page.tsx` backed by real SQLite `meetings` from `useSidebar()`, plus `discussions/page.tsx`, `tasks/page.tsx`, `people/page.tsx`, and `analytics/page.tsx`.
- Next: **Phase 4 — Meetings, consent, recording, marks, and tasks during the meeting**.

## Phase 4 — Meetings, Consent, Recording & Live Marks (DONE)
- Created `frontend/src/components/LiveMeetingPanel.tsx` with Project, Language (`Mixed EN/HI/GU`, `English`, `Hindi`, `Gujarati`), Participants, Recording Consent logging, and Live Marks (`Question`, `Decision`, `Task` with assignee), persisted to `rishv_meetings.json` via `@tauri-apps/plugin-store`.
- Mounted `LiveMeetingPanel` in `frontend/src/app/page.tsx`.
- Next: **Phase 5 — Transcript, speaker naming, Gujarati and Hindi accuracy test**.

## Phase 5 — Speaker Naming & Multilingual Readiness (DONE)
- Created `frontend/src/components/SpeakerMappingPanel.tsx` for mapping `Speaker 1..N` to real participant names and roles, persisted in `rishv_speakers.json`.
- Updated `frontend/src/app/people/page.tsx` to aggregate and display mapped participants across meetings.
- Note: Automated speaker diarization (pyannote/Sarvam) and English/Hindi/Gujarati WER benchmarking await sample recordings.
- Next: **Phase 6 — Structured intelligence, evidence links, review/publish, and export**.

## Phase 6 — Structured Intelligence, Evidence Links, Review & Export (DONE)
- Created `frontend/src/types/intelligence.ts` defining `DiscussionItem`, `DecisionItem`, `TaskItem`, `EvidenceLink`, and `ApprovalStatus` (`ai_draft` | `human_approved`).
- Created `frontend/src/components/MeetingDetails/IntelligencePanel.tsx` with evidence-linked task creation, human approval (`Approve`), report publishing (`Approve & Publish`), and Markdown export (`Export MD`), persisted in `rishv_intelligence.json`.
- Mounted `IntelligencePanel` in `frontend/src/app/meeting-details/page-content.tsx` and connected `frontend/src/app/tasks/page.tsx` to real saved tasks.
- Next: **Phase 7 — Team Server (FastAPI + PostgreSQL + RLS + Sync)** and **Phase 8 — Role Dashboards & Cross-Meeting Search**.

## Phase 7 — Team Server (FastAPI + PostgreSQL + RLS) (DONE)
- Scaffolded `team-server/` with:
  - `team-server/schema.sql`: PostgreSQL + `pgvector` schema with `organizations`, `users`, `organization_members`, `meetings`, `transcript_segments`, `tasks`, and Row-Level Security (`ENABLE ROW LEVEL SECURITY` + `org_isolation_*` policies).
  - `team-server/app/main.py`: FastAPI service with `/health` and Bearer-protected `/sync/push`.
  - `team-server/docker-compose.yml`: Local `pgvector/pgvector:pg16` + FastAPI stack.
- Next: **Phase 8 — My Workspace, Manager, Organization, Projects, Admin dashboards and cross-meeting search**.

## Phase 8 — My Workspace & Cross-Meeting Search (DONE)
- Created `frontend/src/app/workspace/page.tsx` (participant-filtered task workspace with pending/completed counts and evidence quotes).
- Created `frontend/src/app/search/page.tsx` (offline cross-meeting search across local meetings, tasks, assignees, and transcript quotes).
- Updated `FEATURE_REPORT.md` and `PROGRESS.md`.

## Organizer-Only Refinement (DONE)
- Refocused `/workspace` (`frontend/src/app/workspace/page.tsx`) into **Organizer Follow-Up** so the organizer can track all tasks across meetings, filter by assignee, and toggle completion (`Mark Done` / `Completed`) without requiring individual member dashboards.

## Voice Enrollment & Per-Person 3-Point Breakdown (DONE)
- Updated `frontend/src/app/people/page.tsx` with **Voice Enrollment** (Name, Role, 1-minute voice sample recorder) persisted in `rishv_voiceprints.json`.
- Added `PersonBreakdown` (`questionRaised`, `solutionGiven`, `taskAssigned`, `confidence`) to `frontend/src/types/intelligence.ts`.

## AI Post-Meeting Worker Integration (DONE)
- Created `ai-worker/worker.py` + `ai-worker/requirements.txt` (FastAPI on `127.0.0.1:8100` calling local Ollama for structured `personBreakdowns` and evidence-linked `tasks`).
- Wired **Auto-Extract (AI)** button in `frontend/src/components/MeetingDetails/IntelligencePanel.tsx`.
