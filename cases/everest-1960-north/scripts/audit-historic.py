"""Read-only checks of the RGS Map II scan and two local XYZ derivatives.

Run with Python 3.10+, Pillow (WebP support) and NumPy, e.g.
    python scripts/audit-historic.py

Output is JSON. All coordinates are used solely as sampling windows.
Registration accuracy requires independent, identifiable ground checkpoints.
Do not copy these image offsets to any route, place or expedition.
"""
import hashlib
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
MAPS = ROOT / 'public/maps'
SCAN = MAPS / 'rgs-1922-everest-north.jpg'
# Manual readings of the top 86°45'–87°05' and left 28°10'–27°55' frame ticks
# on this particular scan. Zero-based pixel centres. This is not a GCP set.
SCAN_HASH = '5e302b565651e22e477bc8580e7898b0a9b333a8bdae1d6c8dc435eda238b942'
TICKS_X = (383, 1066, 1742, 2417, 3093)
TICKS_Y = (190, 948, 1705, 2470)
TILE, Z = 256, 14
SIDE = TILE * 2**Z
CIRCUMFERENCE = 2 * math.pi * 6378137
SEARCH = 154  # ±pixels, for a translation-only check at z14


def ground_spacing(lat):
    return CIRCUMFERENCE * math.cos(math.radians(lat)) / SIDE


def scan_info():
    sha = hashlib.sha256(SCAN.read_bytes()).hexdigest()
    if sha != SCAN_HASH:
        raise ValueError("Scan changed. Recheck scale ticks before reusing the readings.")
    with Image.open(SCAN) as image:
        width, height = image.size
    # Approximate, using spherical scale at 28°N. Not a terrain slope distance.
    m_per_degree = CIRCUMFERENCE / 360
    horizontal = m_per_degree * math.cos(math.radians(28)) / 3 / (TICKS_X[-1] - TICKS_X[0])
    vertical = m_per_degree / 4 / (TICKS_Y[-1] - TICKS_Y[0])
    return {
        'sha256': sha, 'scan_px': [width, height],
        'approx_scan_m_per_px_xy': [round(horizontal, 2), round(vertical, 2)],
        'z14_m_per_px_at_28N': round(ground_spacing(28), 2),
        'approx_z14_upsampling_xy': [round(s / ground_spacing(28), 2) for s in (horizontal, vertical)],
    }


def tile_paths(kind, zoom):
    folder = MAPS / f'rgs1922-{kind}-tiles' / str(zoom)
    return {(int(path.parent.name), int(path.stem)): path for path in folder.glob('*/*.webp')}


def tile_pairs():
    for zoom in range(10, Z+1):
        linear = tile_paths('linear', zoom)
        tps = tile_paths('tps', zoom)
        if not linear or not tps:
            raise ValueError(f'Empty layer at z{zoom}')
        common = linear.keys() & tps.keys()
        yield {
            'z': zoom, 'linear': len(linear), 'tps': len(tps), 'common_xyz': len(common),
            'byte_identical': sum(linear[k].read_bytes() == tps[k].read_bytes() for k in common),
            'only_linear_xy': sorted(linear.keys() - common),
            'only_tps_xy': sorted(tps.keys() - common),
        }


