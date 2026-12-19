# Re-applies the Predator PHN16-72 TrueHarmony=false fix safely (idempotent)
$ErrorActionPreference = 'Stop'

$target = 'C:\ProgramData\OEM\PredatorSense\Models\Predator PHN16-72\Settings.json'
if (-not (Test-Path -LiteralPath $target)) {
    throw "Settings.json not found at: $target"
}

$raw = [System.IO.File]::ReadAllText($target, [System.Text.UTF8Encoding]::new($false))
$parsed = $raw | ConvertFrom-Json

if ($parsed.TrueHarmony -eq $false) {
    Write-Host 'TrueHarmony is already false. No changes needed.'
    exit 0
}

$backup = Join-Path $PSScriptRoot ("Settings.json.bak-" + (Get-Date -Format 'yyyyMMdd-HHmmss'))
Copy-Item -LiteralPath $target -Destination $backup -Force
Write-Host "Backup saved to: $backup"

Get-Process -Name '*PredatorSense*' -ErrorAction SilentlyContinue | Stop-Process -Force

$updated = [regex]::Replace($raw, '("TrueHarmony"\s*:\s*)true', '${1}false', 1)
$check = $updated | ConvertFrom-Json
if ($check.TrueHarmony -ne $false) {
    throw 'Validation failed: TrueHarmony did not change to false.'
}

[System.IO.File]::WriteAllText($target, $updated, [System.Text.UTF8Encoding]::new($false))
Write-Host 'Updated Settings.json: TrueHarmony = false'

$app = Get-ChildItem 'C:\Program Files\WindowsApps\ULICTekInc.PredatorSenseforNotebook_*\app\PredatorSense.exe' -ErrorAction SilentlyContinue |
       Select-Object -First 1 -ExpandProperty FullName
if ($app) {
    Start-Process -FilePath $app
    Write-Host "Relaunched PredatorSense: $app"
} else {
    Write-Host 'Please reopen PredatorSense manually.'
}
