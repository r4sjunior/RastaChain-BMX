@echo off
chcp 65001 >nul
title RastaChain BMX
cd /d "%~dp0"
start "" http://localhost:5183
node tools\serve.mjs 5183
pause
