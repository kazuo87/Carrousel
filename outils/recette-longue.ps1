<#
  Recette longue de CARROUSEL GENESIS : 24 heures, 7 jours ou la duree de votre choix.
  Observe l'application de l'exterieur, une fois par minute : memoire, processeur, disque, connexions sortantes.
  N'exige aucun droit d'administrateur, ne modifie rien, n'envoie rien.

    powershell -ExecutionPolicy RemoteSigned -File .\recette-longue.ps1 -Heures 24
    powershell -ExecutionPolicy RemoteSigned -File .\recette-longue.ps1 -Heures 168

  Ctrl+C arrete l'observation ; les mesures deja prises sont conservees.
#>
param(
  [double]$Heures = 24,
  [string]$Exe = "",
  [string]$Dossier = (Join-Path ([Environment]::GetFolderPath("MyDocuments")) "Recette GENESIS"),
  [int]$PasSecondes = 60
)
$ErrorActionPreference = "Stop"
$inv = [Globalization.CultureInfo]::InvariantCulture
$nom = "CARROUSEL_GENESIS"
New-Item -ItemType Directory -Force $Dossier | Out-Null
$debut = Get-Date
$csv = Join-Path $Dossier ("mesures-{0:yyyyMMdd-HHmm}.csv" -f $debut)
$bilan = Join-Path $Dossier ("bilan-{0:yyyyMMdd-HHmm}.json" -f $debut)

if (-not (Get-Process $nom -ErrorAction SilentlyContinue)) {
  if (-not $Exe) {
    $Exe = @(
      (Join-Path $PSScriptRoot "..\..\$nom.exe"),
      (Join-Path $env:LOCALAPPDATA "Programs\carrousel-genesis\$nom.exe"),
      (Join-Path $env:LOCALAPPDATA "Programs\CARROUSEL GENESIS\$nom.exe")
    ) | Where-Object { Test-Path $_ } | Select-Object -First 1
  }
  if (-not $Exe) { throw "Application introuvable. Ouvrez-la, ou indiquez son chemin avec -Exe." }
  Start-Process $Exe
  Start-Sleep -Seconds 20
}

"heure,minute,processus,moteur_ia,memoire_mo,processeur_s,disque_libre_go,batterie,connexions,destinations" | Set-Content -Encoding UTF8 $csv
$destinations = @{}
$arrets = 0
$memoireMax = 0
$veilles = @()
$mesures = 0
$precedente = Get-Date
$fin = $debut.AddHours($Heures)
Write-Output ("Observation jusqu'au {0:dd/MM/yyyy HH:mm}. Mesures : {1}" -f $fin, $csv)

try {
  while ((Get-Date) -lt $fin) {
    $t = Get-Date
    # Un trou dans la cadence signale une mise en veille : la duree reelle d'observation en tient compte.
    if (($t - $precedente).TotalSeconds -gt ($PasSecondes * 3 + 60)) { $veilles += [pscustomobject]@{ de = $precedente.ToString("s"); a = $t.ToString("s"); minutes = [math]::Round(($t - $precedente).TotalMinutes, 1) } }
    $precedente = $t
    $p = @(Get-Process $nom, "llama-server" -ErrorAction SilentlyContinue)
    if (-not ($p | Where-Object Name -eq $nom)) { $arrets++ }
    $memoire = [math]::Round((($p | Measure-Object WorkingSet64 -Sum).Sum) / 1MB)
    if ($memoire -gt $memoireMax) { $memoireMax = $memoire }
    $cpu = [math]::Round(($p | Measure-Object CPU -Sum).Sum, 1)
    $ids = @($p | ForEach-Object Id)
    $c = @(Get-NetTCPConnection -ErrorAction SilentlyContinue | Where-Object { $ids -contains $_.OwningProcess -and $_.RemoteAddress -notmatch '^(127\.|::1$|0\.0\.0\.0|::$)' })
    $dns = @(Get-DnsClientCache -ErrorAction SilentlyContinue)
    foreach ($x in $c) {
      $adresse = $x.RemoteAddress
      # Nom demande par l'ordinateur pour cette adresse, s'il est encore dans le cache DNS de Windows.
      $n = ($dns | Where-Object Data -eq $adresse | Select-Object -First 1).Entry
      $cle = if ($n) { $n } else { $adresse }
      $destinations[$cle] = 1 + [int]$destinations[$cle]
    }
    $disque = (Get-PSDrive -Name ($Dossier.Substring(0, 1))).Free / 1GB
    $b = Get-CimInstance Win32_Battery -ErrorAction SilentlyContinue | Select-Object -First 1
    $ligne = @(
      $t.ToString("s"),
      ($t - $debut).TotalMinutes.ToString("0.0", $inv),
      $p.Count,
      @($p | Where-Object Name -eq "llama-server").Count,
      $memoire,
      $cpu.ToString($inv),
      $disque.ToString("0.0", $inv),
      $(if ($b) { $b.EstimatedChargeRemaining } else { "" }),
      $c.Count,
      '"' + ((@($c | ForEach-Object RemoteAddress) | Sort-Object -Unique) -join " ") + '"'
    ) -join ","
    Add-Content -Encoding UTF8 $csv $ligne
    $mesures++
    Start-Sleep -Seconds $PasSecondes
  }
} finally {
  $payants = @($destinations.Keys | Where-Object { $_ -match 'anthropic|openai|googleapis|azure|bedrock|mistral|cohere|openrouter|together|replicate' })
  [pscustomobject]@{
    demandeHeures = $Heures
    debut = $debut.ToString("s")
    fin = (Get-Date).ToString("s")
    heuresObservees = [math]::Round(((Get-Date) - $debut).TotalHours, 2)
    veilles = $veilles
    mesures = $mesures
    mesuresApplicationArretee = $arrets
    memoireMaxMo = $memoireMax
    destinations = $destinations
    servicesPayantsJoints = $payants
    complement = "Exportez le registre depuis Controle des couts : il contient le cout, les cycles et les articles."
  } | ConvertTo-Json -Depth 5 | Set-Content -Encoding UTF8 $bilan
  Write-Output "Bilan : $bilan"
  if ($payants.Count) { Write-Warning "Services payants joints : $($payants -join ', ')" } else { Write-Output "Aucun service payant joint pendant l'observation." }
}
