"""Independent terrain diagnostic, never a camp or route estimator. Python 3 + Pillow.
Definitions, references for modern search windows and caveats in route-research.md.
"""
import heapq
import json
import math
from pathlib import Path
from functools import lru_cache
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
# Modern feature search seeds, separate from both the old geometry and the 1960 text.
NORTH_PEAK = (86.91519, 28.02433)
EVEREST = (86.9252, 27.9881)
REFERENCE_COL = (86.92337, 28.01616)


def pixel(lon, lat, z):
    n = 256 * 2**z
    return (int((lon + 180) / 360 * n),
            int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n))


def center(x, y, z):
    n = 256 * 2**z
    return ((x+.5)*360/n-180, math.degrees(math.atan(math.sinh(math.pi*(1-2*(y+.5)/n)))))


def separation(a, b):
    dx = (a[0]-b[0])*math.cos(math.radians((a[1]+b[1])/2))
    return round(111195 * math.hypot(dx, a[1]-b[1]))


@lru_cache(maxsize=20)
def tile(z, i, j):
    with Image.open(ROOT / f'public/tiles/dem/{z}/{i}/{j}.png') as image:
        if image.size != (256, 256) or image.mode != 'RGB':
            raise ValueError('Unexpected terrain tile')
        return image.copy()


def height(x, y, z):
    r, g, b = tile(z, x//256, y//256).getpixel((x%256, y%256))
    return r*256+g+b/256-32768


def saddle(z, neighbors, padding, old):
    # Flood the terrain downwards from the northern summit. At first contact
    # with Everest the limiting pixel on this maximin connection is a saddle
    # candidate. There is no test against a historical height in this search.
    a, b = pixel(*NORTH_PEAK,z), pixel(*EVEREST,z)
    x0, y0 = pixel(NORTH_PEAK[0]-padding,NORTH_PEAK[1]+padding,z)
    x1, y1 = pixel(EVEREST[0]+padding,EVEREST[1]-padding,z)
    directions = [(0,-1),(1,0),(0,1),(-1,0)]
    if neighbors == 8:
        directions += [(1,1),(-1,1),(1,-1),(-1,-1)]
    bag = [(-height(*a,z), a, a)]
    done = set()
    while bag:
        score, cell, low = heapq.heappop(bag)
        if cell in done:
            continue
        done.add(cell)
        if cell == b:
            if low in (a,b) or low[0] in (x0,x1) or low[1] in (y0,y1):
                raise ValueError('Endpoint or boundary minimum. No saddle established.')
            pt = center(*low,z)
            return dict(zoom=z, neighbors=neighbors, padding_deg=padding,
                        limiting_pixel=low, pixel_center=[round(c,6) for c in pt],
                        terrain_m=-score, distance_to_legacy_m=separation(pt,old),
                        distance_to_modern_label_m=separation(pt,REFERENCE_COL))
        for dx,dy in directions:
            x,y = cell[0]+dx,cell[1]+dy
            if (x,y) in done or not (x0<=x<=x1 and y0<=y<=y1):
                continue
            nxt = -height(x,y,z)
            heapq.heappush(bag,(max(score,nxt),(x,y),(x,y) if nxt>score else low))
    raise ValueError('disconnected')


if __name__ == '__main__':
    raw = json.loads((ROOT / 'src/data/corridor-dem.json').read_text(encoding='utf8'))
    p = raw['points'][raw['anchorIndices']['c4_north_col']]
    old = (p['lon'], p['lat'])
    trials = [saddle(z,n,w,old) for z in (12,11) for n in (4,8) for w in (.012,.032)]
    print(json.dumps(dict(note='Modern raster sensitivity only. No historical position or error radius.',
                          camp_geometry=None, legacy=old, trials=trials), indent=2))
