"""C47/C48: create an editable Studio deck. Python 3.10+, no package install."""
import argparse
import json
from math import isfinite
from pathlib import Path
from urllib.parse import quote
import unicodedata

from stage_core import ROOT, text, local_path, check_quote, judgement
from motifs import draw


def read(name):
    return (ROOT / name).read_text(encoding='utf-8-sig')


def required(obj, field):
    if not isinstance(obj.get(field), str) or not obj[field].strip():
        raise ValueError(f'{field}: expected nonempty text')
    return obj[field].strip()


def asset(name):
    # Keep URL metacharacters in a filename from becoming queries, fragments or protocol syntax.
    return text(quote(Path(local_path(name)).as_posix()))


def coordinates(pair):
    if not isinstance(pair, list) or len(pair) != 2 or not all(
            type(n) in (float, int) and 0 <= n <= 100 for n in pair):
        raise ValueError('focus: use [x%, y%] in 0–100')
    return pair


def measure(title):
    return max(sum(1 if unicodedata.east_asian_width(c) in ('W', 'F') else .58
                   for c in line) for line in title.splitlines())


def title_fit(title):
    width = measure(title)
    if '\n' in title or width > 9:
        return 'two' if width < 13 else 'long'
    if width > 6:
        return 'compact'
    return 'short' if width <= 4.3 else 'medium'


def figure(config, slide, theme):
    key = slide.get('image')
    if slide['type'] == 'cover' and config.get('background') == 'video':
        media = (f'<video class="global-video" muted loop playsinline preload="metadata" '
                 f'poster="{asset(config["poster"])}" src="{asset(config["video"])}"></video>')
    elif key:
        image = config['images'][key]
        x, y = coordinates(image.get('focus', [50, 50]))
        media = (f'<img class="subject" alt="{text(required(image, "alt"))}" src="{asset(image["src"])}" '
                 f'style="--fx:{x}%;--fy:{y}%">')
    else:
        return f'<figure class="visual drawing" data-move="art">{draw(theme)}</figure>'
    return ('<figure class="visual picture" data-move="art"><div class="window">'
            '<i class="disc"></i>' + media + '</div></figure>')


def number(value, key):
    if type(value) not in (int, float) or not isfinite(value) or value < 0:
        raise ValueError(f'chart.{key}: expected a finite, non-negative number')
    return value


def chart(slide):
    rows = slide.get('rows')
    if not isinstance(rows, list) or not 2 <= len(rows) <= 5:
        raise ValueError('chart.rows must contain 2–5 values in a common unit')
    unit, source = text(required(slide, 'unit')), text(required(slide, 'source'))
    values = [number(row.get('value'), 'value') for row in rows]
    limit = number(slide.get('max', max(values)), 'max')
    if limit < max(values) or limit <= 0:
        raise ValueError('chart.max must be positive and include every value')
    focus = slide.get('highlight', values.index(max(values)))
    if type(focus) is not int or not 0 <= focus < len(rows):
        raise ValueError('chart.highlight must refer to a row, starting at 0')
    bars = []
    for i, row in enumerate(rows):
        label = text(required(row, 'label'))
        width = values[i] / limit * 100
        bars.append(f'<div class="bar-row{" highlight" if i == focus else ""}"><p>{label} '
                    f'<span>{values[i]} {unit}</span></p><div class="track" aria-hidden="true">'
                    f'<div class="fill" style="--share:{width:.5f}%" data-move="bar"></div></div></div>')
    return (f'<div class="metric" data-check="highlight"><h3>{text(rows[focus]["label"])}</h3>'
            f'<p data-move="metric">{values[focus]} <span>{unit}</span></p></div>'
            f'<div class="bars" data-check="rows">{"".join(bars)}</div>'
            f'<small class="source" data-check="source">来源：{source}　·　刻度 0 – {limit} {unit}</small>')


