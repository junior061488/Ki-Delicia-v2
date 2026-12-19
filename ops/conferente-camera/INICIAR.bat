@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Conferente KiDelicia (nao feche esta janela)
call .venv\Scripts\activate.bat
:loop
python -m conferente
echo O conferente parou. Reiniciando em 10 segundos... (feche a janela para parar de vez)
timeout /t 10 >nul
goto loop
