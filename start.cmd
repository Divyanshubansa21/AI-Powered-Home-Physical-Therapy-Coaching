@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  py -3.11 -m venv .venv || exit /b 1
)
".venv\Scripts\python.exe" -m pip install --disable-pip-version-check -r requirements.txt || exit /b 1
if not exist "frontend\node_modules\next\dist\bin\next" (
  call npm.cmd --prefix frontend ci || exit /b 1
)
if /i "%~1"=="mobile" (
  if not exist "frontend\standalone\node_modules\esbuild\package.json" (
    call npm.cmd --prefix frontend\standalone ci || exit /b 1
  )
  call npm.cmd --prefix frontend\standalone run build || exit /b 1
  ".venv\Scripts\python.exe" mobile.py %2
) else (
  ".venv\Scripts\python.exe" run.py
)

