"""Run independent player profiles concurrently. Any failed suite fails the job."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess
import sys

scripts = [
    "storageHealth.py",
    "echoRecorder.py",
    "smoke.py",
    "miheExpansion.py",
    "actionAvailability.py",
    "voyageReport.py",
    "miheNext.py",
    "firstContact.py",
    "nextCandidate.py",
    "silentRoute.py",
    "readingPreferences.py",
    "settingsLayout.py",
    "pageRoles.py",
    "loadoutSections.py",
    "contracts.py"
]
def check(name):
    print('Running', name, flush=True)
    subprocess.run([sys.executable, '-u', str(Path(__file__).with_name(name))], check=True)

# Each script owns its own Playwright processes and ephemeral storage. Keep
# every engine and fixture, while avoiding a serial backlog of touch tests.
with ThreadPoolExecutor(max_workers=2) as pool:
    list(pool.map(check, scripts))
