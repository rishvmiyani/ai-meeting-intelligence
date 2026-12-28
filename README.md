<div align="center" style="border-bottom: none">
    <h1>AI Meeting Intelligence</h1>
    <h3>Offline-First Physical Meeting Intelligence • Per-Person 3-Point Breakdown • Organizer Follow-Up</h3>
    <p>
        <strong>100% Local-First • English, Hindi &amp; Gujarati • Evidence-Linked Tasks • MIT Open Source</strong>
    </p>
</div>

---

<details>
<summary>Table of Contents</summary>

- [Introduction](#introduction)
- [Why AI Meeting Intelligence?](#why-ai-meeting-intelligence)
- [Key Features](#key-features)
- [Screenshots](#screenshots)
- [System Architecture](#system-architecture)
- [Quickstart](#quickstart)
- [License &amp; Acknowledgments](#license--acknowledgments)

</details>

## Introduction

**AI Meeting Intelligence** is a privacy-first, offline-first desktop platform built for **physical meetings**. It records or imports meeting audio, transcribes locally using **Parakeet** or **Whisper**, maps speakers to enrolled team members, extracts **Per-Person 3-Point Breakdowns** (*Question Raised · Solution Given · Task Assigned*) and **Evidence-Linked Tasks**, and gives the **Organizer** a unified **Follow-Up Dashboard**—with zero cloud dependency.

## Why AI Meeting Intelligence?

- **Privacy First**: Audio, transcripts, voiceprints, and tasks stay on your machine in local SQLite & Tauri stores.
- **Physical Meeting Focus**: Built for multi-person room discussions in **English, Hindi, and Gujarati** (including code-switching).
- **Accountable Execution**: Every extracted task links back to the exact transcript quote and timestamp (`AI Draft` → `Human Approved`).
- **Organizer-Centric**: One unified workspace for the organizer to review, publish, export (`Export MD`), and track follow-ups.

## Key Features

- **Organizer Dashboard**: Live counts of local meetings, discussions, tracked tasks, and enrolled participants.
- **Pre-Meeting Setup & Consent**: Project, language preference, participant list, recording consent logging, and live marks.
- **Local Transcription**: On-device transcription via **Parakeet (Lightning / Compact)** and **Whisper** with Silero VAD.
- **People & Voice Enrollment**: Enroll team members once with their name, role, and voice sample.
- **Per-Person 3-Point Breakdown**: Interactive participant pills showing each person's **Question**, **Solution**, and **Task**.
- **Organizer Follow-Up & Cross-Meeting Search**: Filter tasks by assignee, mark items done, and search across all local meetings and transcript quotes.
- **Optional Team Server (`team-server/`)**: FastAPI + PostgreSQL 16 (`pgvector` + Row-Level Security) ready when you enable multi-user sync.

## Screenshots

| Organizer Dashboard | Tasks &amp; Action Items |
| :---: | :---: |
| ![Organizer Dashboard](docs/current-version/28.12.2026_11.13.02_REC.png) | ![Tasks & Action Items](docs/current-version/28.12.2026_11.12.29_REC.png) |

| Meeting Details &amp; Per-Person Breakdown | Structured Intelligence &amp; Evidence |
| :---: | :---: |
| ![Meeting Details](docs/current-version/28.12.2026_11.14.16_REC.png) | ![Structured Intelligence](docs/current-version/28.12.2026_11.14.54_REC.png) |

| People &amp; Voice Enrollment | Organizer Follow-Up |
| :---: | :---: |
| ![People & Voice Enrollment](docs/current-version/28.12.2026_11.13.31_REC.png) | ![Organizer Follow-Up](docs/current-version/28.12.2026_11.13.50_REC.png) |

| General Settings | Audio &amp; Recording Settings | Transcription Models |
| :---: | :---: | :---: |
| ![General Settings](docs/current-version/28.12.2026_11.15.36_REC.png) | ![Audio Settings](docs/current-version/28.12.2026_11.15.55_REC.png) | ![Transcription Models](docs/current-version/28.12.2026_11.16.41_REC.png) |

## System Architecture

- **Desktop Shell**: [Tauri v2](https://tauri.app/) (Rust) + Next.js 14 (React, TypeScript, Tailwind CSS)
- **Local Storage**: SQLite (`sqlx`) + Tauri `plugin-store`
- **Audio & ASR**: Silero VAD, Whisper, Parakeet ONNX
- **Post-Meeting AI Worker (`ai-worker/`)**: FastAPI (`127.0.0.1:8100`) with local Ollama + offline heuristic fallback
- **Optional Team Server (`team-server/`)**: FastAPI + PostgreSQL 16 (`pgvector` + Row-Level Security)

## Quickstart

### 1. Desktop App (`frontend/`)
```bash
cd frontend
pnpm install --frozen-lockfile
pnpm run tauri:dev
```

### 2. Local Post-Meeting AI Worker (`ai-worker/`)
```bash
cd ai-worker
pip install -r requirements.txt
uvicorn worker:app --host 127.0.0.1 --port 8100
```

### 3. Optional Team Server (`team-server/`)
```bash
cd team-server
docker compose up -d
```

## License &amp; Acknowledgments

- **License**: MIT License — see [LICENSE.md](LICENSE.md).
- **Acknowledgments**: [Whisper.cpp](https://github.com/ggerganov/whisper.cpp), [Screenpipe](https://github.com/mediar-ai/screenpipe), [transcribe-rs](https://crates.io/crates/transcribe-rs), NVIDIA **Parakeet**, and [istupakov](https://huggingface.co/istupakov/parakeet-tdt-0.6b-v3-onnx) for Parakeet ONNX.
