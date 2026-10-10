# Starts the backend locally. Spring Boot does not read .env files by itself, so this loads
# backend/FoodApp/.env (git-ignored) into the process environment first, then runs the app.
# Usage (from backend/FoodApp):  .\run-local.ps1
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

$envFile = Join-Path $PSScriptRoot '.env'
if (-not (Test-Path $envFile)) { throw "Missing $envFile - see application.properties for the required variables." }

Get-Content $envFile | ForEach-Object {
    if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$' -and -not $_.TrimStart().StartsWith('#')) {
        $value = $Matches[2].Trim('"').Trim("'")
        Set-Item -Path "Env:$($Matches[1])" -Value $value
    }
}

# Local-development only: show OTP codes in the API response (no SMS provider is wired up).
# Never set this in production.
if (-not $env:OTP_DEMO_ENABLED) { $env:OTP_DEMO_ENABLED = 'true' }

.\mvnw.cmd spring-boot:run
