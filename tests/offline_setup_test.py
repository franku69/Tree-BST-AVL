"""Offline installer tests use a local synthetic archive, NEVER a real download."""
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import tarfile
import tempfile
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('offline_tested', ROOT / 'SETUP_OFFLINE.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
checks = []

def check(condition, label):
    assert condition, label
    checks.append(label)
    print('PASS:', label)

buffer = io.BytesIO()
with tarfile.open(fileobj=buffer, mode='w:bz2') as archive:
    for name in sorted(module.REQUIRED) + ['../../do-not-extract.txt']:
        data = b'SYNTHETIC TEST FIXTURE - NOT A REAL PYTHON RUNTIME\n'
        info = tarfile.TarInfo('pyodide/' + name)
        info.size = len(data)
        archive.addfile(info, io.BytesIO(data))
body = buffer.getvalue()
with tempfile.TemporaryDirectory() as directory:
    module.DEST = Path(directory) / 'runtime'
    with mock.patch.object(module.urllib.request, 'urlopen', side_effect=lambda *a, **k: io.BytesIO(body)) as download:
        check(not module.prepare(), 'incorrect archive checksum is rejected')
        check(not module.DEST.exists(), 'checksum failure installs no files')
        module.SHA256 = hashlib.sha256(body).hexdigest()
        check(module.prepare(), 'verified synthetic archive installs expected assets')
        check(module.prepared(), 'completed setup is recognized')
        check({p.name for p in module.DEST.iterdir()} == module.REQUIRED | {'VERIFIED_VERSION.txt'}, 'only whitelisted basenames are installed')
        before = download.call_count
        check(module.prepare() and download.call_count == before, 'prepared installations skip downloading')
        (module.DEST / 'pyodide.asm.wasm').unlink()
        check(not module.prepared(), 'missing runtime binary requires setup again')
result = {'assertions': len(checks), 'checks': checks,
          'scope': 'Installer with synthetic archive/network doubles; official runtime download and browser loading are not tested.'}
(ROOT / 'tests/offline_setup_results.json').write_text(json.dumps(result, indent=2))
