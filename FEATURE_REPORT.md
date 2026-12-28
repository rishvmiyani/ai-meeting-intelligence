# FEATURE_REPORT.md — Rishv AI Gap Analysis

Status legend:
- **EXISTS**: Implemented and working in Meetily today.
- **PARTLY**: Foundation exists, needs extension/adaptation.
- **MISSING**: Not implemented yet.

| ID | Feature | Page / Area | Status | Needs Server | Dependencies | Phase | Test |
| --- | --- | --- | --- | --- | --- | --- | --- |
| F-01 | Git baseline tag & local data backup | Repo / Ops | EXISTS | No | Git, local app data dir | 1 | Verified `baseline-meetily-v0.5.1` tag & backup dir |
| F-02 | Rishv AI branding & design system | Global UI | EXISTS | No | Tailwind, shadcn/ui | 2 | Verified `Rishv AI` in `tauri.conf.json` |
| F-03 | Disable upstream updater & telemetry | Global / Rust | EXISTS | No | `analytics/`, `tauri.conf.json` | 2 | Verified no PostHog/updater calls |
| F-04 | App shell & 6-section navigation (Dashboard, Meetings, Discussions, Tasks, People, Analytics) | Global Layout | EXISTS | No | Next.js App Router, Sidebar | 3 | Navigate all 6 sections |
| F-05 | Local-first Dashboard on real SQLite data | Dashboard (`/`) | EXISTS | No | SQLite `database/` | 3 | Restart app, verify real counts |
| F-06 | Meeting creation, title, project, language pref, participant registration | Meetings / Pre-meeting | EXISTS | No | SQLite / Tauri Store | 4 | Create meeting, restart, verify |
| F-07 | Recording consent workflow & visible recording indicator | Live Meeting | EXISTS | No | Consent checkbox, Tauri Store | 4 | Start recording, verify consent log |
| F-08 | One-touch record, pause/resume, stop, audio upload | Live Meeting | PARTLY | No | `audio/`, `recording_commands.rs` | 4 | Record & upload audio file |
| F-09 | Live marks, questions, tasks, decisions during meeting | Live Meeting | EXISTS | No | LiveMeetingPanel, Tauri Store | 4 | Add mark/task during recording |
| F-10 | Multilingual ASR (English, Hindi, Gujarati, code-switching) | Transcription | PARTLY | Optional (Sarvam) | Whisper / Sarvam `SpeechProvider` | 5 | WER test on EN/HI/GU recordings |
| F-11 | Speaker diarization & speaker-to-person naming | Transcript Viewer | PARTLY | Optional | SpeakerMappingPanel, Tauri Store | 5 | Map Speaker 1 -> Rahul, persist |
| F-12 | Transcript search, edit, audio-sentence replay | Transcript Viewer | PARTLY | No | `meeting-details`, audio seek | 5 | Click sentence, verify audio plays |
| F-13 | Structured AI extraction (Discussions, Q&A, Problems, Root Causes, Resolutions, Decisions, Tasks) | Meeting Details | PARTLY | Optional (LLM) | `intelligence.ts`, `IntelligencePanel.tsx` | 6 | Extract/add structured items |
| F-14 | Evidence-linked records (transcript segment + timestamp) | Meeting Details | EXISTS | No | `EvidenceLink`, `rishv_intelligence.json` | 6 | Add task with quote -> verify persisted |
| F-15 | Human-in-the-loop review & publish (AI Draft -> Approved) | Meeting Details | EXISTS | No | `IntelligencePanel.tsx` | 6 | Approve draft, publish report |
| F-16 | Full meeting report & export | Meeting Details | EXISTS | No | Markdown export in `IntelligencePanel` | 6 | Export MD report |
| F-17 | Team Server: Auth, Organizations, RBAC, PostgreSQL RLS, Sync | Server / Sync | PARTLY | Yes | `team-server/` (FastAPI, Postgres RLS) | 7 | `docker compose up` & `/health` |
| F-18 | My Workspace (assigned/created/pending/overdue tasks) | My Workspace | EXISTS | Optional (Sync) | `workspace/page.tsx`, `rishv_intelligence.json` | 8 | Filter tasks by participant |
| F-19 | Manager, Organization, Projects & Admin Dashboards | Dashboards | MISSING | Yes (Team) | Aggregated queries, RBAC | 8 | Verify org/project metrics |
| F-20 | Cross-meeting search & organizational memory (RAG) | Explorer | PARTLY | Optional (pgvector) | `search/page.tsx` (local), `pgvector` (server) | 8 | Query meetings & tasks locally |
| F-21 | Central Room Agent & multi-device sync | Devices / Capture | MISSING | Yes | Room Agent, device registry | Post-MVP | Register room device & record |
