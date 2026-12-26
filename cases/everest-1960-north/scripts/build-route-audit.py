"""Build a standalone audit from the current local sources. No network, draft or original writes."""
import base64
import json
import math
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / "scripts"
WIDTH, HEIGHT = 680, 410
N = 256 * 2**14


def run_audit(script):
    output = subprocess.check_output([sys.executable, "-X", "utf8", SCRIPTS / script], cwd=ROOT)
    return json.loads(output)


def tiles_for(camps):
    tiles = {}
    for camp in camps:
        lon, lat = camp["node_coordinates"]
        x = int((lon+180)/360*N) - WIDTH//2
        y = int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)*N/2) - HEIGHT//2
        for i in range(x//256, (x+WIDTH-1)//256+1):
            for j in range(y//256, (y+HEIGHT-1)//256+1):
                for kind in ("linear", "tps", "sat"):
                    key = f"{kind}/{i}/{j}"
                    if key in tiles:
                        continue
                    folder = "tiles/sat" if kind == "sat" else f"maps/rgs1922-{kind}-tiles"
                    ext = "jpg" if kind == "sat" else "webp"
                    file = ROOT / "public" / folder / "14" / str(i) / f"{j}.{ext}"
                    tiles[key] = base64.b64encode(file.read_bytes()).decode("ascii")
    return tiles


def build():
    terrain = run_audit("audit-terrain.py")
    historic = run_audit("audit-historic.py")
    col = run_audit("check-col.py")
    notes = json.loads((ROOT / "src/data/route-evidence.json").read_text(encoding="utf8"))
    sites = {n["id"]: n for n in terrain["nodes"]}
    camps = [sites[key] for key in terrain["camp_ids"]]
    if len(camps) != 9 or camps[4]["id"] != "c4_north_col" or camps[3]["id"] != "c3_6400":
        raise ValueError("Camp index changed. Review the 1960 audit template and map labels.")
    if col["legacy"] != camps[4]["node_coordinates"] or col["camp_geometry"] is not None:
        raise ValueError("Saddle trials and camp reference must be separate and share a baseline.")
    if any(r["geometry"] is not None for r in notes["records"]):
        raise ValueError("The unlocated-site report needs review before publishing new coordinates.")
    data = {
        "notes": notes, "tiles": tiles_for(camps), "camps": camps,
        "match": {v["anchor"]: v for v in historic["z14_windows"] if v["status"] == "pattern_match"},
        "col": col["trials"], "legs": terrain["legs"], "summary": terrain["summary"],
        "scan": historic["source"]["approx_scan_m_per_px_xy"],
    }
    # Embedded JSON must remain data even when a future note contains an HTML closing tag.
    payload = json.dumps(data, ensure_ascii=False, allow_nan=False).replace("<", "\\u003c")
    template = (SCRIPTS / "route-audit.template.html").read_text(encoding="utf8")
    if template.count("__DATA__") != 1:
        raise ValueError("Missing or duplicate data placeholder")
    out = ROOT / "dist/route-audit.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(template.replace("__DATA__", payload), encoding="utf8")
    print(f"{out.name} · {len(camps)} camps, {len(data['tiles'])} tiles, {len(notes['records'])} observations")


if __name__ == "__main__":
    build()
