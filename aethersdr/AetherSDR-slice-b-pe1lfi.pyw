import os, subprocess, sys
os.chdir(r"C:\Users\Thomas\AetherSDR")
subprocess.run([sys.executable, r"tools\automation_probe.py",
                "slice", "rxsource", "1", "PE1LFI"],
               creationflags=0x08000000)
