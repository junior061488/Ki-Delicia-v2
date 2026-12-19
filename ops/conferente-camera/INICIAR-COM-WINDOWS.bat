@echo off
chcp 65001 >nul
cd /d "%~dp0"
set ATALHO=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\Conferente KiDelicia.bat
(echo @echo off& echo cd /d "%~dp0"& echo start "Conferente KiDelicia" /min "%~dp0INICIAR.bat") > "%ATALHO%"
echo Pronto: o Conferente vai abrir sozinho quando o Windows ligar.
echo Para desfazer, apague: %ATALHO%
pause
