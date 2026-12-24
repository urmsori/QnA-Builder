@echo off
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0mcp_relay.ps1" %*
pause
