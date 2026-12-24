/**
 * Inventaire du matériel, sans droits d'administrateur. Une valeur que la machine ne donne pas reste nulle : jamais
 * devinée. La mémoire vidéo vient du registre (64 bits) ou de nvidia-smi, pas du champ WMI limité à 4 Go.
 */
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/** Windows PowerShell par son chemin complet : le PATH d'un raccourci ou d'un service peut ne pas le contenir. */
export const POWERSHELL =
  process.platform === "win32" ? path.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe") : "powershell";

/** Ce qui a été écrit avant une erreur ou un délai dépassé est gardé. */
const run = (cmd, args, timeout) =>
  new Promise((resolve) =>
    execFile(cmd, args, { timeout, windowsHide: true, maxBuffer: 4_000_000 }, (err, stdout) => resolve({ text: String(stdout ?? ""), complete: !err })),
  );

// Une ligne JSON par mesure, des plus rapides aux plus lentes : sur un ordinateur occupé, les dernières peuvent manquer
// sans faire perdre les premières.
const WINDOWS = `
$ErrorActionPreference='SilentlyContinue'; [Console]::OutputEncoding=[Text.Encoding]::UTF8
function Dire($k,$v) { [Console]::Out.WriteLine((@{k=$k;v=$v} | ConvertTo-Json -Depth 4 -Compress)); [Console]::Out.Flush() }
Dire 'vram' @(Get-ItemProperty 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Class\\{4d36e968-e325-11ce-bfc1-08002be10318}\\0*' | ForEach-Object { [pscustomobject]@{ Name=$_.DriverDesc; DriverVersion=$_.DriverVersion; Bytes=[string]$_.'HardwareInformation.qwMemorySize' } })
Dire 'power' ([string](powercfg /getactivescheme))
Dire 'cpu' @(Get-CimInstance Win32_Processor | Select-Object Name,NumberOfCores,NumberOfLogicalProcessors,MaxClockSpeed,LoadPercentage)
Dire 'os' (Get-CimInstance Win32_OperatingSystem | Select-Object Caption,Version,OSArchitecture)
Dire 'battery' @(Get-CimInstance Win32_Battery | Select-Object BatteryStatus,EstimatedChargeRemaining)
Dire 'gpu' @(Get-CimInstance Win32_VideoController | Select-Object Name,DriverVersion,Status)
Dire 'temperature' @(Get-CimInstance -Namespace root/wmi MSAcpi_ThermalZoneTemperature | ForEach-Object { [math]::Round($_.CurrentTemperature/10-273.15,1) })
Dire 'energy' @((Get-Counter '\\Energy Meter(*)\\Power' -MaxSamples 1).CounterSamples | Select-Object InstanceName,CookedValue)`;

/** @returns {Promise<object>} inventaire ; `unknown` liste ce que la machine n'a pas donné. */
export async function scanResources({ dataDir } = {}) {
  const base = {
    at: new Date().toISOString(),
    platform: process.platform,
    arch: process.arch,
    os: `${os.type()} ${os.release()}`,
    cpu: { name: os.cpus()[0]?.model.trim() ?? null, cores: null, threads: os.cpus().length, mhz: os.cpus()[0]?.speed || null, load: null },
    ram: { totalMb: Math.round(os.totalmem() / 1048576), freeMb: Math.round(os.freemem() / 1048576) },
    gpu: [],
    disk: null,
    battery: null,
    energy: { source: null, watts: null },
    temperatureC: null,
    powerPlan: null,
  };
  if (dataDir) {
    try {
      const s = fs.statfsSync(dataDir);
      base.disk = { path: dataDir, freeMb: Math.round((s.bavail * s.bsize) / 1048576), totalMb: Math.round((s.blocks * s.bsize) / 1048576) };
    } catch {
      /* dossier absent : espace inconnu */
    }
  }
  if (process.platform === "win32") await windows(base);
  await nvidia(base);
  base.unknown = [
    base.cpu.cores === null && "cpu.cores",
    !base.gpu.length && "gpu",
    base.gpu.some((g) => g.vramMb === null) && "gpu.vram",
    base.energy.watts === null && "energy",
    base.temperatureC === null && "temperature",
    !base.disk && "disk",
  ].filter(Boolean);
  base.tier = tierOf(base);
  return base;
}

