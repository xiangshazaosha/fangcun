"""Validate portable references, source hashes and Git publication boundaries."""
from pathlib import Path
import hashlib
import json
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / '.agents/skills/fangcun'


def studio_checks(registry, problems):
    """A shared source closure plus one evidence record per skin, not copies of the engine."""
    records = SKILL / 'references/extractions'

    def verify(identifier):
        filename = records / f'{identifier}-v1.json'
        if not filename.is_file():
            problems.append('Missing Studio evidence: ' + identifier)
            return {}
        record = json.loads(filename.read_text(encoding='utf-8'))
        if record.get('id') != identifier or not record.get('files'):
            problems.append('Invalid Studio evidence: ' + identifier)
        for name, fingerprint in record.get('files', {}).items():
            file = SKILL / name
            if not file.resolve().is_relative_to(SKILL) or not file.is_file():
                problems.append('Missing Studio source: ' + name)
            elif hashlib.sha256(file.read_bytes()).hexdigest() != fingerprint:
                problems.append('Studio source changed; review evidence: ' + name)
        return record

    shared = verify('studio')
    for folder in ('studio', 'atlas', 'studio-fonts', 'labs'):
        for file in (SKILL / 'assets' / folder).glob('*'):
            if file.is_file() and file.relative_to(SKILL).as_posix() not in shared.get('files', {}):
                problems.append('Unrecorded Studio source: ' + file.name)
    recipes = json.loads((SKILL / 'assets/studio/recipes.json').read_text(encoding='utf-8'))
    for name, recipe in recipes.items():
        if not recipe.get('prompt') or not recipe.get('reference', {}).get('url', '').startswith('https://'):
            problems.append('Missing motion recipe origin: ' + name)
    labs = SKILL / 'assets/labs'
    exercises = json.loads((labs / 'collection.json').read_text(encoding='utf-8'))
    prompts = json.loads((labs / 'recipes.json').read_text(encoding='utf-8'))
    if [s.get('lab') for s in exercises['slides']] != list(prompts) or not prompts:
        problems.append('Workshop order or available exercises differ from recipes')
    for name, recipe in prompts.items():
        if not recipe.get('prompt') or not recipe.get('reference', {}).get('url', '').startswith('https://'):
            problems.append('Missing interaction recipe origin: ' + name)
        for suffix in ('.js', '.css'):
            if not (labs / (name + suffix)).is_file():
                problems.append('Missing lab module: ' + name + suffix)
    if exercises.get('model') != 'none' or exercises.get('background') != 'none':
        problems.append('Implicit workshop media defaults')
    for key, asset in exercises['images'].items():
        src = labs / asset['src']
        if not src.resolve().is_relative_to(labs) or not src.is_file() or not asset.get('alt'):
            problems.append('Workshop illustration missing or not local: ' + key)
    for entry in registry['styles']:
        if entry.get('engine') != 'studio':
            continue
        name = entry['id']
        record = verify(name)
        folder = SKILL / entry['runtime']
        profile = json.loads((folder / 'profile.json').read_text(encoding='utf-8'))
        config = json.loads((folder / 'deck.json').read_text(encoding='utf-8'))
        if (profile['id'] != name or profile['name'] != entry['name'] or record.get('version') != entry['version']
                or config.get('background') != 'none' or config.get('model') != 'none'):
            problems.append('Inconsistent Studio registration: ' + name)
        if set(profile['motion'].values()) - recipes.keys():
            problems.append('Unknown motion recipe: ' + name)
        if not any(sum('target' in p for p in s.get('points', [])) >= 2 for s in config['slides'] if s['type'] == 'plate'):
            problems.append('Missing image investigation in sample: ' + name)
        for file in folder.rglob('*'):
            if file.is_file() and '__pycache__' not in file.parts:
                if file.relative_to(SKILL).as_posix() not in record.get('files', {}):
                    problems.append('Unrecorded style file: ' + name + '/' + file.name)


