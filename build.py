"""Build the two standalone HTML files and the associated downloads."""
import argparse
import base64
import gzip
import io
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / 'src'
DOCS = ROOT / 'docs'
PARTS = ('three.js', 'golden-line.js', 'ocean.js', 'coast.js', 'world.js')


def substitute(data, key, value):
    if data.count(key) != 1:
        raise ValueError(f'Expected exactly one {key!r}')
    return data.replace(key, value)


def encode(data):
    return base64.b64encode(gzip.compress(data, compresslevel=8, mtime=0))


def render():
    parts = [(SRC / name).read_bytes() for name in PARTS]
    additions = [(SRC / name).read_bytes() for name in ('regions.js', 'reef.js', 'fish.js', 'inland.js', 'flight.js', 'paths.js', 'explorer.js', 'sound.js', 'bottle-water.js', 'wildlife.js', 'coastal-life.js', 'weather.js')]
    gpu = b'const FW_WGSL=' + (SRC / 'gpu.json').read_bytes() + b';\n' + (SRC / 'gpu.js').read_bytes()
    parts[-1] = b'\n'.join([gpu, *additions, parts[-1]])
    trees = base64.b64encode((SRC / 'trees.bin').read_bytes())
    parts[-1] = substitute(parts[-1], b'@@TREES@@', trees)
    shell = (SRC / 'shell.html').read_bytes()
    scene = substitute(shell, b'@@PAYLOAD@@', encode(b'/*@@PART@@*/'.join(parts)))
    timer = b'<script>\n' + (SRC / 'phone-test.js').read_bytes() + b'\n</script>\n'
    return scene, substitute(scene, b'</body>', timer + b'</body>')


def archive(entries):
    output = io.BytesIO()
    with zipfile.ZipFile(output, 'w') as z:
        for name, data in entries:
            info = zipfile.ZipInfo(name, (2026, 12, 12, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            z.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=8)
    return output.getvalue()


def artifacts():
    scene, test = render()
    yield 'scene.html', scene
    yield 'test.html', test
    yield 'fused-world-v5.4.2.zip', archive([
        ('fused-world-v5.4.2.html', scene),
        ('fused-world-v5.4.2-test.html', test),
        ('使用说明.txt', (ROOT / 'download.txt').read_bytes()),
    ])
    files = [ROOT / name for name in ('README.md', 'ROADMAP.md', 'download.txt', 'build.py', '.gitattributes', '.gitignore')]
    files.extend(ROOT / 'tools' / name for name in ('verify-webgpu.py', 'check-governor.cjs', 'check-shore.cjs', 'check-motion.py', 'check-explorer.py', 'check-paths.cjs', 'check-reef.py', 'check-patrol.cjs'))
    for folder in (SRC, ROOT / 'tools' / 'import-v5', ROOT / 'tools' / 'webgpu'):
        files.extend(sorted(f for f in folder.iterdir() if f.is_file() and
                            f.suffix in ('.py', '.js', '.html', '.bin', '.md', '.json', '.cjs')))
    yield 'v5.4.2-source.zip', archive((f.relative_to(ROOT).as_posix(), f.read_bytes()) for f in files)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='compare with existing outputs without writing')
    args = parser.parse_args()
    if not args.check:
        DOCS.mkdir(exist_ok=True)
    stale = []
    for name, data in artifacts():
        path = DOCS / name
        if args.check:
            if not path.is_file() or path.read_bytes() != data:
                stale.append(name)
        else:
            path.write_bytes(data)
        print(f'{name:28} {len(data):,} bytes')
    if stale:
        raise SystemExit('Out of date: ' + ', '.join(stale))
