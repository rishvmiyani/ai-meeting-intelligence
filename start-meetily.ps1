# AI Meeting Intelligence — One-Click Windows Launcher
# Usage: .\start-meetily.ps1

$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $RootDir

Write-Host "=== AI Meeting Intelligence Launcher ===" -ForegroundColor Cyan

# 1. Ensure .env exists
if (-not (Test-Path ".env") -and (Test-Path ".env.example")) {
    Copy-Item ".env.example" ".env"
    Write-Host "[1/4] Created .env from .env.example (add your API keys in .env if needed)." -ForegroundColor Yellow
}

# 2. Setup & start Python AI Worker (port 8100)
Write-Host "[2/4] Starting AI Worker on http://127.0.0.1:8100 ..." -ForegroundColor Green
pip install -q -r ai-worker/requirements.txt
Start-Process -FilePath "python" `
    -ArgumentList "-m", "uvicorn", "worker:app", "--host", "127.0.0.1", "--port", "8100" `
    -WorkingDirectory (Join-Path $RootDir "ai-worker") `
    -WindowStyle Hidden

# 3. Configure Rust / LLVM environment
$env:PATH = "$env:USERPROFILE\.cargo\bin;C:\Program Files\LLVM\bin;$env:PATH"
if (Test-Path "C:\Program Files\LLVM\bin\libclang.dll") {
    $env:LIBCLANG_PATH = "C:\Program Files\LLVM\bin"
}

# 4. Install frontend deps if needed & launch Tauri app
Set-Location (Join-Path $RootDir "frontend")
if (-not (Test-Path "node_modules")) {
    Write-Host "[3/4] Installing frontend dependencies..." -ForegroundColor Green
    pnpm install --frozen-lockfile
}

Write-Host "[4/4] Launching AI Meeting Intelligence desktop app..." -ForegroundColor Cyan
pnpm run tauri:dev