def check():
    problems = []
    license_file = ROOT / 'LICENSE'
    skill_license = SKILL / 'LICENSE'
    if not license_file.is_file() or not skill_license.is_file() or license_file.read_bytes() != skill_license.read_bytes():
        problems.append('Missing or inconsistent Fangcun noncommercial license')
    notice = ROOT / 'NOTICE'
    if not notice.is_file() or not (SKILL / 'NOTICE').is_file() or notice.read_bytes() != (SKILL / 'NOTICE').read_bytes():
        problems.append('Missing or inconsistent Fangcun scope notice')
    if license_file.is_file() and 'LicenseRef-Xiaoye-NC-Reciprocal-2.0' not in license_file.read_text(encoding='utf-8'):
        problems.append('Unexpected current license version')
    registry = json.loads((SKILL / 'references/styles/registry.json').read_text(encoding='utf-8'))
    studio_checks(registry, problems)
    ids = set()
    code = (SKILL / 'references/code-reference.md').read_text(encoding='utf-8')
    for entry in registry['styles']:
        if entry['id'] in ids:
            problems.append('Duplicate style: ' + entry['id'])
        ids.add(entry['id'])
        if not (SKILL / entry['reference']).is_file():
            problems.append('Missing style reference: ' + entry['reference'])
        for ref in entry['codeRefs']:
            if f'## {ref}｜' not in code:
                problems.append('Missing code: ' + ref)
    for doc in [ROOT / 'README.md', *list((ROOT / 'docs').glob('*.md')), *list(SKILL.rglob('*.md'))]:
        source = doc.read_text(encoding='utf-8')
        for link in re.findall(r'\[[^\]]+\]\(([^)]+)\)', source):
            if ':' in link or '*' in link or link.startswith('#'):
                continue
            if not (doc.parent / link.split('#')[0]).exists():
                problems.append(f'Broken link {doc.relative_to(ROOT)}: {link}')
    record = json.loads((SKILL / 'references/provenance.json').read_text(encoding='utf-8'))
    for name, data in record['files'].items():
        file = SKILL / name
        if not file.is_file() or hashlib.sha256(file.read_bytes()).hexdigest() != data['snapshotSHA256']:
            problems.append('Snapshot changed without provenance update: ' + name)
    saved = record.get('twoToneCodeSHA256')
    if saved:
        duo = code[code.index('## C23'):code.index('## C29')].strip()
        if hashlib.sha256(duo.encode()).hexdigest() != saved:
            problems.append('C23–C28 changed')
    runtime = SKILL / 'assets/styles/ocean'
    for file in runtime.rglob('*'):
        if not file.is_file() or file.suffix not in ('.html', '.css', '.js', '.py', '.json', '.svg') or 'vendor' in file.parts:
            continue
        source = file.read_text(encoding='utf-8')
        if re.search(r'CSSC|中国船舶集团|cadwright|D:[/\\]', source):
            problems.append('Runtime identity/absolute path: ' + str(file.relative_to(ROOT)))
    config = json.loads((runtime / 'deck.json').read_text(encoding='utf-8'))
    if config.get('background') != 'none' or config.get('model') != 'none':
        problems.append('Implicit media defaults')
    if not (runtime / 'fonts/OFL.txt').exists() or not (runtime / 'vendor/THREE-LICENSE.txt').exists():
        problems.append('Missing third-party licenses')
    git = subprocess.run(['git', 'ls-files', '-z'], cwd=ROOT, capture_output=True)
    if git.returncode == 0:
        for name in git.stdout.decode('utf-8').split('\0'):
            if not name:
                continue
            parts = Path(name).parts
            if any(p in ('.private-assets', 'decks', 'backgrounds', '成品', 'node_modules', '.qa') for p in parts) or Path(name).name.startswith('.env'):
                problems.append('Private/generated resource tracked: ' + name)
            if (ROOT / name).stat().st_size >= 50_000_000:
                problems.append('Large tracked asset: ' + name)
    if problems:
        raise SystemExit('\n'.join(problems))
    print('PASS: references, defaults, fingerprints, C23–C28, license and Git boundaries')


if __name__ == '__main__':
    check()
