import os, json, subprocess, sys, time
os.chdir(r"C:\Users\Thomas\AetherSDR")
SLICE = "0"   # A=0, B=1, ...

def probe(*args):
    r = subprocess.run([sys.executable, r"tools\automation_probe.py", *args],
                       capture_output=True, text=True, creationflags=0x08000000)
    return r.stdout

slices = json.loads(probe("get", "slices"))["slices"]
vorige = next((str(s["sliceId"]) for s in slices if s["active"]), None)
probe("slice", "select", SLICE)
time.sleep(0.3)
probe("shortcut", "mute_toggle")
if vorige and vorige != SLICE:
    time.sleep(0.3)
    probe("slice", "select", vorige)