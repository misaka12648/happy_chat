"""Run on the Linux origin over SSH. Only static H5 files are managed here."""
import fcntl
import gzip
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile


def digest(data):
    return hashlib.sha256(data).hexdigest()


def fetch(route):
    return subprocess.check_output(['curl', '--fail', '--silent', '--show-error', '--max-time', '15',
                                    '--resolve', host + ':443:127.0.0.1', 'https://' + host + route])


def install(source, names):
    # Keep previously hashed chunks available for tabs opened before deployment.
    for name in sorted(names, key=lambda item: item == 'index.html'):
        target = live / name
        target.parent.mkdir(parents=True, exist_ok=True)
        if target.resolve() != target:
            raise ValueError('Unexpected symlink in frontend path')
        with tempfile.NamedTemporaryFile(dir=target.parent, delete=False) as tmp:
            tmp.write((source / name).read_bytes())
            os.fchmod(tmp.fileno(), 0o644)
        os.replace(tmp.name, target)


host, mode, version = sys.argv[1:]
root = Path('/www/wwwroot/happychat')
live = root / 'frontend'
backups = root / 'h5-backups'
lock = (root / '.h5-release.lock').open('a')
fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
if live.resolve() != live or fetch('/') != (live / 'index.html').read_bytes():
    raise RuntimeError('Nginx root mismatch')
if json.loads(fetch('/api/health'))['status'] != 'ok':
    raise RuntimeError('Unhealthy backend')
if mode == 'check':
    print('Origin OK:', digest(fetch('/')))
    sys.exit(0)

backups.mkdir(mode=0o700, exist_ok=True)
with tempfile.TemporaryDirectory(dir=root) as staging:
    source = Path(staging)
    if mode == 'rollback':
        source = backups / version
        if source.parent != backups or not (source / 'index.html').is_file():
            raise RuntimeError('Unknown backup')
        names = [str(f.relative_to(source)) for f in source.rglob('*') if f.is_file()]
    else:
        import base64
        payload = json.loads(gzip.decompress(sys.stdin.buffer.read()))
        names = list(payload)
        for name, (checksum, encoded) in payload.items():
            file = source / name
            if file.resolve() != file or source not in file.parents:
                raise ValueError('Invalid file path')
            data = base64.b64decode(encoded, validate=True)
            if digest(data) != checksum:
                raise ValueError('Checksum mismatch: ' + name)
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_bytes(data)
    if 'index.html' not in names or not (source / 'index.html').stat().st_size:
        raise ValueError('Missing index')
    from datetime import datetime, timezone
    backup = backups / datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    shutil.copytree(live, backup)
    print('Rollback ID:', backup.name, flush=True)
    try:
        install(source, names)
        for name in names:
            if (live / name).read_bytes() != (source / name).read_bytes():
                raise RuntimeError('Read-back mismatch: ' + name)
        if fetch('/') != (source / 'index.html').read_bytes() or json.loads(fetch('/api/health'))['status'] != 'ok':
            raise RuntimeError('Origin verification failed')
    except Exception:
        install(backup, [str(f.relative_to(backup)) for f in backup.rglob('*') if f.is_file()])
        raise
    print('Origin verified:', version, len(names), digest(fetch('/')))
