# Rassemble les fichiers distribués dans dist/release et calcule leurs sommes SHA-256.
$ErrorActionPreference = "Stop"
$release = "dist/release"
New-Item -ItemType Directory -Force $release | Out-Null
Copy-Item "dist/CARROUSEL_GENESIS_Setup.exe" $release
# Exécutable en un seul fichier : se décompresse dans le dossier temporaire, garde ses données à côté de lui.
Copy-Item "dist/CARROUSEL_GENESIS.exe" $release

# Version portable : dossier autonome, les données restent à côté de l'exécutable.
$portable = "dist/CARROUSEL_GENESIS_Portable"
if (Test-Path $portable) { Remove-Item -Recurse -Force $portable }
Copy-Item -Recurse "dist/win-unpacked" $portable
Set-Content -Encoding utf8 "$portable/portable.txt" "Version portable de CARROUSEL GENESIS. Les donnees sont dans le dossier GenesisData. Supprimez ce fichier pour utiliser le profil Windows."
Compress-Archive -Path $portable -DestinationPath "$release/CARROUSEL_GENESIS_Portable.zip" -CompressionLevel Optimal -Force

git archive --format=zip --prefix=CARROUSEL_GENESIS_Source/ -o "$release/CARROUSEL_GENESIS_Source.zip" HEAD

$signature = Get-AuthenticodeSignature "$portable/CARROUSEL_GENESIS.exe"
Write-Output "Signature : $($signature.Status)"
Get-ChildItem $release -File | Where-Object Name -ne "SHA256SUMS.txt" | ForEach-Object {
  "$((Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLower())  $($_.Name)"
} | Set-Content -Encoding ascii "$release/SHA256SUMS.txt"
"$((Get-FileHash "$portable/CARROUSEL_GENESIS.exe" -Algorithm SHA256).Hash.ToLower())  CARROUSEL_GENESIS_Portable/CARROUSEL_GENESIS.exe" | Add-Content -Encoding ascii "$release/SHA256SUMS.txt"
Get-ChildItem $release | Select-Object Name, @{ n = "Mo"; e = { [math]::Round($_.Length / 1MB, 1) } } | Format-Table
