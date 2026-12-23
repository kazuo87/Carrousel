# Installe silencieusement, lance l'application installée, vérifie, puis désinstalle.
$ErrorActionPreference = "Stop"
$target = Join-Path $env:RUNNER_TEMP "Genesis installé"
$p = Start-Process "dist/release/CARROUSEL_GENESIS_Setup.exe" -ArgumentList "/S", "/D=$target" -Wait -PassThru
if ($p.ExitCode -ne 0) { throw "installation : code $($p.ExitCode)" }
$exe = Join-Path $target "CARROUSEL_GENESIS.exe"
if (-not (Test-Path $exe)) { throw "exécutable absent après installation" }
Write-Output "OK  installation silencieuse dans $target"
$env:GENESIS_EXE = $exe
node test/e2e/smoke.js dist/smoke-installe --clean-path
if ($LASTEXITCODE -ne 0) { throw "recette de la version installée en échec" }
$un = Get-ChildItem $target -Filter "Uninstall*.exe" | Select-Object -First 1
Start-Process $un.FullName -ArgumentList "/S" -Wait
$limit = (Get-Date).AddSeconds(30)
while ((Test-Path $exe) -and (Get-Date) -lt $limit) { Start-Sleep -Milliseconds 500 }
if (Test-Path $exe) { throw "désinstallation incomplète" }
Write-Output "OK  désinstallation"
