@'
$cargoBin = "$env:USERPROFILE\.cargo\bin"
if ($env:Path -notlike "*$cargoBin*") { $env:Path = "$cargoBin;$env:Path" }

$clangDir = "$env:TEMP\libclang-wheel"
$libclangDir = Get-ChildItem $clangDir -Recurse -Filter "libclang.dll" -ErrorAction SilentlyContinue |
  Select-Object -First 1 -ExpandProperty DirectoryName
if (-not $libclangDir) { throw "libclang.dll not found under $clangDir" }
$env:LIBCLANG_PATH = $libclangDir
Remove-Item Env:WHISPER_DONT_GENERATE_BINDINGS -ErrorAction SilentlyContinue

$env:CARGO_PROFILE_DEV_DEBUG = "0"
$env:RUSTFLAGS = "-C link-arg=/DEBUG:NONE"

Get-Process node,next -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue

Set-Location "C:\Users\ST2\Desktop\Rishv\meetily\frontend"
pnpm.cmd run tauri:dev
'@ | Set-Content "C:\Users\ST2\Desktop\Rishv\meetily\start-meetily.ps1" -Encoding UTF8