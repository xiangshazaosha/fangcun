"""C47: export the common fixed stage and exactly one Studio skin into a standalone deck."""
import hashlib
import json
from pathlib import Path
import re
import shutil

ASSETS = Path(__file__).resolve().parents[1] / 'assets'
STAGE = ASSETS / 'styles/ocean'
# Stop and review the adapter if the original source changes. Do not rewrite the old style.
BASELINE = {
    'template.html': '5a319029d1dd01e26650014e47752b2a39aa1051b247c00625a3ead533f13d99',
    'deck.js': 'e74d103270fc20b6a29098d9548b1880cd9c5d1bb906be5a64d122fe0f06466c',
    'build_deck.py': 'd95968a9eddcc154eff1f82b0d2fe191a44140f533a5ddfd22b4860aefd68081',
    'theme.css': '3d4d5d75ae09832ef34c5e2b565942a7c34c0763f5b82632a820c31a8020211c',
}
IMAGE_TYPES = {'.png', '.webp', '.jpg', '.jpeg'}


def prepare_studio(config, base, relative_file, art):
    """No fallback to sample art for real briefs. Never copy the surrounding directory."""
    if config.get('model', 'none') != 'none' or config.get('background', 'none') not in ('none', 'video'):
        raise ValueError('Studio: use none or a cover video with poster. Use ocean for waves or a carrier.')
    homepage = config.setdefault('homepage', 'cover')
    if not isinstance(config.get('slides'), list) or not config['slides']:
        raise ValueError('Studio needs a nonempty slides array')
    if config.get('background') == 'video':
        if homepage == 'none' or sum(s['type'] == 'cover' for s in config['slides']) != 1:
            raise ValueError('Studio video requires exactly one visible cover.')
    for key, allowed in [('logo', IMAGE_TYPES | {'.svg'}), ('poster', IMAGE_TYPES), ('video', {'.mp4', '.webm'})]:
        if key != 'logo' and config.get('background') != 'video':
            continue
        if config.get(key) and Path(config[key]).suffix.lower() not in allowed:
            raise ValueError(f'Unsupported Studio {key} file')
    if homepage == 'particles' and not any(s['type'] == 'prologue' for s in config['slides']):
        config['slides'].insert(0, dict(type='prologue', title=config['title']))
    if homepage == 'particles' and ([s['type'] for s in config['slides']].count('prologue') != 1
                                    or config['slides'][0]['type'] != 'prologue' or len(config['slides']) < 2):
        raise ValueError('Use one prologue followed by at least one page.')
    supplied = config.pop('images', {})
    images, files = {}, []
    slots = []
    for slide in config['slides']:
        camera = slide['type'] == 'lab' and slide.get('lab') == 'camera'
        if slide.get('image') and not camera and slide['type'] not in ('cover', 'plate', 'closing'):
            raise ValueError('Use image on cover, plate, closing, camera or a process item')
        slots.append(slide)
        if slide['type'] == 'process':
            slots.extend(slide.get('items', []))
        if slide['type'] == 'lab' and slide.get('lab') == 'layers':
            if art == 'none':
                raise ValueError('layers requires its three local planes. Do not combine with --art none.')
            planes = slide.get('planes')
            if not isinstance(planes, list) or len(planes) != 3 or not all(
                    isinstance(row, dict) and row.get('image') for row in planes):
                raise ValueError('layers.planes: use three objects, each naming an image')
            slots.extend(planes)
    for slide in slots:
        key = slide.get('image')
        if art == 'none' or (slide.get('type') == 'cover' and
                             (homepage == 'none' or config.get('background') == 'video')):
            slide.pop('image', None)
            slide.pop('points', None)
            continue
        if key is None:
            continue
        if not isinstance(key, str) or not re.fullmatch('[a-z][a-z0-9_-]{0,47}', key) or key not in supplied:
            raise ValueError('image: provide a matching lowercase ID in images')
        if key in images:
            continue
        local, _ = relative_file(base, supplied[key]['src'])
        suffix = local.suffix.lower()
        if suffix not in IMAGE_TYPES:
            raise ValueError('images: use local PNG, JPEG or WebP')
        with local.open('rb') as f:
            header = f.read(12)
        signature = {'.png': b'\x89PNG\r\n\x1a\n', '.jpg': b'\xff\xd8\xff', '.jpeg': b'\xff\xd8\xff', '.webp': b'RIFF'}
        if not header.startswith(signature[suffix]) or (suffix == '.webp' and header[8:] != b'WEBP'):
            raise ValueError(f'images.{key} does not match its file format')
        dest = Path('art') / (key + suffix)
        images[key] = dict(src=dest.as_posix(), alt=supplied[key]['alt'], focus=supplied[key].get('focus', [50, 50]))
        files.append((local, dest))
    if images:
        config['images'] = images
    return files


