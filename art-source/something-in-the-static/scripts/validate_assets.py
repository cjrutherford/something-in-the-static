#!/usr/bin/env python3
"""Minimal self-contained kit validation; no external dependencies."""
import json, struct, re, sys
from pathlib import Path
base=Path(__file__).resolve().parents[1]
errors=[]
def check(c,m):
 if not c: errors.append(m)
def png_size(path):
 with path.open('rb') as f:
  h=f.read(24)
 assert h[:8]==b'\x89PNG\r\n\x1a\n'
 return struct.unpack('>II',h[16:24])
cat=json.loads((base/'templates/icon-catalog.json').read_text())
for it in cat['icons']:
 name=it['name'];family=it['family']; svg=base/it['sourceSvg']
 check(svg.exists(),f'missing master {svg}')
 if svg.exists():check('viewBox="0 0 100 100"' in svg.read_text(),f'invalid viewbox {svg}')
 for variant in ['light','dark']:
  check((base/f'assets/icons/svg/{family}/{name}-{variant}.svg').exists(),f'missing {name}-{variant}')
 for size in [16,24,32,48,64,128,256,512]:
  p=base/f'assets/icons/png/{family}/{name}-{size}.png'
  check(p.exists(),f'missing png {p}')
  if p.exists():
   try:check(png_size(p)==(size,size),f'wrong dimensions {p}')
   except Exception as e:errors.append(f'invalid png {p}: {e}')
p=base/'assets/sprites/examples/driftfall-egg-idle-32.png'
check(png_size(p)==(32,32),'example sprite must be native 32x32')
m=json.loads((base/'assets/sprites/examples/driftfall-egg-idle-32.json').read_text())
check(m.get('pixelInterpolation')=='nearest','sprite must use nearest interpolation')
for frame in m['frames']:
 check(frame['x']>=0 and frame['y']>=0 and frame['x']+frame['width']<=32 and frame['y']+frame['height']<=32,'frame outside sprite')
 check(frame['durationMs']>0,'invalid duration')
print(f"Verified {len(cat['icons'])} icon masters, {len(cat['icons'])*8} raster exports, and sample sprite")
if errors:
 print('FAIL:',*errors,sep='\n - ');sys.exit(1)
print('PASS')
