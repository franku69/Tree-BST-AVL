"""Verify or download the pinned Pyodide runtime for local/offline play.

Run from the project folder: py SETUP_OFFLINE.py
A valid bundled runtime is reused; download occurs only when it is absent.
No student code is executed by this utility or by launch_game.py.
"""
from pathlib import Path
import hashlib
import io
import sys
import tarfile
import urllib.request

VERSION = '0.28.3'
URL = f'https://github.com/pyodide/pyodide/releases/download/{VERSION}/pyodide-core-{VERSION}.tar.bz2'
SHA256 = '46fd28bfacd5b78333d73f171412cc992a2cab2332b067e4d2181fd255cca730'
ROOT = Path(__file__).resolve().parent
DEST = ROOT / 'vendor' / 'pyodide'
REQUIRED = {'pyodide.js', 'pyodide.asm.js', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'}
OPTIONAL = {'pyodide.mjs', 'package.json', 'LICENSE', 'LICENSE.txt', 'LICENSE.md'}


def prepared():
    return all((DEST / name).is_file() and (DEST / name).stat().st_size > 0 for name in REQUIRED) and (DEST / 'VERIFIED_VERSION.txt').exists() and (DEST / 'VERIFIED_VERSION.txt').read_text().strip() == VERSION + ' ' + SHA256


def prepare():
    if prepared():
        print('Offline Python runtime is already prepared.')
        return True
    print(f'Downloading real Python runtime (Pyodide {VERSION}, about 5 MB compressed)...', flush=True)
    try:
        request = urllib.request.Request(URL, headers={'User-Agent': 'BITBOUND-Offline-Setup/Topic5-v1'})
        with urllib.request.urlopen(request, timeout=60) as response:
            archive = response.read(20_000_001)
        if len(archive) > 20_000_000:
            raise ValueError('Unexpectedly large runtime download.')
        digest = hashlib.sha256(archive).hexdigest()
        if digest != SHA256:
            raise ValueError('The runtime checksum did not match. Nothing was installed.')
        files = {}
        with tarfile.open(fileobj=io.BytesIO(archive), mode='r:bz2') as package:
            for member in package.getmembers():
                name = Path(member.name).name
                if member.isfile() and name in REQUIRED | OPTIONAL:
                    if member.size > 40_000_000:
                        raise ValueError('Unexpected runtime file size.')
                    files[name] = package.extractfile(member).read()
        missing = REQUIRED - files.keys()
        if missing:
            raise ValueError('Runtime archive is missing: ' + ', '.join(sorted(missing)))
        DEST.mkdir(parents=True, exist_ok=True)
        for name, data in files.items():
            # Only explicitly allowed basenames are written; no archive paths are extracted.
            temporary = DEST / (name + '.tmp')
            temporary.write_bytes(data)
            temporary.replace(DEST / name)
        (DEST / 'VERIFIED_VERSION.txt').write_text(VERSION + ' ' + SHA256 + '\n')
        print('Offline Python is ready. Start the game with START_GAME.bat or py launch_game.py.')
        return True
    except Exception as exc:
        print('Offline setup could not finish:', exc)
        print('Keep an internet connection for the browser runtime, or retry this setup later.')
        return False


if __name__ == '__main__':
    sys.exit(0 if prepare() else 1)
