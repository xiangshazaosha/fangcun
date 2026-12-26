"""C52–60. Explicit labs only. No remote model, renderer install or implicit topic sample."""
from pathlib import Path
import hashlib
import json
import re
import shutil

ASSETS = Path(__file__).resolve().parents[1] / 'assets'
LABS = ASSETS / 'labs'
TYPES = ('camera', 'circuit', 'mirror', 'match', 'layers')
VENDOR = ASSETS / 'styles/ocean/vendor'
THREE = {
    'three.core.min.js': '61ba0df005b05991361d040d8ff670e1aadfd0ce7aeebd1fdb0725957a8957de',
    'three.module.min.js': 'e2b5ee6bccd38fd6d8a2428546b83c5f2426d84b152ef82be8055556e3b40eb6',
}


def samples(kinds):
    doc = json.loads((LABS / 'collection.json').read_text(encoding='utf-8'))
    lookup = {s['lab']: s for s in doc['slides']}
    doc['slides'] = [lookup[k] for k in kinds]
    for n, slide in enumerate(doc['slides'], start=1):
        slide['eyebrow'] = f'{n:02}' + slide['eyebrow'][2:]
    if len(kinds) == 1:
        doc['title'] = doc['slides'][0]['title']
    return doc


def classic_three(output):
    """Export the two pinned MIT modules as one local classic script for file://.

    Only transform import/export lists; leave license comments and renderer internals intact.
    Not an ESM transpiler: refuse a different upstream instead of silently guessing its syntax.
    """
    def names(block, importing=False):
        out = []
        for item in block.split(','):
            left, _, alias = item.partition(' as ')
            if not re.fullmatch(r'[\w$]+', left) or (alias and not re.fullmatch(r'[\w$]+', alias)):
                raise ValueError('C53: unexpected Three.js symbol')
            if not alias:
                out.append(left)
            else:
                out.append(left + ':' + alias if importing else alias + ':' + left)
        return '{' + ','.join(out) + '}'

    def pinned(name):
        body = (VENDOR / name).read_text(encoding='utf-8')
        if hashlib.sha256(body.encode()).hexdigest() != THREE[name]:
            raise ValueError(f'C53: review changed Three.js source: {name}')
        body, exports = body.strip().rsplit('export{', 1)
        return body + '\nreturn ' + names(exports.removesuffix('};')) + ';\n'

    core = pinned('three.core.min.js')
    renderer = pinned('three.module.min.js')
    renderer, count = re.subn(r'import\{([^}]+)\}from"\./three.core.min.js";'
                              r'export\{[^}]+\}from"\./three.core.min.js";',
                              lambda m: 'const ' + names(m[1], True) + '=__core;\n', renderer)
    if count != 1:
        raise ValueError('C53: unexpected Three.js import/re-export')
    (output / 'vendor').mkdir(exist_ok=True)
    shutil.copy2(VENDOR / 'THREE-LICENSE.txt', output / 'vendor/THREE-LICENSE.txt')
    (output / 'vendor/three.classic.js').write_text(
        '/* Three.js, MIT. Local module adapter C53; see THREE-LICENSE.txt. */\n'
        'window.FangcunThree=(()=>{"use strict";\nconst __core=(()=>{\n' + core +
        '})();\nconst __webgl=(()=>{\n' + renderer +
        '})();\nreturn Object.assign(__core,__webgl);\n})();\n', encoding='utf-8')


def pack_labs(output, slides):
    selected = {s.get('lab') for s in slides if s['type'] == 'lab' and isinstance(s.get('lab'), str)}
    if not selected or selected - set(TYPES):
        raise ValueError('lab: choose ' + ', '.join(TYPES))
    dest = output / 'modules'
    dest.mkdir(exist_ok=True)
    shutil.copy2(LABS / 'lab_pages.py', output / 'lab_pages.py')
    for name in selected | {'lab'}:
        for ext in ('js', 'css'):
            shutil.copy2(LABS / (name + '.' + ext), dest)
    if selected & {'circuit', 'match'}:
        shutil.copy2(LABS / 'cables.js', dest)
    if 'camera' in selected:
        classic_three(output)
        shutil.copy2(LABS / 'camera-model.js', dest)
        shutil.copy2(LABS / 'meter.js', dest)
