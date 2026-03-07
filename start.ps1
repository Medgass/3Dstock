# RobotStock - Demarrage complet
Write-Host "========================================"
Write-Host "  RobotStock - Demarrage des services"
Write-Host "========================================"
Write-Host ""

$root = Split-Path -Parent $MyInvocation.MyCommand.Path

# 1. Python Prediction API (port 5000)
Write-Host "[1/3] Demarrage du service de prediction ML (port 5000)..."
$predDir = Join-Path $root "prédiction"
if (-not (Test-Path (Join-Path $predDir ".venv"))) {
    Push-Location $predDir
    python -m venv .venv
    & ".venv\Scripts\Activate.ps1"
    pip install -r requirements.txt
    Pop-Location
}
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$predDir'; & '.venv\Scripts\Activate.ps1'; python prediction_api.py"
Start-Sleep -Seconds 3

# 2. Express Backend (port 4000)
Write-Host "[2/3] Demarrage du backend Express (port 4000)..."
$backDir = Join-Path $root "backend"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$backDir'; npm run dev"
Start-Sleep -Seconds 2

# 3. Vite Frontend (port 3000)
Write-Host "[3/3] Demarrage du frontend Vite (port 3000)..."
$frontDir = Join-Path $root "frontend"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$frontDir'; npm run dev"

Write-Host ""
Write-Host "========================================"
Write-Host "  Tous les services sont lances!"
Write-Host "========================================"
Write-Host "  Frontend:    http://localhost:3000"
Write-Host "  Backend:     http://localhost:4000"
Write-Host "  Prediction:  http://localhost:5000"
Write-Host "========================================"