def guide(slide):
    if 'points' not in slide:
        return ('<button class="focus-switch" aria-pressed="false">放大细节 <span aria-hidden="true">＋</span></button>'
                if slide.get('image') else '')
    points = slide['points']
    if not slide.get('image') or not isinstance(points, list) or not 1 <= len(points) <= 3:
        raise ValueError('plate.points: provide an image and 1–3 observation points')
    caption = text(slide.get('caption', ''))
    buttons = [f'<button aria-pressed="true" data-note="{caption}">全图</button>']
    tasks = []
    for point in points:
        x, y = coordinates(point.get('focus'))
        zoom = point.get('zoom', 2)
        if type(zoom) not in (int, float) or not 1.2 <= zoom <= 3.5:
            raise ValueError('plate.points.zoom: use 1.2–3.5')
        buttons.append(f'<button aria-pressed="false" data-x="{x}" data-y="{y}" data-zoom="{zoom}" '
                       f'data-note="{text(required(point, "note"))}">{text(required(point, "label"))}</button>')
        if 'target' in point:
            target = point['target']
            if not isinstance(target, dict):
                raise ValueError('plate.points.target: give a question and radius')
            radius = coordinates(target.get('radius'))
            if not all(4 <= n <= 26 for n in radius):
                raise ValueError('plate.points.target.radius: use two radii from 4 to 26 percent')
            feedback = required(target, 'feedback') if 'feedback' in target else required(point, 'note')
            tasks.append(dict(question=required(target, 'question'), label=required(point, 'label'),
                              note=feedback, center=coordinates(target.get('center', [x, y])),
                              radius=radius))
    button = ''
    if tasks:
        if len(tasks) < 2:
            raise ValueError('plate.points.target: use 2–3 visible regions')
        data = text(json.dumps(tasks, ensure_ascii=False))
        button = (f'<button class="hunt-open" data-check="hunt" data-hunt="{data}" aria-haspopup="dialog">'
                  '动手找证据 <span aria-hidden="true">↗</span></button>')
    return f'<div class="tour" data-check="points" role="group" aria-label="切换观察点">{"".join(buttons)}</div>' + button


def sequence(config, item, page, index, evidence, manuscript, theme):
    cards = item.get('items')
    if not isinstance(cards, list) or not 1 <= len(cards) <= 4:
        raise ValueError(f'slides[{index}].items: use 1–4 items; split rather than shrink')
    film = any('image' in c for c in cards)
    if film and (item['type'] != 'process' or not all(c.get('image') for c in cards)):
        raise ValueError('process: provide an image for every shot or none')
    body = [f'<div class="sequence{" film" if film else ""}" style="--count:{len(cards)}">']
    for n, card in enumerate(cards):
        statement = required(card, 'body')
        if 'evidenceId' in card:
            ref = required(card, 'evidenceId')
            key = f'slides[{index}].items[{n}]'
            if ref in evidence:
                raise ValueError(f'{key}.evidenceId: expected unique value')
            if manuscript is not None:
                check_quote(statement, manuscript, key)
            evidence[ref] = page + 1, statement
        shot = ''
        if film:
            image = config['images'][card['image']]
            x, y = coordinates(card.get('focus', image.get('focus', [50, 50])))
            shot = (f'<img class="shot" src="{asset(image["src"])}" alt="{text(required(image, "alt"))}" '
                    f'style="object-position:{x}% {y}%">')
        body.append(f'<article class="content-card">{shot}<span class="ordinal">{n+1:02}</span>'
                    f'<h3>{text(required(card, "title"))}</h3><p data-build>{text(statement)}</p></article>')
    body.append('</div>')
    if item['type'] == 'cards':
        body.append(f'<div class="specimen" data-move="art">{draw(theme)}</div>')
    if item.get('conclusion'):
        body.append(f'<p class="statement" data-build>{text(item["conclusion"])}</p>')
    return ''.join(body)


