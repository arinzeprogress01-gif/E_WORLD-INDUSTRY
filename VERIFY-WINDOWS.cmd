@echo off
setlocal
cd /d "%~dp0"
echo This script must be run after extracting the overlay into the full E-WORLD repository root.
if not exist client\package.json (echo ERROR: client\package.json not found. Extract this overlay into the repository root.& exit /b 1)
if not exist server\package.json (echo ERROR: server\package.json not found. Extract this overlay into the repository root.& exit /b 1)
echo === Server syntax and unit tests ===
cd server
node --check src\app.js || exit /b 1
node --check src\modules\nexus\nexus.validator.js || exit /b 1
node --test tests\nexus-object-types.test.js tests\safesign-history.utils.test.js || exit /b 1
cd ..\client
echo === Client production build ===
npm run build || exit /b 1
echo === Client tests ===
npm test || exit /b 1
echo All configured checks passed.
