"""C52–C60: detached builds, author inputs and selection / privacy boundaries."""
import copy
from html import unescape
import json
import re
import shutil

if __package__:
    from .test_studio import ATLAS, READING, SKILL, STYLES, StudioFixture, read
else:
    from test_studio import ATLAS, READING, SKILL, STYLES, StudioFixture, read


def page(kind, **fields):
    return dict(type='lab', lab=kind, title='动手试一试', **fields)


def config(*slides):
    return dict(title='互动工作样稿', homepage='none', slides=list(slides))


def payloads(html, field='options'):
    return [json.loads(unescape(item)) for item in re.findall(r'data-'+field+r'="([^"]*)"', html)]


class Labs(StudioFixture):
    def test_sample_closure_and_detached_rebuild(self):
        names = {'camera', 'circuit', 'mirror', 'match', 'layers'}
        for name in sorted(names):
            with self.subTest(name=name):
                out = self.make('--lab', name, target=self.work / name)
                html = read(out / 'index.html')
                self.assertEqual(html.count('data-interactive data-lab='), 1)
                self.assertIn('data-lab="' + name + '"', html)
                self.assertNotIn('type="module"', html)
                self.assertNotIn('https:', html)
                self.assertNotIn('CSSC', html)
                self.assertEqual((out / 'art/meter.png').is_file(), name == 'camera')
                self.assertEqual((out / 'art/fox.png').is_file(), name == 'layers')
                self.assertEqual((out / 'vendor/three.classic.js').is_file(), name == 'camera')
                self.assertEqual((out / 'vendor/THREE-LICENSE.txt').is_file(), name == 'camera')
                self.assertEqual((out / 'modules/meter.js').is_file(), name == 'camera')
                self.assertEqual((out / 'modules/cables.js').is_file(), name in {'circuit', 'match'})
                for other in names - {name}:
                    self.assertFalse((out / 'modules' / (other + '.js')).exists())
                self.assertFalse((out / 'media').exists())
                self.assertFalse((out / 'collection.json').exists())
                moved = out.rename(self.work / ('standalone ' + name))
                self.run_cli(moved / 'build_deck.py')
                self.assertEqual(html, read(moved / 'index.html'))

    def test_explicit_camera_with_own_sample_or_no_art(self):
        camera = page('camera', targetStop=5.6, image='my_still')
        cfg = config(camera)
        cfg.update(images=dict(my_still=dict(src='camera sample.png', alt='自有示例 & 说明')))
        image = SKILL / 'assets/styles/frame/art/hero.png'
        shutil.copy2(image, self.work / 'camera sample.png')
        user = self.make(config=cfg)
        opts = payloads(read(user / 'index.html'))[0]
        self.assertEqual(opts['sample'], dict(src='art/my_still.png', alt='自有示例 & 说明'))
        self.assertEqual((user / 'art/my_still.png').read_bytes(), image.read_bytes())
        self.assertFalse((user / 'art/meter.png').exists())
        cfg['images']['my_still']['src'] = 'not packaged.png'
        clean = self.make('--art', 'none', config=cfg, target=self.work / 'no-image')
        self.assertEqual(payloads(read(clean / 'index.html')), [dict(targetStop=5.6)])
        self.assertFalse((clean / 'art').exists())
        self.assertNotIn('my_still', read(clean / 'deck.json'))
        particles = self.make('--lab', 'camera', '--homepage', 'particles', '--art', 'none',
                              target=self.work / 'both')
        for name in ('three.classic.js', 'three.module.min.js', 'three.core.min.js', 'THREE-LICENSE.txt'):
            self.assertTrue((particles / 'vendor' / name).exists())
        self.assertFalse((particles / 'art').exists())

    def test_config_and_manuscript_preserve_real_game_in_all_skins(self):
        cfg = json.loads(read(READING))
        relation = json.loads(read(READING.with_name('reporting-links.json')))
        cfg['slides'][1:1] = [relation]
        file = self.work / 'school.json'
        file.write_text(json.dumps(cfg, ensure_ascii=False), encoding='utf-8')
        self.run_cli(ATLAS, '--output', self.target, '--config', file, '--manuscript', READING.with_suffix('.md'))
        catalog = read(self.target / 'catalog.js')
        for absent in ('workshop', '拆装相机', '数了两次', 'meterPrompt', 'mandarin', '上午十点'):
            self.assertNotIn(absent, catalog)
        self.assertFalse((self.target / 'workshop').exists())
        for style in STYLES:
            out = self.target / style
            html = read(out / 'index.html')
            self.assertIn('第 3 页 · 周一 16 点', html)
            self.assertIn('data-judgement=', html)
            self.assertEqual(payloads(html)[0]['pairs'], relation['pairs'])
            self.assertFalse((out / 'art').exists())
            self.assertFalse((out / 'vendor').exists())
            self.assertFalse((out / 'reading-room.md').exists())
            self.assertNotIn('光信号转电信号', html)
            self.assertNotIn('data-hunt=', html)
        cfg['slides'][2]['items'][0]['body'] = '不是稿件中的原句'
        self.make('--manuscript', READING.with_suffix('.md'), config=cfg, target=self.work / 'bad', reject='verbatim')

    def test_custom_multiple_boards_are_independent_and_inert_text(self):
        pairs = [dict(left=x, right=str(i), note='a "quote" <tag> & text') for i, x in enumerate(['<b>', '乙', '丙'])]
        cfg = config(page('match', pairs=pairs, conclusion='读原文'), page('mirror', targets=[20, 160]),
                     page('circuit', resistance=100, startVolts=9, targetVolts=1),
                     page('circuit', targetVolts=9))
        out = self.make(config=cfg)
        html = read(out / 'index.html')
        self.assertNotIn('<tag>', html)
        self.assertIn('&lt;tag&gt;', html)
        self.assertEqual(html.count('src="./modules/circuit.js"'), 1)
        opts = payloads(html)
        self.assertEqual(opts[0]['pairs'], pairs)
        self.assertEqual(opts[1], dict(targets=[20, 160]))
        self.assertEqual(opts[2], dict(resistance=100, startVolts=9, targetVolts=1))
        self.assertEqual(opts[3], dict(resistance=12, startVolts=3, targetVolts=9))

    def test_invalid_data_rejected_atomically(self):
        self.make('--lab', 'camera', 'camera', reject='--lab:')
        self.make('--lab', 'match', config=config(page('match')), reject='--lab:')
        self.make('--lab', 'camera', style='ocean', reject='--lab:')
        self.make(style='ocean', config=config(page('camera')), reject='Existing ocean')
        self.make(config=dict(title='empty', slides=None), reject='array')
        cases = [
            (page('../outside'), 'lab:'),
            (page('camera', targetStop=True), 'targetStop'),
            (page('camera', targetStop=5), 'targetStop'),
            (page('circuit', resistance=False), 'resistance'),
            (page('circuit', resistance=101), 'resistance'),
            (page('circuit', targetVolts=0), 'targetVolts'),
            (page('circuit', startVolts=2.5), 'startVolts'),
            (page('mirror', targets=[19]), 'targets'),
            (page('mirror', targets=[20, 30]), 'separate'),
            (page('mirror', targets=[20, 40, 60, 80, 100]), 'targets'),
            (page('match', pairs=[]), 'pairs'),
            (page('match', pairs=[dict(left='A', right='B', note='note')]*3), 'unique'),
            (page('match', pairs=[dict(left='一二三四五六七八', right='B', note='note')]*3), 'lab.left')
        ]
        for item, expected in cases:
            with self.subTest(item=item):
                self.make(config=config(item), reject=expected)
        self.make(config=config(page('camera')))

    def test_layers_registered_images_and_transparency(self):
        self.make('--lab', 'layers', '--art', 'none', reject='layers requires')
        self.make(config=config(page('layers', planes=[])), reject='layers.planes')
        stock = SKILL / 'assets/labs'
        sample = json.loads(read(stock / 'collection.json'))
        lab = next(p for p in sample['slides'] if p.get('lab') == 'layers')
        cfg = config(lab)
        cfg['images'] = sample['images']
        for image in ('ridge.png', 'fox.png', 'pines.png', 'meter.png'):
            shutil.copy2(stock / image, self.work / image)
        lab['planes'][1]['image'] = 'meter'
        self.make(config=cfg, reject='alpha channel')
        lab['planes'][1]['image'] = 'pines'
        self.make(config=cfg, reject='distinct')
        lab['planes'][1]['image'] = 'fox'
        for box in ([100, 5, 11, 50], [True, 0, 80, 80], [0, 50, 12, 2]):
            lab['planes'][1]['box'] = box
            self.make(config=cfg, reject='layers.box')
        lab['planes'][1]['box'] = [10, 10, 80, 80]
        out = self.make(config=cfg)
        self.assertEqual({f.name for f in (out / 'art').iterdir()}, {'ridge.png', 'fox.png', 'pines.png'})
        self.assertNotIn('meter', read(out / 'deck.json'))
        self.assertEqual(payloads(read(out / 'index.html'))[0]['planes'][1]['box'], [10, 10, 80, 80])

    def test_inspection_coordinates_and_removal(self):
        source = SKILL / 'assets/styles/folio'
        cfg = json.loads(read(source / 'deck.json'))
        plate = next(x for x in cfg['slides'] if x['type'] == 'plate')
        cfg = config(plate)
        cfg['images'] = {plate['image']: dict(src='photo.png', alt='练习图')}
        shutil.copy2(source / 'art/detail.png', self.work / 'photo.png')
        point = plate['points'][0]
        original = copy.deepcopy(point['target'])
        for broken, expected in [({'radius': [0, 11]}, 'radius'), ({'center': [True, 4]}, 'focus'),
                                 ({'feedback': ''}, 'feedback'), ({'question': ' '}, 'question')]:
            point['target'] = {**original, **broken}
            self.make(config=cfg, reject=expected)
        point['target'] = {**original, 'feedback': '命中细节 & <解释>'}
        del point['target']['center']
        out = self.make(config=cfg)
        tasks = payloads(read(out / 'index.html'), 'hunt')[0]
        self.assertEqual(tasks[0]['center'], point['focus'])
        self.assertEqual(tasks[0]['note'], '命中细节 & <解释>')
        self.assertEqual(tasks[1]['note'], plate['points'][1]['note'])
        self.assertEqual(tasks[1]['center'], plate['points'][1]['target']['center'])
        plain = self.make('--art', 'none', config=cfg, target=self.work / 'without')
        self.assertNotIn('data-hunt', read(plain / 'index.html'))
        self.assertNotIn('inspect.js', read(plain / 'index.html'))
        self.assertNotIn('target', read(plain / 'deck.json'))
        plate['points'] = [point]
        self.make(config=cfg, reject='2–3', target=self.work / 'one-point')

    def test_gallery_opt_out_and_selected_modules(self):
        self.run_cli(ATLAS, '--output', self.target, '--styles', 'signal', '--no-labs')
        self.assertFalse((self.target / 'workshop').exists())
        self.assertNotIn('meterPrompt', read(self.target / 'catalog.js'))
        other = self.work / 'partial'
        self.run_cli(ATLAS, '--output', other, '--styles', 'folio')
        self.assertFalse((other / 'workshop').exists())
        stock = self.work / 'all'
        self.run_cli(ATLAS, '--output', stock, '--styles', 'signal', '--art', 'none')
        self.assertTrue((stock / 'workshop/modules/meter.js').exists())
        self.assertFalse((stock / 'workshop/art').exists())
        self.assertNotIn('meterPrompt', read(stock / 'catalog.js'))
        self.assertNotIn('layerPrompts', read(stock / 'catalog.js'))
        self.assertFalse((stock / 'workshop/modules/layers.js').exists())
