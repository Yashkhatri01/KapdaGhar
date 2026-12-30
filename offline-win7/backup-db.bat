@echo off
setlocal

set "BASE_DIR=%~dp0"
set "DB_FILE=%BASE_DIR%data\kapdaghar.db"
set "BACKUP_DIR=%BASE_DIR%data\backups"

if not exist "%DB_FILE%" (
    echo [ERROR] Database file not found at: %DB_FILE%
    echo Start KapdaGhar once first so the database is created.
    pause
    exit /b 1
)

if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"

for /f "tokens=2 delims==" %%I in ('wmic os get localdatetime /value') do set "DT=%%I"
set "STAMP=%DT:~0,4%-%DT:~4,2%-%DT:~6,2%_%DT:~8,2%%DT:~10,2%"
set "DEST=%BACKUP_DIR%\kapdaghar-manual-%STAMP%.db"

copy /Y "%DB_FILE%" "%DEST%" >nul
if %ERRORLEVEL% EQU 0 (
    echo Backup saved successfully:
    echo %DEST%
) else (
    echo [ERROR] Backup failed.
)

pause
exit /b 0
