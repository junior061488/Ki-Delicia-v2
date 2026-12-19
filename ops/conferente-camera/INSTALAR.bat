@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo === Instalando o Conferente KiDelicia ===
where py >nul 2>nul && (set PY=py -3) || (set PY=python)
%PY% --version >nul 2>nul || (
  echo.
  echo Python nao encontrado. Instale em https://www.python.org/downloads/
  echo IMPORTANTE: marque "Add Python to PATH" na primeira tela.
  pause & exit /b 1
)
if not exist .venv %PY% -m venv .venv
call .venv\Scripts\activate.bat
python -m pip install --upgrade pip >nul
python -m pip install -r requirements.txt || (echo Falhou a instalacao. & pause & exit /b 1)
if not exist config.toml copy config.exemplo.toml config.toml >nul
echo.
echo Pronto! Agora abra o config.toml no Bloco de Notas e preencha IP, senha e token.
echo Depois rode TESTAR-CAMERA.bat
notepad config.toml
pause
