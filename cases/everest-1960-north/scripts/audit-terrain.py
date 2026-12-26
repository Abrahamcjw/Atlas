"""Read-only check of the original route against local XYZ tiles.

Run after npm ci, with Node.js 24, Python 3.10+ and Pillow.
    python scripts/audit-terrain.py > terrain-audit.json
The output compares two datasets. It does not locate camps, prove a track,
correct vertical datums, or estimate survey accuracy.
"""
import hashlib
import json
import math
import statistics
import subprocess
from collections import Counter
from functools import lru_cache
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CORRIDOR = ROOT / "src/data/corridor-dem.json"
ZOOM = 12
SIDE = 256
CAMP_IDS = ("base_camp_1960", "c1_5400", "c2_5900", "c3_6400", "c4_north_col",
            "camp_7400", "camp_7600", "camp_8100", "c8_8500")


def app_data():
    # Use the actual TypeScript exports, including the generated camp polygons.
    js = """
    import {build} from 'esbuild';
    const contents = `
        export {EVEREST_1960_NODES as nodes} from './src/data/everest1960.ts';
        export {OFFLINE_RASTERS as layers} from './src/components/offlineLayers.ts';
    `;
    const {outputFiles} = await build({
        stdin: {contents, resolveDir: process.cwd()}, bundle: true, format: 'esm', write: false,
    });
    const code = Buffer.from(outputFiles[0].contents).toString('base64');
    const {nodes, layers} = await import('data:text/javascript;base64,' + code);
    process.stdout.write(JSON.stringify({nodes,layers}));
    """
    return json.loads(subprocess.check_output(["node", "--input-type=module", "-e", js], cwd=ROOT))


def xy(lon, lat, zoom=ZOOM):
    """Global pixel coordinates, origin at north-west pixel corner."""
    n = SIDE * 2 ** zoom
    return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n


def spacing(lat, zoom):
    return 2 * math.pi * 6378137 * math.cos(math.radians(lat)) / (SIDE * 2 ** zoom)


def distance(a, b):
    lon1, lat1, lon2, lat2 = map(math.radians, [*a, *b])
    h = (math.sin((lat1 - lat2) / 2) ** 2
         + math.cos(lat1) * math.cos(lat2) * math.sin((lon1 - lon2) / 2) ** 2)
    return 2 * 6371000 * math.asin(math.sqrt(h))


def tile_path(kind, z, i, j):
    ext = "png" if kind == "dem" else "jpg"
    return ROOT / "public/tiles" / kind / str(z) / str(i) / f"{j}.{ext}"


@lru_cache(maxsize=32)
def dem_tile(i, j):
    with Image.open(tile_path("dem", ZOOM, i, j)) as image:
        if image.mode != "RGB" or image.size != (SIDE, SIDE):
            raise ValueError(f"Unexpected Terrarium tile at {ZOOM}/{i}/{j}")
        return image.copy()


