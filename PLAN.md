# PLAN.md — Rishv AI Implementation Plan

## 1. Architecture Overview
Rishv AI will evolve Meetily's **local-first Tauri + Next.js + Rust/SQLite** desktop app into a **local-first + optional-cloud** Meeting Intelligence & Execution Platform:
- **Offline / Single-User Mode (Default)**: Everything works locally on SQLite + local audio storage + local Whisper/Ollama (or user-configured API keys). Cloud sync is **off** until explicitly enabled.
- **Team / SaaS Mode (Phase 7+)**: Optional sync to a centralized **Team Server** for multi-user organizations, RBAC, PostgreSQL Row-Level Security (RLS), shared tasks, and cross-meeting search (`pgvector`).
- **Core Domain Model**:
  - `meetings`, `meeting_participants`, `speakers`, `transcript_segments`
  - `discussions`, `questions`, `responses`, `problems`, `resolutions`, `decisions`
  - `tasks`, `task_dependencies`, `evidence_links` (every AI-extracted item links to `transcript_segment_id` + timestamps)
  - `approval_status` (`ai_draft` -> `human_approved` -> `system_verified`)

## 2. Build Phases
1. **Phase 1 — Git Baseline & Data Backup**: Tag current Meetily commit, back up `%APPDATA%\com.meetily.ai`.
2. **Phase 2 — Rishv Branding & Cleanup**: Rebrand UI/app metadata to **Rishv AI**, disable upstream PostHog telemetry and Meetily updater.
3. **Phase 3 — App Shell & Local Dashboard**: Implement 6-section navigation (`Dashboard`, `Meetings`, `Discussions`, `Tasks`, `People`, `Analytics`) backed by real SQLite data.
4. **Phase 4 — Meetings, Consent & Live Capture**: Pre-meeting setup (title, project, participants, language), consent logging, recording controls, live marks/questions/tasks during meetings.
5. **Phase 5 — Multilingual Transcript & Speaker Naming**: `SpeechProvider` abstraction (local Whisper + optional Sarvam for Hindi/Gujarati/code-switching), speaker diarization, speaker-to-person mapping, audio-to-sentence replay, EN/HI/GU accuracy benchmarking.
6. **Phase 6 — Structured Intelligence, Evidence & Review**: Multi-stage structured JSON extraction (Discussions, Q&A, Problems, Resolutions, Decisions, Tasks) with `evidence_links`, human-in-the-loop approval (`AI Draft` -> `Approved`), full report & export.
7. **Phase 7 — Team Server & Sync**: Auth, organizations, RBAC, PostgreSQL RLS, offline-first sync engine.
8. **Phase 8 — Role Dashboards & Cross-Meeting Search**: My Workspace, Manager, Organization, Projects, Admin dashboards, and permission-filtered `pgvector` cross-meeting search.

## 3. Team Server Options Comparison & Recommendation
| Option | Pros | Cons | Verdict |
| --- | --- | --- | --- |
| **A. Python FastAPI + PostgreSQL (`pgvector` + RLS)** | Matches your Python/SQL experience; native `pgvector` + PostgreSQL RLS; easy Celery/Redis background workers for Sarvam/pyannote/LLM; modular monolith | Requires managing auth (JWT/Auth.js) & migrations (Alembic) | **RECOMMENDED** |
| **B. Supabase (Postgres + Auth + Storage)** | Fast setup for Auth, RLS, Storage | Vendor lock-in for heavy Python AI/diarization workers; still need separate Python service for pyannote/audio | Good alternative for Phase 7 MVP, but FastAPI+Postgres is cleaner long-term |
| **C. Rust Axum + PostgreSQL** | Same language as Tauri core | Slower solo-founder iteration for AI/LLM/Python ecosystem (`pyannote`, `sarvam`) | Not recommended for solo founder |

**Recommendation**: **Option A — FastAPI + PostgreSQL (with `pgvector` and RLS) + MinIO/S3** as a modular monolith.

## 4. Conflicts, Risks & Mitigations
- **Local `llama-helper` on older CPUs (i7-2600)**: `llama-helper` crashes with `0xC000001D` on Sandy Bridge. Mitigation: Use Ollama or cloud LLM for local dev/testing on this machine, and provide clear error surfacing (already added to `sidecar.rs`).
- **Disk Space**: `cargo check --tests` hit `os error 112` (disk full). Mitigation: Clean unused build artifacts before heavy Rust builds.
- **Multilingual & Diarization Accuracy**: Gujarati/Hindi code-switching in noisy rooms is hard. Mitigation: `SpeechProvider` abstraction + benchmark on your real recordings in Phase 5 before locking a provider.
- **AI Hallucinations**: Mitigation: Strict `evidence_links` + `AI Draft` state requiring human approval.

## 5. What I Need From You
1. Reply **"approved"** to start Phase 1 (Git baseline tag & data backup).
2. For Phase 5 (accuracy testing): Sample English, Hindi, and Gujarati meeting recordings when we reach that phase.
3. For Phase 7 (Team Server): Confirmation on FastAPI + PostgreSQL.
