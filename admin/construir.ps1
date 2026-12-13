# Builds dist\SinLuzAdmin.exe from the repo root. Needs Python 3.10+.
#   powershell -ExecutionPolicy Bypass -File admin\construir.ps1
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)
python -m venv .venv-admin
.\.venv-admin\Scripts\python -m pip install --upgrade pip
.\.venv-admin\Scripts\python -m pip install -r admin\requirements.txt pyinstaller
.\.venv-admin\Scripts\pyinstaller --noconfirm --clean --onefile --console --name SinLuzAdmin `
  --paths . --add-data "admin/web;admin/web" admin\__main__.py
Write-Host "Listo: dist\SinLuzAdmin.exe"