def window(paths, x, y, radius):
    """Extract only the tiles needed for a square in global XYZ pixel space."""
    out = Image.new('RGBA', (radius * 2 + 1,) * 2)
    for i in range((x-radius)//TILE, (x+radius)//TILE + 1):
        for j in range((y-radius)//TILE, (y+radius)//TILE + 1):
            if (i, j) not in paths:
                continue
            with Image.open(paths[i, j]) as tile:
                if tile.size != (TILE, TILE):
                    raise ValueError(f'Unexpected size in {paths[i, j]}')
                out.paste(tile.convert('RGBA'), (i*TILE-x+radius, j*TILE-y+radius))
    return out


def grid_check():
    """Read four visible end ticks on the z14 linear frame, not terrain points.

    Check the printed degrees against the *same numeric degrees* in XYZ, without
    assuming that the historical datum was WGS84. If the layer is rebuilt, pick
    new search centres by inspecting its frame before interpreting this test.
    """
    paths = tile_paths('linear', Z)
    x0, y0 = 12138*TILE, 6854*TILE
    # (axis, printed value in degrees, x, y), all relative to that tile origin.
    for axis, value, dx, dy in [('lon', 86+45/60, 498, 117), ('lon', 87+5/60, 4415, 117),
                                ('lat', 28+10/60, 135, 199), ('lat', 27+55/60, 135, 3631)]:
        patch = np.asarray(window(paths, x0+dx, y0+dy, 8).convert('L'))
        along = patch if axis == 'lon' else patch.T
        ink = np.flatnonzero((along[1:15, :] < 155).sum(axis=0) >= 11)
        row = {'axis': axis, 'printed_degrees': round(value, 6)}
        if len(ink) not in (2, 3, 4) or ink[-1] - ink[0] != len(ink)-1:
            yield {**row, 'status': 'recheck_frame'}
            continue
        if axis == 'lon':
            expected = (180+value) / 360 * SIDE - x0
            centre = dx
        else:
            expected = (1 - math.asinh(math.tan(math.radians(value))) / math.pi) / 2 * SIDE - y0
            centre = dy
        observed = float(centre - 8 + ink.mean() + .5)
        yield {**row, 'observed_px': observed, 'nominal_px': round(expected, 2),
               'difference_px': round(observed-expected, 2)}


def match(template, target):
    """Zero-mean normalized cross-correlation, all full-overlap translations."""
    n = template.shape[0]

    def sums(a):
        integral = np.pad(a, ((1, 0), (1, 0))).cumsum(0).cumsum(1)
        return integral[n:, n:] - integral[:-n, n:] - integral[n:, :-n] + integral[:-n, :-n]

    kernel = template - template.mean()
    energy = np.maximum(sums(target**2) - sums(target)**2 / template.size, 0)
    norm = np.sqrt(energy * np.sum(kernel**2))
    spec = np.fft.rfft2(target) * np.fft.rfft2(kernel, s=target.shape, axes=(0, 1)).conj()
    raw = np.fft.irfft2(spec, s=target.shape, axes=(0, 1))[:norm.shape[0], :norm.shape[1]]
    scores = np.divide(raw, norm, out=np.zeros_like(raw), where=norm > 0)
    y, x = np.unravel_index(np.argmax(scores), scores.shape)
    best = float(scores[y, x])
    scores[max(0, y-7):y+8, max(0, x-7):x+8] = 0
    return (int(x)-SEARCH, int(y)-SEARCH), best, best - float(scores.max())


def displacement(linear, tps, x, y, lat):
    # Both directions and two patch sizes must agree. This screens out texture
    # ambiguities, not systematic bias. No metres are inferred for rejected pairs.
    estimates = []
    for r in (15, 24):
        def measure(a, b, cx, cy):
            patch = window(a, cx, cy, r)
            area = window(b, cx, cy, r+SEARCH)
            if min(patch.getextrema()[3][0], area.getextrema()[3][0]) < 255:
                return None
            return match(np.asarray(patch.convert('L'), float), np.asarray(area.convert('L'), float))

        forward = measure(linear, tps, x, y)
        if not forward:
            return {'status': 'outside_or_transparent'}
        (dx, dy), peak, margin = forward
        reverse = measure(tps, linear, x+dx, y+dy)
        if not reverse:
            return {'status': 'outside_or_transparent'}
        (u, v), back_peak, back_margin = reverse
        if (max(abs(dx), abs(dy)) >= SEARCH or min(peak, back_peak) < .65
                or min(margin, back_margin) < .12 or max(abs(dx+u), abs(dy+v)) > 1):
            return {'status': 'inconclusive'}
        estimates.append((dx, dy, round(peak, 3)))
    dx, dy, _ = estimates[-1]
    if max(abs(dx-estimates[0][0]), abs(dy-estimates[0][1])) > 2:
        return {'status': 'inconclusive'}
    return {'status': 'pattern_match', 'dx_dy_px_zncc_31_49': estimates,
            'approx_shift_m': round(math.hypot(dx, dy) * ground_spacing(lat))}


def inspect_anchors():
    corridor = json.loads((ROOT / 'src/data/corridor-dem.json').read_text(encoding='utf8'))
    layers = [tile_paths(kind, Z) for kind in ('linear', 'tps')]
    for key, index in corridor['anchorIndices'].items():
        point = corridor['points'][index]
        lat = point['lat']
        x = math.floor((180 + point['lon']) / 360 * SIDE)
        y = math.floor((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * SIDE)
        alpha = [window(layer, x, y, 0).getpixel((0, 0))[3] for layer in layers]
        yield {'anchor': key, 'alpha_linear_tps': alpha,
               **displacement(*layers, x, y, lat)}


if __name__ == '__main__':
    print(json.dumps({
        'note': 'Image shifts from linear to TPS, +x east and +y south. Not ground error or route corrections.',
        'ground_accuracy_m': None,
        'source': scan_info(), 'layers': list(tile_pairs()),
        'linear_z14_printed_ticks_vs_nominal_xyz_no_datum_transform': list(grid_check()),
        'z14_windows': list(inspect_anchors()),
    }, indent=2))
