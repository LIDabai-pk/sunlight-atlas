@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
powershell.exe -NoLogo -NoProfile -Command "$ErrorActionPreference='Stop'; $node=(Get-Command node.exe -ErrorAction SilentlyContinue).Source; if(-not $node){ $rt=Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' | Sort-Object Version -Descending | Select-Object -First 1; if($rt){$node=Join-Path $rt.InstallLocation 'dependencies\node\bin\node.exe'} }; if(-not $node -or -not (Test-Path -LiteralPath $node)){Write-Host 'Please install Node.js 22 or later.'; exit 1}; & $node '.\scripts\serve.cjs' --open; exit $LASTEXITCODE"
if errorlevel 1 pause