def content(config, slide, page, index, evidence, manuscript, theme, count):
    kind = slide['type']
    title = text(required(slide, 'title'))
    subtitle = text(slide.get('subtitle', ''))
    display = (f'<span class="display" data-check="display" data-move="display">{text(slide["display"])}</span>'
               if slide.get('display') else '')
    if kind == 'prologue':
        local_path('media/particles/index.html')
        word = str(config.get('particleText', 'FANGCUN')).strip()
        if not word or len(word) > 12:
            raise ValueError('particleText: use 1–12 characters')
        return (f'<iframe class="particle-frame" data-src="media/particles/index.html?logo=0&amp;embed=1&amp;text={quote(word, safe="")}" '
                f'title="粒子交互开场"></iframe><div class="opening-copy"><h1>{title}</h1></div>'
                '<div class="opening-hint">移动鼠标弯曲 · 单击散开 · 聚合后进入</div>'
                '<button class="opening-skip" data-skip>跳过开场 →</button>')
    if kind == 'cover':
        next_button = ('<button class="cover-next" data-next>开始演示 <span aria-hidden="true">→</span></button>'
                       if page < count-1 else '')
        return (figure(config, slide, theme) + f'<div class="cover-copy">{display}'
                f'<h1 data-move="title">{title}</h1><p class="subtitle" data-move="copy">{subtitle}</p></div>'
                + next_button)
    if kind == 'chapter':
        return (figure(config, slide, theme) + f'<div class="chapter-copy"><div class="chapter-no" data-move="display">'
                f'{text(slide.get("number", "01"))}</div><h2 data-move="title">{title}</h2>'
                f'<small class="chapter-tech-note" data-move="copy">{text(slide.get("goal", ""))}</small></div>')
    if kind == 'plate':
        focus = guide(slide)
        return (figure(config, slide, theme) + '<div class="plate-copy">' + display
                + f'<h2 class="page-title" data-move="title">{title}</h2>'
                f'<p class="subtitle" data-move="copy">{text(required(slide, "body"))}</p>'
                f'<small data-check="caption" data-move="copy" aria-live="polite">{text(slide.get("caption", ""))}</small>{focus}</div>')
    if kind == 'closing':
        if len(slide.get('items', [])) > 3:
            raise ValueError('closing supports up to three items')
        rows = ''.join(f'<div data-build><b>{text(required(card, "title"))}</b><p>{text(card.get("body", ""))}</p></div>'
                       for card in slide.get('items', []))
        return (figure(config, slide, theme) + f'<div class="closing-copy">{display}<h2 data-move="title">{title}</h2>'
                f'<div class="closing-actions">{rows}</div>'
                f'<p class="closing-line" data-move="copy">{text(slide.get("conclusion", ""))}</p></div>')
    if kind == 'judgement':
        return judgement(slide, index, evidence, require_evidence=manuscript is not None)
    if kind == 'lab':
        if not (ROOT / 'lab_pages.py').is_file():
            raise ValueError('Use new_deck.py with a lab in --config to include its runtime.')
        from lab_pages import compile_lab
        return compile_lab(slide, config.get('images', {}))
    heading = f'<h2 class="page-title" data-move="title">{title}</h2>'
    if kind == 'chart':
        return heading + chart(slide)
    if kind in ('cards', 'process'):
        return heading + sequence(config, slide, page, index, evidence, manuscript, theme)
    raise ValueError(f'Unsupported Studio slide type: {kind}')


