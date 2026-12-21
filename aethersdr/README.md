# AetherSDR scripts for the Stream Deck

Small Python scripts for the **AetherSDR** page of the Stream Deck profile. They are not part of the plugin: each key is a normal Stream Deck **Open** action that starts one script. The scripts talk to AetherSDR through its automation bridge with `tools\automation_probe.py`, which comes with AetherSDR.

| Script | What it does |
|---|---|
| `AetherSDR-slice-a-pe1lfi.pyw` | Slice A receives through the KiwiSDR "PE1LFI" |
| `AetherSDR-slice-a-flex.pyw` | Slice A back to the Flex's own receiver |
| `AetherSDR-slice-b-pe1lfi.pyw` | Slice B receives through the KiwiSDR "PE1LFI" |
| `AetherSDR-slice-b-flex.pyw` | Slice B back to the Flex's own receiver |
| `AetherSDR-slice-a-mute.pyw` | Mute on/off for slice A; the previously active slice stays active |
| `AetherSDR-slice-b-mute.pyw` | The same for slice B |
| `AetherSDR-slice-b-actief.pyw` | Makes slice B the active slice |
| `AetherSDR-slice-d-actief.pyw` | Makes slice D the active slice |

## Setup

1. Install Python for Windows (the `py` launcher). `.pyw` files run without a console window.
2. Turn on the automation bridge in AetherSDR and set its token as a Windows **user environment variable** `AETHER_MCP_TOKEN`. `automation_probe.py` reads it from there. Never put the token in a script or on GitHub.
3. The scripts expect AetherSDR in `C:\Users\Thomas\AetherSDR`. Change the `os.chdir(...)` line if yours is elsewhere.
4. For another KiwiSDR, replace `PE1LFI` with the name of the Kiwi receiver as AetherSDR shows it. Slice numbers: A = 0, B = 1, C = 2, D = 3.
5. In the Stream Deck app, add an **Open** action (System) and choose the script.

The scripts start their subprocess with `creationflags=0x08000000` (no window), so a key press does not flash a console.
