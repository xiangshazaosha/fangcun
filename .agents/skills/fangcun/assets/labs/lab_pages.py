"""C52. Compile an interactive page, not a raster of its initial state."""
from html import escape
import json
import unicodedata
from pathlib import Path
from urllib.parse import quote

from stage_core import ROOT, local_path

TYPES = ('camera', 'circuit', 'mirror', 'match', 'layers')


def phrase(item, key, limit):
    s = item.get(key)
    if not isinstance(s, str) or not s.strip() or '\n' in s or '\r' in s:
        raise ValueError(f'lab.{key}: give one nonempty line')
    s = s.strip()
    if sum(0.6 if unicodedata.east_asian_width(c) in ('Na', 'H') else 1 for c in s) > limit:
        raise ValueError(f'lab.{key}: use at most {limit} full-width characters')
    return s


def integer(value, allowed, key):
    if type(value) is not int or value not in allowed:
        raise ValueError(f'lab.{key}: expected an integer in {allowed}')
    return value


def source(images, key, alpha=False):
    if not isinstance(key, str) or key not in images:
        raise ValueError('lab.image: give a registered image ID')
    sample = images[key]
    file = Path(local_path(sample['src']))
    if file.suffix.lower() not in ('.webp', '.png', '.jpg', '.jpeg'):
        raise ValueError('lab.image: use local PNG, JPEG or WebP')
    if not isinstance(sample.get('alt'), str) or not sample['alt'].strip():
        raise ValueError('lab.image.alt: describe the scene')
    if alpha:
        with (ROOT / file).open('rb') as f:
            header = f.read(26)
        if not header.startswith(b'\x89PNG\r\n\x1a\n') or len(header) != 26 or header[25] not in (4, 6):
            raise ValueError('layers.planes: the top two sheets must be PNG with an alpha channel')
    return dict(src=quote(file.as_posix()), alt=sample['alt'].strip())


def sheets(slide, images):
    rows = slide.get('planes')
    if not isinstance(rows, list) or len(rows) != 3 or not all(isinstance(r, dict) for r in rows):
        raise ValueError('layers.planes: use three sheets in back-to-front order')
    result = []
    for i, row in enumerate(rows):
        box = row.get('box', [0, 0, 100, 100])
        if not isinstance(box, list) or len(box) != 4 or not all(
                type(n) in (float, int) and 0 <= n <= 100 for n in box):
            raise ValueError('layers.box: use [left%, top%, width%, height%]')
        left, top, width, height = box
        if min(width, height) < 10 or left + width > 100 or top + height > 100:
            raise ValueError('layers.box: use at least 10% per side and keep sheets within the frame')
        if i == 0 and box != [0, 0, 100, 100]:
            raise ValueError('layers.box: the back plate must be full size')
        result.append(dict(name=phrase(row, 'name', 5), note=phrase(row, 'note', 38),
                           box=box, **source(images, row.get('image'), alpha=i > 0)))
    for key in ('name', 'src'):
        if len({p[key] for p in result}) != 3:
            raise ValueError('layers.planes: give three distinct names and image IDs')
    return dict(planes=result, goal=phrase(slide, 'goal', 36), conclusion=phrase(slide, 'conclusion', 38))


def options(slide, images):
    kind = slide.get('lab')
    if kind == 'camera':
        stop = slide.get('targetStop', 8)
        if type(stop) not in (int, float) or stop not in (4, 5.6, 8, 11, 16):
            raise ValueError('lab.targetStop: choose 4, 5.6, 8, 11 or 16')
        return dict(targetStop=stop)
    if kind == 'circuit':
        return dict(resistance=integer(slide.get('resistance', 12), range(10, 101), 'resistance'),
                    startVolts=integer(slide.get('startVolts', 3), range(1, 10), 'startVolts'),
                    targetVolts=integer(slide.get('targetVolts', 6), range(1, 10), 'targetVolts'))
    if kind == 'mirror':
        targets = slide.get('targets', [54, 122, 88])
        if not isinstance(targets, list) or not 1 <= len(targets) <= 4:
            raise ValueError('lab.targets: give 1–4 outgoing angles')
        for i, angle in enumerate(targets):
            integer(angle, range(20, 161, 2), 'targets')
            if any(abs(angle - prev) < 16 for prev in targets[:i]):
                raise ValueError('lab.targets: separate targets by at least 16 degrees')
        return dict(targets=targets)
    if kind == 'match':
        rows = slide.get('pairs')
        if not isinstance(rows, list) or not 3 <= len(rows) <= 4 or not all(isinstance(o, dict) for o in rows):
            raise ValueError('lab.pairs: use 3 or 4 pairs with left, right and note')
        pairs = [dict(left=phrase(row, 'left', 7), right=phrase(row, 'right', 8),
                      note=phrase(row, 'note', 38)) for row in rows]
        for side in ('left', 'right'):
            if len({row[side] for row in pairs}) != len(rows):
                raise ValueError(f'lab.pairs: use unique {side} labels')
        return dict(pairs=pairs, conclusion=phrase(slide, 'conclusion', 38))
    if kind == 'layers':
        return sheets(slide, images)
    raise ValueError('lab: use ' + ', '.join(TYPES))


def compile_lab(slide, images):
    title = escape(phrase(slide, 'title', 7))
    params = options(slide, images)
    kind = slide['lab']  # validated above, never a client path or HTML
    if slide.get('image'):
        if kind != 'camera':
            raise ValueError('lab.image: only a camera exposure study accepts an image')
        params['sample'] = source(images, slide['image'])
    data = escape(json.dumps(params, ensure_ascii=False))
    return (f'<h2 class="page-title" data-move="title">{title}</h2>'
            f'<div class="lab-board" data-interactive data-lab="{kind}" data-options="{data}" '
            f'role="group" aria-label="{title}">'
            '<noscript>请开启浏览器脚本以操作实验。</noscript></div>')


def resources(kinds, read):
    ordered = [kind for kind in TYPES if kind in kinds]
    scripts = ['modules/lab.js']
    if 'camera' in ordered:
        scripts += ['vendor/three.classic.js', 'modules/camera-model.js', 'modules/meter.js']
    if 'match' in ordered or 'circuit' in ordered:
        scripts.append('modules/cables.js')
    scripts += ['modules/' + kind + '.js' for kind in ordered]
    for path in scripts:
        local_path(path)
    css = '\n'.join(read('modules/' + name + '.css') for name in ['lab', *ordered])
    return css, ''.join(f'<script src="./{file}"></script>' for file in scripts)
