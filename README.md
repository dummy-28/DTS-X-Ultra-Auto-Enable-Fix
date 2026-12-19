# Acer Predator — Stop DTS:X Ultra Auto-Enabling

Prevents **PredatorSense (`5.0.1463.0`)** from automatically turning **DTS:X Ultra (`1.14.2.0`)** back ON (forcing `Music` / `APO4-Music`) on Windows boot, sleep resume, and when opening the PredatorSense UI—**without** uninstalling DTS:X Ultra or touching Realtek/DTS audio drivers or services.

Verified on **Acer Predator PHN16-72**; `apply-fix.ps1` also auto-detects other Acer Predator models.

## Root Cause
- **DTS:X Ultra** itself has no startup task and persists its OFF state as `APO4-Off` (mode `7`) under `HKLM\SOFTWARE\DTS\APO\{endpoint-guid}\DtsApoCurrOpMode`.
- **PredatorSense** does not include an `Off` (`7`) mode in its `DTS_SOUND_MODE` enum (`0..6, 10`). Whenever it applies a Scenario profile (e.g., `Daily Use`, `"audioMode": 0` = Music) on boot (`\PredatorSenseLauncher`), sleep resume, or UI open, it pushes `SOUND_MODE = 0` to `DtsApo4Service`, re-enabling DTS:X Ultra.
- That push is gated by `"TrueHarmony"` in:
  `C:\ProgramData\OEM\PredatorSense\Models\<Your Model>\Settings.json`

## The Fix
Change one line in your model's `Settings.json` (e.g., `C:\ProgramData\OEM\PredatorSense\Models\Predator PHN16-72\Settings.json`):

```diff
- "TrueHarmony":true
+ "TrueHarmony":false
```

- **Zero audio-driver changes:** `DtsApo4Service`, `RtkAudioUniversalService`, `AASSvc`, and Realtek/DTS APOs remain untouched and running.
- **No PredatorSense side effects:** Fans, Pulsar lighting, operating modes, GPU mode, LCD Overdrive, Boot Sound, and Acer PurifiedVoice remain fully functional.
- **DTS:X Ultra remains manually usable:** Toggle it ON/OFF inside DTS:X Ultra anytime; once OFF, it stays OFF.

## Quick Apply / Re-Apply After a PredatorSense Update
A future PredatorSense version upgrade (`PredatorSenseConfig.msi`) may reset `Settings.json` back to `"TrueHarmony":true`. Run the script in PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File .\apply-fix.ps1
```

> [!WARNING]
> `Settings.json` and `Settings.json.bak` in this repo are specific to **Predator PHN16-72** (keyboard/lighting hardware flags differ by model). On other Predator models, **run `apply-fix.ps1` instead of copying `Settings.json`**—it auto-detects your model, backs up your own config, and edits only `"TrueHarmony"`.

## Verification
1. Open `C:\Users\<user>\AppData\Local\Packages\ULICTekInc.PredatorSenseforNotebook_nt9dgb7efx6bt\LocalCache\Roaming\acerPredatorSense\logs\predatorsense.log` and confirm no new `setDataWithoutScenario: SOUND_MODE` or `SET_DEVICE_DATA / SOUND_MODE` entries appear after restarting or opening PredatorSense.
2. Check that `HKLM\SOFTWARE\DTS\APO\{endpoint-guid}\DtsApoCurrOpMode` stays `APO4-Off`.

## Rollback
Close PredatorSense, copy your timestamped `Settings.json.bak-*` backup (or `Settings.json.bak` on PHN16-72) back over `C:\ProgramData\OEM\PredatorSense\Models\<Your Model>\Settings.json`, and reopen PredatorSense.
