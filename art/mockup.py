"""Packs the rendered pictures into one HTML file, CSS only.  py -3 -I mockup.py <folder with pictures> <out.html>"""
import base64, json, sys, os
src, out = sys.argv[1:3]
img = lambda n: 'data:image/webp;base64,' + base64.b64encode(open(os.path.join(src, n), 'rb').read()).decode()
*path, (fx, fy) = json.load(open(os.path.join(src, 'path.json'))); N = len(path)
u = lambda n: f'calc(var(--u)*{n:g})'
pos = ''.join(f'{i / N * 100:.4f}%{{transform:translate({u(x)},{u(y)});background-position:' + ','.join(f'{u(-(i % 16) * 240)} {u((k * 4 - i // 16) * 208)}' for k in range(3)) + '}' for i, (x, y) in enumerate(path))
glow = ''.join(f'{i / N * 100:.4f}%{{transform:translate({u(x)},{u(y)})}}' for i, (x, y) in list(enumerate(path))[::4])
def film(name, w, h, n, cols, k):
    return f'@keyframes {name}{{' + ''.join(f'{i / n * 100:.4f}%{{background-position:{u(-(i % cols) * w * k)} {u(-(i // cols) * h * k)}}}' for i in range(n)) + '}'
FK, SK = 1.05, 1.0
html = f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vessenmoor: new look</title><style>
:root{{--u:min(1px,100vw/1600)}}
body{{margin:0;background:#07080a;min-height:100vh;display:grid;place-items:center}}
.s{{position:relative;width:{u(1600)};height:{u(900)};overflow:hidden;isolation:isolate}}
.s>*{{position:absolute;left:0;top:0}} .full{{width:100%;height:100%;background-size:100% 100%}}
.a{{background-image:url({img('A.webp')})}}
.b{{background-image:url({img('B.webp')});animation:flick 2.9s linear infinite}}
@keyframes flick{{0%{{opacity:.25}}7%{{opacity:.6}}12%{{opacity:.3}}21%{{opacity:.05}}30%{{opacity:.45}}36%{{opacity:.2}}47%{{opacity:.7}}53%{{opacity:.35}}64%{{opacity:.1}}71%{{opacity:.5}}80%{{opacity:.15}}91%{{opacity:.4}}100%{{opacity:.25}}}}
.hero{{width:{u(240)};height:{u(208)};background-image:{','.join(f'url({img(f)})' for f in ('walk0.webp', 'walk1.webp', 'walk2.webp'))};background-size:{u(3840)} {u(832)};background-repeat:no-repeat;animation:walk {N / 24:g}s step-end infinite}}
@keyframes walk{{{pos}}}
.glow{{width:{u(240)};height:{u(208)};mix-blend-mode:color-dodge;animation:glow {N / 24:g}s linear infinite}}
.glow:before{{content:"";position:absolute;left:-10%;top:42%;width:120%;height:66%;background:radial-gradient(closest-side,#b0622a88,#7a3c1644 45%,#0000)}}
@keyframes glow{{{glow}100%{{transform:translate({u(path[0][0])},{u(path[0][1])})}}}}
.fire{{left:{u(fx - 88 * FK / 2)};top:{u(fy - 128 * FK + 2)};width:{u(88 * FK)};height:{u(128 * FK)};background:url({img('flame.webp')}) 0 0/{u(88 * 12 * FK)} auto;mix-blend-mode:screen;animation:fire 2s step-end infinite}}
{film('fire', 88, 128, 48, 12, FK)}
.smoke{{left:{u(fx - 34 * SK)};top:{u(fy - 170 * SK - 45)};width:{u(110 * SK)};height:{u(170 * SK)};background:url({img('smoke.webp')}) 0 0/{u(110 * 12 * SK)} auto;opacity:.7;animation:smoke 5s step-end infinite}}
{film('smoke', 110, 170, 72, 12, SK)}
.mist{{background:url({img('mist.webp')}) 0 60%/{u(1600)} {u(700)} repeat-x;opacity:.42;animation:mist 95s linear infinite;-webkit-mask:radial-gradient(60% 55% at 12% 78%,#000,#0008 50%,#0000),radial-gradient(45% 40% at 95% 88%,#000a,#0000);mask:radial-gradient(60% 55% at 12% 78%,#000,#0008 50%,#0000),radial-gradient(45% 40% at 95% 88%,#000a,#0000)}}
@keyframes mist{{to{{background-position:{u(1600)} 60%}}}}
.vig{{background:radial-gradient(75% 80% at 47% 55%,#0000 45%,#04060bb0)}}
</style></head><body><div class="s"><div class="full a"></div><div class="full b"></div><div class="glow"></div><div class="fire"></div><div class="smoke"></div><div class="hero"></div><div class="full mist"></div><div class="full vig"></div></div></body></html>'''
open(out, 'w', encoding='utf-8').write(html); print(len(html) // 1024, 'KB')