def checked(name):
    body = (STAGE / name).read_text(encoding='utf-8')
    if hashlib.sha256(body.encode()).hexdigest() != BASELINE[name]:
        raise ValueError(f'C47: review the changed stage adapter source: {name}')
    return body


def replace_one(source, before, after):
    if source.count(before) != 1:
        raise ValueError('C47: ambiguous adapter boundary: ' + before)
    return source.replace(before, after)


def pack_studio(source, output, config):
    output.mkdir()
    for name in ('base.css', 'build_deck.py', 'motifs.py', 'motion.js', 'recipes.json',
                 'inspect.js', 'inspect.css', 'ASSETS.md'):
        shutil.copy2(ASSETS / 'studio' / name, output / name)
    for name in ('profile.json', 'skin.css'):
        shutil.copy2(source / name, output / name)
    for name in ('viewport-base.css', 'THIRD-PARTY-NOTICES.txt'):
        shutil.copy2(STAGE / name, output / name)
    if config.get('logo', 'brand/fangcun-logo.svg') == 'brand/fangcun-logo.svg':
        (output / 'brand').mkdir()
        shutil.copy2(STAGE / 'brand/fangcun-logo.svg', output / 'brand/fangcun-logo.svg')
    shutil.copytree(STAGE / 'fonts', output / 'fonts')
    profile = json.loads((source / 'profile.json').read_text(encoding='utf-8'))
    faces = ['BarlowCondensed-ExtraBold.ttf', 'BarlowCondensed-OFL.txt']
    if profile['serif']:
        faces.extend(['NotoSerifSC.ttf', 'NotoSerifSC-OFL.txt'])
    for name in faces:
        shutil.copy2(ASSETS / 'studio-fonts' / name, output / 'fonts' / name)
    if config['homepage'] == 'particles':
        shutil.copytree(STAGE / 'media/particles', output / 'media/particles')
        shutil.copytree(STAGE / 'vendor', output / 'vendor')
    labs = any(s['type'] == 'lab' for s in config['slides'])
    if labs:
        from lab_pack import pack_labs
        pack_labs(output, config['slides'])

    # Core text/path helpers and evidence-checked judgement compiler; no ocean sample data.
    helpers = checked('build_deck.py')
    helpers = helpers[helpers.index('from pathlib import Path'):helpers.index('def build(manuscript=None):')]
    (output / 'stage_core.py').write_text(helpers.rstrip() + '\n', encoding='utf-8')
    css = checked('theme.css')
    (output / 'controls.css').write_text(css[css.index('/* C44:'):], encoding='utf-8')

    # Standalone local-file playback: no ES module fetch on non-WebGL decks.
    js = replace_one(checked('deck.js'), "import {installCarrier} from './modules/carrier.js';", '')
    js = replace_one(js, "const carrier=slides.some(s=>s.classList.contains('carrier-slide'))?installCarrier(slides,getSlide):null;",
                     'const carrier=null;')
    if labs:
        # Like judgement, move (never clone) the live experiment to the reading dialog.
        for scope in ('s', 'readerBody'):
            js = replace_one(js, scope + ".querySelector('.judge-board')",
                             scope + ".querySelector('.judge-board,.lab-board')")
        js = replace_one(js, "readPage.textContent=s.classList",
                         "readPage.textContent=s.matches('.lab')?'放大操作':s.classList")
        js = replace_one(js, "reader.open||getSlide().classList.contains('judgement')",
                         "reader.open||getSlide().matches('.judgement,.lab')")
        js = replace_one(js, "'.judge-board,.deck-controls'", "'.judge-board,.lab-board,.deck-controls'")
        js = replace_one(js, "e.ctrlKey||e.target.closest(controls)",
                         "e.ctrlKey||getSlide().matches('.lab')||e.target.closest(controls)")
    (output / 'deck.js').write_text('(() => {\n' + js + '\n})();\n', encoding='utf-8')
    html = replace_one(checked('template.html'), '<script type="module" src="./deck.js"></script>',
                       '<script src="./deck.js"></script><script src="./motion.js"></script>')
    html = replace_one(html, 'id="readerTitle" tabindex="-1" autofocus', 'id="readerTitle" tabindex="-1"')
    html = replace_one(html, '<button id="back">', '''<button id="contents" aria-haspopup="dialog">目录</button>
  <button id="back">''')
    html = replace_one(html, '</nav>', '''  <button id="replay">重播动效</button>
  <button id="calm" aria-pressed="false">减弱动效</button>
</nav>
<dialog id="menu" data-interactive aria-labelledby="menuTitle">
  <header><h2 id="menuTitle">跳到哪一页？</h2><button id="dismiss">关闭</button></header>
  <div id="chapters"></div>
</dialog>''')
    (output / 'template.html').write_text(html, encoding='utf-8')
