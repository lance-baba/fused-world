"""Compare the cat game on GitHub Pages with every local publishable file."""
import hashlib
import json
import sys
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent
PUBLIC = ROOT.parent / "docs" / "cat-cottage"
SITE = 'https://lance-baba.github.io/fused-world/cat-cottage/'


def check(url, path):
    local = path.read_bytes()
    with urlopen(Request(url, headers={"Cache-Control": "no-cache"}), timeout=45) as response:
        remote = response.read()
        if response.status != 200 or remote != local:
            raise RuntimeError(f"{path.name}: HTTP {response.status}, content mismatch")
    print(hashlib.sha256(remote).hexdigest()[:16], len(remote), url, flush=True)


if __name__ == "__main__":
    version = json.loads((ROOT / "package.json").read_text())["version"]
    suffix = "" if "--bare" in sys.argv else "?v=" + version
    check(SITE + suffix, PUBLIC / "index.html")
    if suffix:
        check(SITE+"?lang=en&v="+version,PUBLIC/"index.html")
        for lang in ("zh","en"):check(SITE+"?catos=1&lang="+lang+"&v="+version,PUBLIC/"index.html")
        check(SITE+"?bloom=1&v="+version,PUBLIC/"index.html")
        check(SITE + suffix + "&roam=1", PUBLIC / "index.html")
        check(SITE + "?solo=1&v=" + version, PUBLIC / "index.html")
        for place in ("1","dogs","ranch","ward0","ward1","ward2","ward3","follow0","follow1","follow2","follow3","follow4"):
            check(SITE + "?village="+place+"&v=" + version, PUBLIC / "index.html")
        check(SITE+"?village=ward2&inside=1&v="+version,PUBLIC/"index.html")
        check(SITE + "?journal=1&v=" + version, PUBLIC / "index.html")
    for asset in sorted(PUBLIC.rglob("*")):
        if asset.is_file() and asset != PUBLIC / "index.html":
            check(SITE + asset.relative_to(PUBLIC).as_posix() + suffix, asset)
