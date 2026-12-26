"""Pure-Python contract tests. Browser layout and timing are checked separately."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / '.agents/skills/fangcun'
START = SKILL / 'scripts/new_deck.py'
ATLAS = SKILL / 'scripts/create_gallery.py'
READING = ROOT / 'tests/fixtures/reading-room.json'
STYLES = ['folio', 'signal', 'press', 'frame']


def read(path):
    return path.read_text(encoding='utf-8')


class StudioFixture(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.work = Path(directory.name)
        self.target = self.work / 'out'

    def run_cli(self, *args, accept=True):
        proc = subprocess.run([sys.executable, '-B', *args], capture_output=True, encoding='utf-8')
        self.assertEqual(proc.returncode == 0, accept, proc.stderr)
        return proc

    def make(self, *args, style='signal', config=None, reject=None, target=None):
        target = target or self.target
        if config is not None:
            file = self.work / 'input.json'
            file.write_text(json.dumps(config, ensure_ascii=False), encoding='utf-8-sig')
            args += ('--config', file)
        proc = self.run_cli(START, '--output', target, '--style', style, *args, accept=reject is None)
        if reject:
            self.assertIn(reject, proc.stderr)
            self.assertFalse(target.exists())
        return target


class Studio(StudioFixture):
    def test_each_template_rebuilds_offline_with_real_sources(self):
        for style in STYLES:
            with self.subTest(style=style):
                out = self.make(style=style, target=self.work / style)
                html = read(out / 'index.html')
                self.assertEqual(html.count('<section class="slide '), 8)
                self.assertEqual(html.count('data-judgement='), 1)
                self.assertIn('class="tour"', html)
                self.assertNotIn('type="module"', html)
                self.assertNotIn('http://', html)
                self.assertNotIn('https://', html)
                self.assertNotIn('CSSC', html)
                self.assertNotIn('private-assets', html)
                self.assertEqual({p.name for p in (out / 'art').iterdir()}, {'hero.png', 'detail.png'})
                self.assertFalse((out / 'media').exists())
                self.assertFalse((out / 'vendor').exists())
                self.assertTrue((out / 'fonts/BarlowCondensed-OFL.txt').is_file())
                self.assertTrue((out / 'fonts/OFL.txt').is_file())
                for ext in ('.ttf', '-OFL.txt'):
                    self.assertEqual((out / ('fonts/NotoSerifSC' + ext)).is_file(), style in ('folio', 'frame'))
                self.assertEqual(read(out / 'LICENSE'), read(ROOT / 'LICENSE'))
                self.assertEqual(read(out / 'NOTICE'), read(ROOT / 'NOTICE'))
                self.run_cli(out / 'build_deck.py')
                self.assertEqual(html, read(out / 'index.html'))

    def test_same_real_brief_across_styles_no_implicit_art(self):
        self.run_cli(ATLAS, '--output', self.target, '--config', READING, '--manuscript', READING.with_suffix('.md'))
        catalog = read(self.target / 'catalog.js')
        self.assertNotIn('两次数座位', catalog)
        self.assertNotIn('prompts"', catalog)
        for style in STYLES:
            deck = self.target / style
            html = read(deck / 'index.html')
            self.assertIn('第 2 页 · 周一 16 点', html)
            self.assertIn('class="motif"', html)
            self.assertNotIn('class="subject"', html)
            self.assertFalse((deck / 'art').exists())
            self.assertFalse((deck / 'reading-room.md').exists())
        self.run_cli(ATLAS, '--output', self.target, accept=False)
        self.assertEqual(catalog, read(self.target / 'catalog.js'))

    def test_custom_plate_uses_only_named_media_and_escapes_text(self):
        strange = '<Line & "quote">'
        shutil.copyfile(SKILL / 'assets/styles/folio/art/detail.png', self.work / 'local #1.png')
        (self.work / 'private.txt').write_text('not a deck attachment')
        cfg = dict(title=strange, logo='', motion='line', tempo=1.3,
                   images=dict(fig=dict(src='local #1.png', alt=strange), unseen=dict(src='private.txt')),
                   slides=[dict(type='plate', title=strange, image='fig', body=strange, motion='ink',
                                points=[dict(focus=[40, 20], label=strange, note=strange)])])
        out = self.make(config=cfg)
        html = read(out / 'index.html')
        self.assertIn('data-motion="ink" data-tempo="1.3"', html)
        self.assertIn('&lt;Line &amp; &quot;quote&quot;&gt;', html)
        self.assertNotIn('class="brand', html)
        self.assertNotIn(strange, html)
        self.assertNotIn('private.txt', read(out / 'deck.json'))
        self.assertFalse((out / 'brand').exists())
        self.assertEqual([p.name for p in (out / 'art').iterdir()], ['fig.png'])
        self.assertEqual((out / 'art/fig.png').read_bytes(), (self.work / 'local #1.png').read_bytes())

    def test_skip_art_and_optional_pack_boundaries(self):
        out = self.make('--art', 'none', '--homepage', 'none', style='frame')
        html = read(out / 'index.html')
        self.assertEqual(html.count('<section class="slide '), 7)
        self.assertNotIn('class="tour"', html)
        self.assertNotIn('class="shot"', html)
        self.assertNotIn('image"', read(out / 'deck.json'))
        self.assertFalse((out / 'art').exists())
        self.assertIn('第 2 页 ·', html)
        particle = self.make('--homepage', 'particles', '--particle-text', '观 察', target=self.work / 'extra')
        self.assertIn('text=%E8%A7%82%20%E5%AF%9F', read(particle / 'index.html'))
        self.assertTrue((particle / 'vendor/THREE-LICENSE.txt').exists())
        self.assertFalse((particle / 'media/ocean').exists())
        self.assertIn('第 4 页 ·', read(particle / 'index.html'))

    def test_bad_references_never_publish_partial_output(self):
        self.make('--background', 'waves', reject='Studio:')
        self.make('--model', 'carrier', reject='Studio:')
        self.make('--homepage', 'none', '--background', 'video', reject='visible cover')
        slide = dict(type='plate', image='fig', title='读图', body='图例')
        cfg = dict(title='示例', slides=[slide], images=dict(fig=dict(src='../test.png', alt='图例')))
        self.make(config=cfg, reject='deck-relative')
        cfg['images']['fig']['src'] = 'local.png'
        (self.work / 'local.png').write_text('not a png')
        self.make(config=cfg, reject='format')
        shutil.copyfile(SKILL / 'assets/styles/frame/art/detail.png', self.work / 'local.png')
        cfg['images']['fig']['focus'] = [0, 110]
        self.make(config=cfg, reject='focus')
        cfg['images']['fig']['focus'] = [50, 50]
        slide['points'] = [dict(label='细部', focus=[10, 20], zoom=999, note='x')]
        self.make(config=cfg, reject='zoom')
        slide.pop('points')
        slide['motion'] = 'not-a-recipe'
        self.make(config=cfg, reject='motion')
        slide['motion'] = 'none'
        slide['tempo'] = True
        self.make(config=cfg, reject='tempo')
        slide['tempo'] = 1
        self.make(config=cfg)

    def test_chart_contract_and_strict_evidence(self):
        chart = dict(type='chart', title='比较', unit='张', rows=[dict(label='A',value=2), dict(label='B',value=0)])
        cfg = dict(title='卡片', slides=[chart])
        self.make(config=cfg, reject='source')
        chart.update(source='合成记录', max=1)
        self.make(config=cfg, reject='max')
        chart.update(max=8, highlight=2)
        self.make(config=cfg, reject='highlight')
        chart.update(highlight=0)
        chart['rows'][0]['value'] = -2
        self.make(config=cfg, reject='value')
        chart['rows'][0]['value'] = 2
        cfg = json.loads(read(READING))
        cfg['slides'].insert(1, chart)
        cfg['slides'][2]['items'][0]['body'] = '不见于原稿的说法'
        self.make('--manuscript', READING.with_suffix('.md'), config=cfg, reject='verbatim')
        cfg['slides'][2]['items'][0]['body'] = json.loads(read(READING))['slides'][1]['items'][0]['body']
        out = self.make('--manuscript', READING.with_suffix('.md'), config=cfg)
        self.assertIn('--share:25.00000%', read(out / 'index.html'))
        self.assertIn('第 3 页 · 周一 16 点', read(out / 'index.html'))


if __name__ == '__main__':
    unittest.main()
