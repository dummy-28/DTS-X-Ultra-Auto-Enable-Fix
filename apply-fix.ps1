# Safely disables PredatorSense TrueHarmony (stops DTS:X Ultra auto-enabling)
# Works on Acer Predator PHN16-72 and auto-detects other Predator models (idempotent)
param(
    [string]$ModelName
)

$ErrorActionPreference = 'Stop'

$modelsRoot = 'C:\ProgramData\OEM\PredatorSense\Models'

# 1. Resolve Predator model name (param -> Acer registry -> single model folder -> PHN16-72 fallback)
if (-not $ModelName) {
    $reg = Get-ItemProperty -LiteralPath 'HKLM:\SOFTWARE\OEM\AcerAgentService' -Name 'Model_Name_1st' -ErrorAction SilentlyContinue
    if ($reg -and $reg.Model_Name_1st) {
        $ModelName = $reg.Model_Name_1st.Trim()
    }
}

$target = if ($ModelName) { Join-Path (Join-Path $modelsRoot $ModelName) 'Settings.json' } else { $null }

if (-not $target -or -not (Test-Path -LiteralPath $target)) {
    $fallback = Join-Path $modelsRoot 'Predator PHN16-72\Settings.json'
    if (Test-Path -LiteralPath $fallback) {
        $ModelName = 'Predator PHN16-72'
        $target = $fallback
    } else {
        $found = Get-ChildItem -LiteralPath $modelsRoot -Filter 'Settings.json' -Recurse -Depth 2 -ErrorAction SilentlyContinue
        if ($found.Count -eq 1) {
            $target = $found[0].FullName
            $ModelName = Split-Path (Split-Path $target -Parent) -Leaf
        } else {
            throw "Could not auto-detect Settings.json under '$modelsRoot'. Pass -ModelName '<Your Model>' explicitly."
        }
    }
}

Write-Host "Detected model: $ModelName"
Write-Host "Target config : $target"

# 2. Read & validate current config
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
$raw = [System.IO.File]::ReadAllText($target, $utf8NoBom)
$parsed = $raw | ConvertFrom-Json

if ($null -eq $parsed.PSObject.Properties['TrueHarmony']) {
    Write-Host 'This model Settings.json does not contain a TrueHarmony flag. No changes made.'
    exit 0
}

if ($parsed.TrueHarmony -eq $false) {
    Write-Host 'TrueHarmony is already false. No changes needed.'
    exit 0
}

# 3. Back up original file (works both as .ps1 script and pasted in terminal)
$backupDir = if ($PSScriptRoot) { $PSScriptRoot } else { (Get-Location).Path }
$backup = Join-Path $backupDir ("Settings.json.bak-" + (Get-Date -Format 'yyyyMMdd-HHmmss'))
Copy-Item -LiteralPath $target -Destination $backup -Force
Write-Host "Backup saved to: $backup"

# 4. Close PredatorSense UI processes (does not touch audio/Acer Windows services)
Get-Process -Name '*PredatorSense*' -ErrorAction SilentlyContinue | Stop-Process -Force

# 5. Flip only TrueHarmony: true -> false (preserves exact formatting & encoding)
$rx = [regex]::new('("TrueHarmony"\s*:\s*)true', [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)
$updated = $rx.Replace($raw, '${1}false', 1)

$check = $updated | ConvertFrom-Json
if ($check.TrueHarmony -ne $false) {
    throw 'Validation failed: TrueHarmony did not change to false.'
}

[System.IO.File]::WriteAllText($target, $updated, $utf8NoBom)
Write-Host 'Updated Settings.json: TrueHarmony = false'

# 6. Relaunch PredatorSense
$app = Get-ChildItem 'C:\Program Files\WindowsApps\ULICTekInc.PredatorSenseforNotebook_*\app\PredatorSense.exe' -ErrorAction SilentlyContinue |
       Select-Object -First 1 -ExpandProperty FullName
$launcher = 'C:\Program Files\PredatorSense\Prerequisites\PredatorSenseLauncher.exe'

if ($app) {
    Start-Process -FilePath $app
    Write-Host "Relaunched PredatorSense: $app"
} elseif (Test-Path -LiteralPath $launcher) {
    Start-Process -FilePath $launcher
    Write-Host "Relaunched via launcher: $launcher"
} else {
    Write-Host 'Done. Please reopen PredatorSense manually.'
}
