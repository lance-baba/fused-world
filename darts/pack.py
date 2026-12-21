"""Optional downloadable ZIP matching the published standalone HTML."""
from pathlib import Path
import zipfile
out=Path(__file__).resolve().parents[1]/'docs/darts'
game=out/'Golden-Darts.html'
with zipfile.ZipFile(out/'Golden-Darts.zip','w') as z:
    z.writestr(zipfile.ZipInfo(game.name,(2026,12,21,0,0,0)),game.read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