def build(manuscript=None):
    config = json.loads(read('deck.json'))
    profile = json.loads(read('profile.json'))
    recipes = json.loads(read('recipes.json'))
    theme = profile['id']
    if config.get('background', 'none') not in ('none', 'video') or config.get('model', 'none') != 'none':
        raise ValueError('Studio: choose none or a cover video, no extra model')
    logo = config.get('logo', 'brand/fangcun-logo.svg')
    logo_class = 'brand default-mark' if logo == 'brand/fangcun-logo.svg' else 'brand'
    brand = (f'<img class="{logo_class}" src="{asset(logo)}" alt="{text(config.get("brand", "方寸 FANGCUN"))}">'
             if logo else '')
    homepage = config.get('homepage', 'cover')
    if homepage not in ('particles', 'cover', 'none'):
        raise ValueError('homepage: particles | cover | none')
    entries = [(i, s) for i, s in enumerate(config['slides'])
               if not (homepage != 'particles' and s['type'] == 'prologue')
               and not (homepage == 'none' and s['type'] == 'cover')]
    if not entries:
        raise ValueError('At least one visible slide is required')
    if homepage == 'particles' and (entries[0][1]['type'] != 'prologue' or len(entries) < 2):
        raise ValueError('For particles, export again with --homepage particles')
    has_game = any(s['type'] == 'judgement' for _, s in entries)
    if manuscript is not None and not has_game:
        raise ValueError('--manuscript requires a judgement slide')
    evidence, sections = {}, []
    for page, (index, item) in enumerate(entries):
        kind = item['type']
        bg = config.get('background', 'none') if kind == 'cover' else 'none'
        mode = item.get('motion', config.get('motion', profile['motion'].get(kind, 'settle' if kind == 'lab' else 'none')))
        if mode not in recipes:
            raise ValueError(f'slides[{index}].motion: choose from recipes.json')
        tempo = item.get('tempo', config.get('tempo', 1))
        if type(tempo) not in (int, float) or not .5 <= tempo <= 2:
            raise ValueError(f'slides[{index}].tempo: use a speed between 0.5 and 2')
        markup = content(config, item, page, index, evidence, manuscript, theme, len(entries))
        title = required(item, 'title')
        eyebrow = text(item.get('eyebrow', ''))
        specimen = f' data-specimen="{item["lab"]}"' if kind == 'lab' else ''
        sections.append(f'''<section class="slide {kind}"{specimen} data-page="{page}" data-source-index="{index}"
 data-fit="{title_fit(title)}" data-motion="{mode}" data-tempo="{tempo}" data-background="{bg}" aria-label="{text(title)}" tabindex="-1" inert>
{brand}<div class="rule" aria-hidden="true"></div><div class="eyebrow">{eyebrow}</div>
{markup}
<div class="folio">{page+1:02} / {len(entries):02}</div><div class="build-progress" aria-live="polite"></div></section>''')
    if has_game:
        local_path('modules/judgement-game.js')
    labs = {s['lab'] for _, s in entries if s['type'] == 'lab'}
    css, scripts = '', ''
    if labs:
        from lab_pages import resources
        css, scripts = resources(labs, read)
    if any(s['type'] == 'plate' and any('target' in p for p in s.get('points', [])) for _, s in entries):
        local_path('inspect.js')
        css += read('inspect.css')
        scripts += '<script src="./inspect.js"></script>'
    html = read('template.html')
    for key, value in {
        'TITLE': text(required(config, 'title')), 'VIEWPORT': read('viewport-base.css'),
        'THEME': '\n'.join(read(file) for file in ['controls.css', 'base.css', 'skin.css']) + css,
        'GAME': ('<script src="./modules/judgement-game.js"></script>' if has_game else '') + scripts,
        'BACKGROUND': '', 'SLIDES': '\n'.join(sections)
    }.items():
        html = html.replace('<!-- ' + key + ' -->', value)
    (ROOT / 'index.html').write_text(html, encoding='utf-8')
    print(f'Built {len(entries)} slides: index.html')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--manuscript', type=Path, help='Verify evidence against a separate transcript')
    args = parser.parse_args()
    try:
        body = args.manuscript.read_text(encoding='utf-8-sig') if args.manuscript else None
        build(' '.join(body.split()) if body is not None else None)
    except (ValueError, KeyError, TypeError, OSError, OverflowError) as error:
        parser.error(str(error))
