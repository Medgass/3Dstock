@echo off
title RobotStock - Demarrage complet
echo ========================================
echo   RobotStock - Demarrage des services
echo ========================================
echo.

REM 1. Python Prediction API (port 5000)
echo [1/3] Demarrage du service de prediction ML (port 5000)...
cd /d "%~dp0prédiction"
if not exist ".venv" (
    echo    Creation de l'environnement virtuel Python...
    python -m venv .venv
    call .venv\Scripts\activate.bat
    pip install -r requirements.txt
) else (
    call .venv\Scripts\activate.bat
)
start "PredictionAPI" cmd /k "cd /d \"%~dp0prédiction\" && .venv\Scripts\activate.bat && python prediction_api.py"
timeout /t 3 >nul

REM 2. Express Backend (port 4000)
echo [2/3] Demarrage du backend Express (port 4000)...
cd /d "%~dp0backend"
start "Backend" cmd /k "cd /d \"%~dp0backend\" && npm run dev"
timeout /t 2 >nul

REM 3. Vite Frontend (port 3000)
echo [3/3] Demarrage du frontend Vite (port 3000)...
cd /d "%~dp0frontend"
start "Frontend" cmd /k "cd /d \"%~dp0frontend\" && npm run dev"

echo.
echo ========================================
echo   Tous les services sont lances!
echo ========================================
echo   Frontend:    http://localhost:3000
echo   Backend:     http://localhost:4000
echo   Prediction:  http://localhost:5000
echo ========================================
echo.
pause
