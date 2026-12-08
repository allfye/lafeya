$ErrorActionPreference = 'Stop'

if (-not (Get-Command flutter -ErrorAction SilentlyContinue)) {
    Write-Error 'Flutter SDK tidak ditemukan di PATH. Install Flutter terlebih dahulu: https://docs.flutter.dev/get-started/install/windows'
}

$rootEnv = Join-Path $PSScriptRoot '..\.env'
if (-not (Test-Path $rootEnv)) {
    Write-Error 'File .env root tidak ditemukan. Lengkapi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di .env terlebih dahulu.'
}

Push-Location $PSScriptRoot
try {
    flutter pub get
    flutter run --dart-define-from-file=../.env @args
} finally {
    Pop-Location
}