def height(i, j):
    rgb = dem_tile(i // SIDE, j // SIDE).getpixel((i % SIDE, j % SIDE))
    return rgb[0] * 256 + rgb[1] + rgb[2] / 256 - 32768


def bilinear(x, y):
    # Neighbouring pixel centres can lie in different tiles.
    i, j = math.floor(x - .5), math.floor(y - .5)
    u, v = x - i - .5, y - j - .5
    return ((1 - u) * ((1 - v) * height(i, j) + v * height(i, j + 1))
            + u * ((1 - v) * height(i + 1, j) + v * height(i + 1, j + 1)))


def inside(x, y, ring):
    hits = sum((ay > y) != (by > y) and x < ax + (y - ay) * (bx - ax) / (by - ay)
               for (ax, ay), (bx, by) in zip(ring, ring[1:]))
    return hits % 2 == 1


def zone_range(polygon, ref):
    # This is the application's illustration, not a historical uncertainty bound.
    ring = [xy(*pt) for pt in polygon]
    if len(ring) < 4 or ring[0] != ring[-1]:
        raise ValueError("Unclosed polygon")
    xs, ys = zip(*ring)
    values = [height(i, j) for i in range(math.floor(min(xs)), math.ceil(max(xs)))
              for j in range(math.floor(min(ys)), math.ceil(max(ys)))
              if inside(i + .5, j + .5, ring)]
    if not values:
        return {"cells": 0}
    low, high = min(values), max(values)
    return {"cells": len(values), "min_m": low, "max_m": high,
            "numeric_ref_in_range": low <= ref <= high if ref is not None else None}


def finest_satellite(point, layers):
    for source in sorted(layers.values(), key=lambda layer: -layer["maxzoom"]):
        if not source["tiles"][0].startswith("/tiles/sat/"):
            continue
        west, south, east, north = source["bounds"]
        if west <= point[0] <= east and south <= point[1] <= north:
            z = source["maxzoom"]
            x, y = xy(*point, z)
            path = tile_path("sat", z, int(x // SIDE), int(y // SIDE))
            if path.is_file():
                with Image.open(path) as im:
                    if im.size != (SIDE, SIDE):
                        raise ValueError(f"Unexpected size {path}")
                return z
    raise ValueError(f"No satellite tile available for {point}")


def audit():
    raw = json.loads(CORRIDOR.read_bytes())
    data = app_data()
    dem = data["layers"]["dem_terrain"]
    if (dem["encoding"], dem["maxzoom"], dem["tileSize"]) != ("terrarium", ZOOM, SIDE):
        raise ValueError("Review current tile source before reusing this z12 diagnostic")
    anchors = raw["anchorIndices"]
    indices = sorted(anchors.values())
    points = raw["points"]
    coords = [(pt["lon"], pt["lat"]) for pt in points]
    interpolated = sum(
        all(abs(coords[i][axis] - (coords[a][axis] * (b-i) + coords[b][axis] * (i-a)) / (b-a))
            <= 0.00000051 for axis in (0, 1))
        for a, b in zip(indices, indices[1:]) for i in range(a + 1, b)
    )
    rows = []
    tiles = set()
    for i, point in enumerate(coords):
        x, y = xy(*point)
        tx, ty = int(x // SIDE), int(y // SIDE)
        tiles.add((tx, ty))
        cell = height(int(x), int(y))
        smooth = bilinear(x, y)
        rows.append({"index": i, "lon": point[0], "lat": point[1],
                     "tile": f"{ZOOM}/{tx}/{ty}", "pixel": [int(x) % SIDE, int(y) % SIDE],
                     "stored_m": points[i]["demElevM"], "dem_m": cell,
                     "bilinear_m": round(smooth, 3),
                     "finest_satellite_zoom": finest_satellite(point, data["layers"])})
    nodes = {}
    for node in data["nodes"]:
        k = node["id"]
        idx = anchors[node["anchorKey"]]
        hist = node["histElevationNumM"]
        pos = node["coordinates"]
        nodes[k] = {
            "id": k, "name": node["name"], "anchor_index": idx, "node_coordinates": pos,
            "node_anchor_gap_m": round(distance(pos, coords[idx]), 2) if pos else None,
            "geometry_basis": node["geometryBasis"], "certainty": node["spatialCertainty"],
            "historical_text": node["histElevation1960"], "numeric_ref_m": hist,
            "anchor_dem_m": rows[idx]["dem_m"], "anchor_bilinear_m": rows[idx]["bilinear_m"],
            "anchor_minus_ref_m": rows[idx]["dem_m"] - hist if hist is not None else None,
            "illustration_zone": zone_range(node["zonePolygon"], hist) if node.get("zonePolygon") else None,
            "finest_satellite_zoom": rows[idx]["finest_satellite_zoom"],
        }
    legs = []
    for start, end in zip(CAMP_IDS, CAMP_IDS[1:]):
        a, b = nodes[start], nodes[end]
        i, j = a["anchor_index"], b["anchor_index"]
        if i >= j:
            raise ValueError("Review revised corridor order")
        lengths = [distance(coords[k], coords[k+1]) for k in range(i, j)]
        changes = [rows[k+1]["dem_m"] - rows[k]["dem_m"] for k in range(i, j)]
        slopes = [math.degrees(math.atan2(dh, run)) for dh, run in zip(changes, lengths)]
        legs.append({"from": start, "to": end, "length_m": round(sum(lengths)),
                     "ref_change_m": b["numeric_ref_m"] - a["numeric_ref_m"],
                     "dem_change_m": sum(changes),
                     "bilinear_change_m": round(b["anchor_bilinear_m"] - a["anchor_bilinear_m"], 2),
                     "sampled_ascent_m": sum(max(0, dz) for dz in changes),
                     "sampled_descent_m": sum(max(0, -dz) for dz in changes),
                     "min_segment_angle_deg": round(min(slopes), 1),
                     "max_segment_angle_deg": round(max(slopes), 1)})
    errors = [abs(r["dem_m"] - r["bilinear_m"]) for r in rows]
    return {
        "method": [
            "以离线 z12 Terrarium 影像像元值复算。双线性取四个相邻中心值，仅用于插值敏感性对照。",
            "差值使用走廊锚点地形减仓内数值字段。约数、区段或无定位节点须对读文字，不可视作精确史实。",
            "营地框为项目示意。统计框内像元中心的最小和最大值，不能证明或排除当年营址。",
            "坡角为相邻走廊样点间的净高差角。像元间距按北纬 28 度估算，影像最高级别按当地瓦片可用性统计。",
            "未作年代、冰雪变化、海拔基准或模型偏差校正。仅供筛查，不构成历史定位或导航建议。"
        ],
        "corridor_sha256": hashlib.sha256(CORRIDOR.read_bytes()).hexdigest(),
        "dem_z12_tiles": {f"12/{x}/{y}": hashlib.sha256(tile_path("dem", ZOOM, x, y).read_bytes()).hexdigest()
                          for x, y in sorted(tiles)},
        "summary": {
            "samples": len(rows), "anchors": len(indices), "interpolated_matches": interpolated,
            "stored_matches": sum(r["stored_m"] == r["dem_m"] for r in rows),
            "mean_abs_bilinear_delta_m": round(statistics.mean(errors), 2),
            "max_abs_bilinear_delta_m": round(max(errors), 2),
            "nominal_m_per_pixel_at_28N": {z: round(spacing(28, z), 2) for z in range(12, 16)},
            "finest_satellite_zoom_samples": dict(Counter(r["finest_satellite_zoom"] for r in rows)),
        },
        "camp_ids": list(CAMP_IDS), "nodes": list(nodes.values()), "legs": legs, "points": rows,
    }


if __name__ == "__main__":
    print(json.dumps(audit(), ensure_ascii=False, indent=2, allow_nan=False))
