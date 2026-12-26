"""C51/C57: try a real interaction first, then compare styles locally. No cloud or editor service."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import time

SKILL = Path(__file__).resolve().parents[1]
ASSETS = SKILL / 'assets'
LABELS = dict(cover='封面', chapter='章节', cards='提纲', plate='讲图',
              process='步骤', chart='数据', judgement='判断', closing='收束', lab='实验')


def read(file):
    return json.loads(file.read_text(encoding='utf-8-sig'))


def sample(folder, style, args, labs, workshop=False):
    target = folder / ('workshop' if workshop else style)
    command = [sys.executable, '-B', str(SKILL / 'scripts/new_deck.py'), '--style', style, '--output', str(target)]
    if workshop:
        command.extend(['--lab', *(k for k in labs if k != 'layers' or not args.art)])
    for key in ('config', 'manuscript', 'art'):
        val = getattr(args, key)
        if val:
            command.extend(['--' + key, str(val)])
    # Compare presentation pages; a separate WebGL opener would block a file:// preview.
    if args.config and read(args.config).get('homepage') == 'particles':
        command.extend(['--homepage', 'cover'])
    subprocess.run(command, check=True, stdout=subprocess.DEVNULL)
    config, profile = read(target / 'deck.json'), read(target / 'profile.json')
    slides = [s for s in config['slides'] if s['type'] != 'prologue'
              and not (config.get('homepage') == 'none' and s['type'] == 'cover')]
    pages = []
    for s in slides:
        kind = s['type']
        mode = 'settle' if kind == 'lab' else profile['motion'][kind]
        page = dict(kind=kind, label=LABELS[kind], preset=s.get('motion', config.get('motion', mode)))
        if kind == 'lab':
            page.update(lab=s['lab'], label=labs[s['lab']]['name'])
        if kind == 'plate' and any('target' in p for p in s.get('points', [])):
            page['hunt'] = True
        pages.append(page)
    if workshop:
        data = dict(id='workshop', name='互动工坊', pages=pages)
        if not args.art:
            data['meterPrompt'] = (ASSETS / 'labs/meter-prompt.txt').read_text(encoding='utf-8').strip()
            data['layerPrompts'] = read(ASSETS / 'labs/layer-prompts.json')
        return data
    # The shell does not need client copy, file locations or a transcript.
    thumbnail = next((config['images'][s['image']]['src'] for s in slides if s.get('image')), None)
    if not args.config and not args.art:
        profile['prompts'] = read(ASSETS / 'styles' / style / 'art-prompts.json')
    return {**profile, 'pages': pages, 'thumbnail': thumbnail}


def main():
    registry = read(SKILL / 'references/styles/registry.json')
    available = [s['id'] for s in registry['styles'] if s.get('engine') == 'studio']
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--styles', nargs='+', choices=available, default=available)
    parser.add_argument('--config', type=Path, help='Apply the same local content to every selected style')
    parser.add_argument('--manuscript', type=Path)
    parser.add_argument('--art', choices=['none'])
    parser.add_argument('--no-labs', action='store_true', help='Skip the separate hands-on sample room.')
    args = parser.parse_args()
    if len(set(args.styles)) != len(args.styles):
        parser.error('Choose each Studio style only once.')
    if args.manuscript and not args.config:
        parser.error('Use --manuscript only with an independent --config.')
    output = args.output.resolve()
    if output.exists():
        parser.error('Output exists; choose a fresh path.')
    output.parent.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory(dir=output.parent) as work:
        draft = Path(work) / 'atlas'
        shutil.copytree(ASSETS / 'atlas', draft)
        try:
            labs = read(ASSETS / 'labs/recipes.json')
            entries = [sample(draft, style, args, labs) for style in args.styles]
            # Never add the specimen deck, scenarios or unselected prompts to a client gallery.
            workshop = not args.config and not args.no_labs and 'signal' in args.styles
            payload = dict(entries=entries, recipes=read(ASSETS / 'studio/recipes.json'))
            if workshop:
                payload['workshop'] = sample(draft, 'signal', args, labs, workshop=True)
            wanted = {p.get('lab') for entry in entries for p in entry['pages']}
            if workshop:
                wanted.update(p['lab'] for p in payload['workshop']['pages'])
            payload['labs'] = {k: v for k, v in labs.items() if k in wanted}
        except (subprocess.CalledProcessError, OSError, ValueError) as error:
            parser.error(f'Gallery build failed: {error}')
        data = json.dumps(payload, ensure_ascii=False, indent=2)
        (draft / 'catalog.js').write_text('window.FangcunAtlas = ' + data + ';\n', encoding='utf-8')
        for name in ('LICENSE', 'NOTICE', 'scripts/serve.py'):
            shutil.copy2(SKILL / name, draft / Path(name).name)
        shutil.copy2(ASSETS / 'brand/fangcun-logo.svg', draft / 'mark.svg')
        # Source links work without a network; the font and its OFL travel with every style.
        for delay in (0, .15, .4, .8):
            if delay:
                time.sleep(delay)
            if output.exists() or output.is_symlink():
                parser.error('Output exists; nothing overwritten.')
            try:
                draft.rename(output)
                break
            except PermissionError:
                if sys.platform != 'win32' or delay == .8:
                    parser.error('Cannot move the completed gallery. Choose a fresh local path.')
    print(output / 'index.html')


if __name__ == '__main__':
    main()
