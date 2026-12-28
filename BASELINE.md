# BASELINE.md — Current Meetily Capabilities & Verification

This document records what currently exists and works in Meetily (`v0.5.1`) before transforming it into **Rishv AI**.

## 1. Architecture Summary
- **Desktop Shell**: Tauri v2 (`frontend/src-tauri/`), Next.js/React/TypeScript UI (`frontend/src/`).
- **Local Database**: SQLite via `sqlx` (`frontend/src-tauri/src/database/`) storing meetings, transcripts, summaries, and settings locally.
- **Audio Capture & Pipeline**:
  - Microphone + system audio capture (`frontend/src-tauri/src/audio/capture/`), device discovery (`devices/`), permissions (`permissions.rs`).
  - Mixing, resampling, and Silero VAD (`pipeline.rs`, `vad.rs`).
  - Recording output saved locally (`recording_saver.rs`).
- **Local Transcription**:
  - Whisper (`whisper_engine/`) and Parakeet (`parakeet_engine/`) with model download/management.
  - Note: Speaker diarization (identifying who spoke when) and speaker-to-person voiceprint mapping are not implemented.
- **Summary Generation**:
  - Multi-provider summary orchestration (`frontend/src-tauri/src/summary/`):
    - Local GGUF via `llama-helper` sidecar (`summary_engine/sidecar.rs`).
    - External/local HTTP providers: Ollama (`ollama/`), OpenAI (`openai/`), Anthropic (`anthropic/`), Groq (`groq/`), OpenRouter (`openrouter/`).
  - **Known Hardware Issue on Current Dev Machine (i7-2600)**: `llama-helper` crashes with `0xC000001D` (`STATUS_ILLEGAL_INSTRUCTION`) when loading `gemma-3-1b-it-Q8_0.gguf` on Sandy Bridge CPUs lacking AVX2/FMA/F16C. `sidecar.rs` now surfaces this exit code clearly.
- **Frontend Routes (`frontend/src/app/`)**:
  - `/` (`page.tsx`): Home / recording & live transcript view.
  - `/meeting-details`: Meeting transcript, summary viewer/editor, export.
  - `/notes`: Notes view.
  - `/settings`: Audio device, transcription model, and summary provider settings.
  - `/feedback`: Feedback page.
- **Analytics & Updater**:
  - PostHog analytics (`analytics/`) and Tauri updater are present in the upstream Meetily codebase (to be disabled in Phase 2).

## 2. How to Test Today
1. **Desktop App**:
   - From `frontend/`: `pnpm install --frozen-lockfile` then `pnpm run tauri:dev`.
   - Verify recording start/stop, audio device selection in `/settings`, local transcription (Whisper/Parakeet), and meeting persistence across app restart.
2. **Summary Sidecar**:
   - Test `llama-helper` standalone or via `/meeting-details` -> **Retry summary**.
   - On CPUs without AVX2 (like i7-2600), use Ollama or a cloud provider in `/settings` until `llama-helper` is debugged or replaced.
3. **Frontend & Rust Checks**:
   - Frontend tests under `frontend/tests/` (where configured).
   - Rust checks from `frontend/src-tauri/`: `cargo check` / `cargo test` (requires sufficient disk space).
