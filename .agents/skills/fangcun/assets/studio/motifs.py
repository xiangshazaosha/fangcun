"""C48: thematic, resolution-independent line drawings. No subject-specific paths or URLs."""
from math import cos, sin, pi


def pt(angle, radius, dx=0, dy=0):
    a = angle * pi / 180
    return f'{500 + dx + cos(a) * radius:.2f},{500 + dy + sin(a) * radius:.2f}'


def herbarium():
    # A folded leaf, its midrib and repeated vein pairs.
    strokes = ['<circle cx="508" cy="503" r="407" stroke-dasharray="2 9"/>',
               '<circle class="spot" cx="613" cy="293" r="203"/>',
               '<path data-trace pathLength="1" d="M153 933 Q492 427 841 65 C825 656 501 809 229 828 C174 476 537 206 841 65"/>']
    for i in range(18):
        y = 0.07 + i * .049
        x1, y1 = 229 + y*612, 828 - y*836 + 73*y*y
        reach = 280 * sin(pi*y) ** .8
        strokes.append(f'<path data-trace pathLength="1" d="M{x1-reach*.66:.1f} {y1-reach*.88:.1f} '
                       f'Q{x1-20:.1f} {y1-113:.1f} {x1:.1f} {y1:.1f} '
                       f'Q{x1+reach*.74:.1f} {y1-22:.1f} {x1+reach:.1f} {y1-reach*.37:.1f}"/>')
    return ''.join(strokes)


def aperture():
    strokes = ['<circle cx="500" cy="500" r="420"/>',
               '<circle class="spot" cx="500" cy="500" r="105"/>']
    for i in range(120):
        a = i * 3
        strokes.append(f'<path d="M{pt(a, 430)} L{pt(a, 465 if not i % 10 else 442)}"/>')
    for i in range(12):
        a = i * 30
        strokes.append(f'<path data-trace pathLength="1" d="M{pt(a, 126)} Q{pt(a+70, 270)} {pt(a+103, 416)} '
                       f'Q{pt(a+45, 315)} {pt(a+30, 126)}Z"/>')
    return ''.join(strokes)


def lanes():
    strokes = ['<circle class="spot" cx="501" cy="501" r="393"/>']
    for i in range(8):
        r = 216 + 32 * i
        strokes.append(f'<path data-trace pathLength="1" stroke-width="13" '
                       f'd="M-140,{500+r} H425 A{r},{r} 0 0 0 425,{500-r} H110"/>')
    return ''.join(strokes)


def cloister():
    strokes = ['<path class="spot" d="M42 970 550 58 990 400 836 956Z"/>']
    for i in range(15):
        p = .86**i
        x, y, w, h = 646-603*p, 412-366*p, 889*p, 912*p
        strokes.append(f'<path data-trace pathLength="1" d="M{x:.1f} {y+h:.1f} V{y+w*.5:.1f} '
                       f'a{w*.5:.1f} {w*.5:.1f} 0 0 1 {w:.1f} 0 V{y+h:.1f}Z"/>')
    return ''.join(strokes)


def draw(theme):
    shapes = dict(folio=herbarium, signal=aperture, press=lanes, frame=cloister)[theme]()
    return ('<svg class="motif" aria-hidden="true" viewBox="0 0 1000 1000" fill="none" '
            'stroke="currentColor" stroke-width="2.6">' + shapes + '</svg>')
