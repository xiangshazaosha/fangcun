"""Run explicitly from the repo. Keep reports under ignored .qa/, never open a browser window."""
from pathlib import Path
import json
import os
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
START = ROOT / '.agents/skills/fangcun/scripts/new_deck.py'
FIXTURE = ROOT / 'tests/fixtures/reading-room.json'


def main():
    qa = ROOT / '.qa'
    qa.mkdir(exist_ok=True)
    work = Path(tempfile.mkdtemp(prefix='browser-', dir=qa))
    print(f'QA: {work}', flush=True)
    env = dict(os.environ, PYTHON=sys.executable, PYTHONUTF8='1')

    def build(name, source, *options):
        path = work / name
        subprocess.run([sys.executable, START, '--style', 'ocean', '--config', source,
                        '--output', path, *options], env=env, check=True)
        return path

    def inspect(path, negative=False):
        out = work / (path.name + '-report')
        result = subprocess.run(['node', ROOT / 'scripts/qa_deck.cjs', '--deck', path, '--out', out],
                                env=env, capture_output=True, encoding='utf-8')
        if result.returncode != int(negative):
            raise AssertionError(f'Unexpected QA exit {result.returncode}: {result.stderr}')
        report = json.loads((out / 'report.json').read_text(encoding='utf-8'))
        assert not report['errors'] and report['passed'] is not negative, out
        return report

    deck = build('reading', FIXTURE, '--manuscript', FIXTURE.with_suffix('.md'))
    archive = shutil.make_archive(str(work / 'reading'), 'zip', deck)
    restored = work / 'restored'
    shutil.unpack_archive(archive, restored)
    assert not (restored / 'reading-room.md').exists()
    report = inspect(restored)
    assert report['checks']['layouts'] == 12 and report['checks']['readerGame']
    assert report['checks']['gameRounds'] == 6

    # With no build steps, all three viewport checks must still run. Two games
    # reuse a question id but must not share answers, handlers or score.
    game = json.loads(FIXTURE.read_text(encoding='utf-8'))['slides'][2]
    game['randomize'] = True
    for q in game['questions']:
        del q['evidenceId']
    source = work / 'test.json'
    source.write_text(json.dumps(dict(title='独立练习', slides=[game, game])), encoding='utf-8')
    report = inspect(build('games', source))
    assert report['checks']['layouts'] == 6 and report['checks']['gameRounds'] == 12

    card = dict(title='正文', body='只有一步。')
    page = dict(type='cards', title='单卡', items=[card])
    source.write_text(json.dumps(dict(title='测试', slides=[page])), encoding='utf-8')
    assert inspect(build('one-step', source))['checks']['stepAndControlIsolation']

    page.update(title='过长标题' * 24, items=[card, dict(title='裁切', body='示例' * 150),
                                       dict(title='长单词', body='W' * 120), card])
    source.write_text(json.dumps(dict(title='诊断', slides=[page])), encoding='utf-8')
    issues = inspect(build('bad-layout', source), negative=True)['layout']
    for viewport in ('1920x1080', '1280x720', '390x844'):
        defects = [i for i in issues if i['viewport'] == viewport]
        assert any(i['kind'] == 'overlap' and i.get('with') == 'title' for i in defects), defects
        for key in ('items[1].body', 'items[2].body'):
            assert any(i['kind'] == 'overflow' and i['field'] == key for i in defects), defects
    print('PASS: restored deck, game-only pages, one-step deck, expected overlap and clipping failures')


if __name__ == '__main__':
    main()