async function windows(out) {
  const { text, complete } = await run(POWERSHELL, ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", WINDOWS], 80_000);
  out.complete = complete;
  readWindows(text, out);
}

/** Lit les lignes reçues, même si les dernières manquent ou si la dernière est coupée. */
export function readWindows(text, out) {
  const d = {};
  for (const line of text.split(/\r?\n/)) {
    try {
      const { k, v } = JSON.parse(line);
      // PowerShell 5 enveloppe parfois un tableau : {"value": [...], "Count": n}.
      d[k] = Array.isArray(v?.value) && "Count" in v ? v.value : v;
    } catch {
      /* ligne vide ou coupée */
    }
  }
  const cpu = [d.cpu].flat().filter(Boolean);
  if (cpu.length)
    Object.assign(out.cpu, {
      name: cpu[0].Name?.trim() ?? out.cpu.name,
      cores: cpu.reduce((n, c) => n + (c.NumberOfCores ?? 0), 0) || null,
      mhz: cpu[0].MaxClockSpeed ?? out.cpu.mhz,
      load: cpu[0].LoadPercentage ?? null,
    });
  if (d.os) out.os = `${d.os.Caption} ${d.os.Version} ${d.os.OSArchitecture}`;
  const vram = [d.vram].flat().filter(Boolean);
  // Sans réponse de WMI, le registre donne déjà le nom et la mémoire des cartes.
  out.gpu = (d.gpu === undefined ? vram : [d.gpu].flat())
    .filter((g) => g?.Name)
    .map((g) => {
      const bytes = Number(vram.find((v) => v.Name === g.Name && v.Bytes)?.Bytes);
      return {
        name: g.Name,
        driver: g.DriverVersion ?? null,
        vramMb: bytes > 0 ? Math.round(bytes / 1048576) : null,
        virtual: /hyper-v|basic display|remote|vmware|virtual/i.test(g.Name),
      };
    });
  const battery = [d.battery].flat().filter(Boolean)[0];
  if (battery) out.battery = { charge: battery.EstimatedChargeRemaining ?? null, onBattery: battery.BatteryStatus === 1 };
  const energy = [d.energy].flat().filter((e) => e && Number(e.CookedValue) > 0);
  const total = energy.find((e) => /_total/i.test(e.InstanceName)) ?? null;
  // Compteur « Energy Meter » : milliwatts, présent seulement sur les machines équipées d'un capteur.
  if (total) out.energy = { source: "Energy Meter", watts: Math.round(total.CookedValue / 10) / 100 };
  out.temperatureC = [d.temperature].flat().find((t) => typeof t === "number" && t > 0 && t < 120) ?? null;
  out.powerPlan = d.power?.match(/\(([^)]+)\)/)?.[1] ?? null;
}

async function nvidia(out) {
  const { text } = await run(
    "nvidia-smi",
    ["--query-gpu=name,driver_version,memory.total,memory.free,power.draw,temperature.gpu", "--format=csv,noheader,nounits"],
    8_000,
  );
  if (!text) return;
  for (const line of text.trim().split("\n")) {
    const [name, driver, total, free, watts, temp] = line.split(",").map((x) => x.trim());
    const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : null);
    const known = out.gpu.find((g) => g.name === name);
    const gpu = { name, driver, vramMb: num(total), vramFreeMb: num(free), watts: num(watts), temperatureC: num(temp), virtual: false };
    if (known) Object.assign(known, gpu);
    else out.gpu.push(gpu);
  }
}

/** Ce que la machine peut faire tourner, d'après la mémoire réellement constatée. */
export function tierOf({ ram, gpu, disk }) {
  const vram = Math.max(0, ...gpu.filter((g) => !g.virtual).map((g) => g.vramMb ?? 0));
  if (disk && disk.freeMb < 4_000) return "minimal";
  if (vram >= 7_000 || ram.totalMb >= 30_000) return "large";
  if (vram >= 3_800 || ram.totalMb >= 15_000) return "medium";
  if (ram.totalMb >= 7_500) return "small";
  return "minimal";
}
