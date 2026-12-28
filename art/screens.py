"""Packs the new screens into one HTML file, CSS only.  py -3 -I screens.py <folder with pictures> <out.html>"""
import base64, os, re, sys
src, out = sys.argv[1:3]
b64 = lambda n: base64.b64encode(open(os.path.join(src, n), 'rb').read()).decode()
img = lambda n: f'url(data:image/webp;base64,{b64(n)})'
SHEET = dict(staff=(0, 0, 2, 3), robe=(2, 0, 2, 3), sword=(4, 0, 1, 3), wand=(5, 0, 1, 2), hood=(6, 0, 2, 2), boots=(8, 0, 2, 2), helm=(10, 0, 2, 2), shield=(6, 2, 2, 2), tome=(8, 2, 2, 2), ring=(5, 2, 1, 1), ring2=(4, 3, 1, 1), amulet=(5, 3, 1, 1), red=(0, 3, 1, 1), blue=(1, 3, 1, 1), scroll=(2, 3, 1, 1), gold=(3, 3, 1, 1), axe=(10, 2, 2, 3))
CX, CY, CW, CH = 200, 120, 500, 750                 # where the wizard's pictures sit on the camp picture
FX, FY = 858, 700                                   # foot of the camp fire


def film(name, w, h, n, cols, k=1):
    return f'@keyframes {name}{{' + ''.join(f'{i / n * 100:.4f}%{{background-position:{-(i % cols) * w * k:g}u {-(i // cols) * h * k:g}u}}' for i in range(n)) + (f'100%{{background-position:{-((n - 1) % cols) * w * k:g}u {-((n - 1) // cols) * h * k:g}u}}' if name == 'rise' else '') + '}'


def item(k, x, y, tip=None, cls='', S=50, side='l'):
    c, r, w, h = SHEET[k]; t = ''
    if tip: kind, name, *rows = tip; t = f'<div class="tip {kind} {side}"><b>{name}</b>' + ''.join(f'<i class="{dict([('+', 'good'), ('-', 'bad')])[r_[0]]}">{r_[1:]}</i>' if r_[0] in '-+' else f'<i>{r_}</i>' for r_ in rows) + '</div>'
    return f'<div class="it {cls}" tabindex="0" style="left:{x}u;top:{y}u;width:{w * S}u;height:{h * S}u"><p style="background-position:{-c * S}u {-r * S}u"></p>{t}</div>'


def minimap():
    iso = lambda x, y: f'{(x + y) * 7:.1f},{(x - y) * 3.5:.1f}'
    walls = [[(0, 3), (0, 0), (6, 0), (6, 2)], [(6, 4), (6, 7), (4, 7)], [(2, 7), (0, 7), (0, 5)], [(6, 2), (10, 2), (10, -2), (12, -2)], [(6, 4), (12, 4), (12, 0), (14, 0), (14, -2)], [(12, -2), (11, -2), (11, -8), (15, -8)], [(17, -8), (18, -8), (18, -2), (14, -2)], [(2, 7), (2, 11), (0, 11), (0, 13)], [(4, 7), (4, 11), (7, 11), (7, 13)], [(0, 5), (-5, 5)], [(0, 3), (-5, 3)]]
    pil = [(13, -6), (16, -6), (13, -4), (16, -4), (1.6, 1.6), (4.4, 1.6), (1.6, 5.4), (4.4, 5.4)]
    s = ''.join(f'<polyline points="{" ".join(iso(*p) for p in w)}"/>' for w in walls) + ''.join(f'<polyline points="{iso(x-.35,y)} {iso(x,y-.35)} {iso(x+.35,y)} {iso(x,y+.35)} {iso(x-.35,y)}"/>' for x, y in pil)
    s += ''.join(f'<polyline class="st" points="{iso(4.2 + i * .45, 6.7)} {iso(4.2 + i * .45, 5.9)}"/>' for i in range(4)); x, y = 3.2, 3.4
    return f'<svg class="map" viewBox="-24 -50 178 146"><g>{s}</g><path class="me" d="M{(x + y) * 7 - 4:.0f} {(x - y) * 3.5 + 3:.0f}l4-9 4 9-4-2z"/></svg>'


hud = '<div class="hud"></div>' + item('red', 596, 826, S=51) + ''.join(item('red', 596 + 51 * i, 826, S=51) for i in (1, 2)) + item('blue', 749, 826, S=51) + item('blue', 800, 826, S=51) + item('scroll', 902, 826, S=51) + ''.join(f'<em class="key" style="left:{599 + 51 * i}u">{i + 1}</em>' for i in range(8)) + '<div class="spell" style="left:468u"><s class="bolt"></s></div><div class="spell" style="left:1074u"><s class="shield_"></s></div><div class="xp"><s></s></div>'
rows = lambda l: ''.join(f'<div class="st_" style="top:{218 + i * 52}u"><span>{a}</span><b>{v}</b></div>' for i, (a, v) in enumerate(l))
facts = ''.join(f'<div class="fact" style="top:{478 + i * 33}u"><span>{a}</span><b class="{c}">{v}</b></div>' for i, (a, v, c) in enumerate((('Life', '41 / 52', ''), ('Mana', '58 / 66', ''), ('Armour', '9', ''), ('Firebolt damage', '4 to 11', 'mag'), ('Resist fire', '12%', 'mag'), ('Resist cold', '0%', ''))))
pack = [('sword', 1040, 500, ('plain', 'Notched Short Sword', 'Damage 2 to 6', '-Worn: 9 of 24 durability', 'Needs 18 Might', 'Sells for 11 gold')), ('helm', 1090, 500, ('plain', 'Rusty Kettle Helm', 'Armour 3', '-Worn: 6 of 20 durability', 'Sells for 8 gold')), ('tome', 1190, 500, ('plain', 'Book of Frost Ring', 'Teaches a new spell', '-Needs 28 Lore')), ('axe', 1290, 500, ('mag', 'Unknown Axe', '-Not identified', 'Read a scroll, or ask the hermit')), ('wand', 1390, 500, ('mag', 'Brittle Bone Wand', '-Firebolt costs 1 less mana', '-Breaks twice as fast')), ('red', 1440, 500, ('plain', 'Small Healing Draught', 'Restores some life')), ('red', 1490, 500, None), ('blue', 1440, 550, ('plain', 'Small Mana Draught', 'Restores some mana')), ('scroll', 1490, 550, ('plain', 'Scroll of Naming', 'Identifies one item')), ('gold', 1040, 650, ('plain', '187 gold')), ('gold', 1440, 600, ('plain', '42 gold')), ('shield', 1090, 600, ('plain', 'Splintered Round Shield', 'Armour 4', '-Worn: 3 of 18 durability', '-A wizard with a great staff cannot carry it'))]
worn = [('staff', 1070, 200, ('mag', 'Moonlit Great Staff of Cinders', 'Damage 4 to 9, two-handed', '+Plus 8 mana', '+Firebolt: plus 2 damage', '-Heavy: you walk a little slower', 'Durability 31 of 40', 'Needs 24 Lore')), ('robe', 1240, 200, ('plain', 'Traveller\'s Robe', 'Armour 5', 'Durability 17 of 24')), ('hood', 1240, 84, ('plain', 'Wool Cowl', 'Armour 1')), ('boots', 1240, 366, ('mag', 'Sexton\'s Boots', 'Armour 3', '+The dead notice you later')), ('ring', 1095, 390, ('mag', 'Ring of Embers', '+Resist fire 12%')), ('amulet', 1385, 118, ('rare', 'The Drowned Bell', '+Plus 1 to all spells', '+Light reaches further', '-You take 2 more damage from the dead', '"It rings when they are near."'))]
goods = ''.join(item(k, x, y, t, 'open' if k == 'staff' else '') for k, x, y, t in worn) + ''.join(item(k, x, y, t) for k, x, y, t in pack)

css = f'''
:root{{--u:min(1px,100vw/1600)}}*{{box-sizing:border-box}}
html{{overflow-x:clip}}body{{margin:0;overflow-x:clip;background:#050506;color:#cbb994;font:17u/1.45 "Palatino Linotype","Book Antiqua",Palatino,Georgia,serif}}
.s{{position:relative;width:1600u;height:900u;margin:0 auto 70u;overflow:hidden;isolation:isolate}}.s>*{{position:absolute}}.full{{left:0;top:0;width:100%;height:100%;background-size:100% 100%;pointer-events:none}}
h2{{width:1600u;margin:0 auto;padding:26u 8u 12u;font-size:21u;font-weight:400;color:#8f8166}}h2 b{{color:#d8c49a;font-weight:400}}
.camp{{background-image:{img('camp.webp')}}}.lit{{background-image:{img('camp2.webp')};animation:flick 2.9s linear infinite}}
@keyframes flick{{0%{{opacity:.25}}7%{{opacity:.7}}12%{{opacity:.3}}21%{{opacity:.05}}30%{{opacity:.5}}36%{{opacity:.2}}47%{{opacity:.85}}53%{{opacity:.35}}64%{{opacity:.1}}71%{{opacity:.6}}80%{{opacity:.15}}91%{{opacity:.45}}100%{{opacity:.25}}}}
.w{{left:{CX}u;top:{CY}u;width:{CW}u;height:{CH}u;pointer-events:none;background-repeat:no-repeat}}
.sit{{background-image:{img('sit.webp')};background-size:{CW * 10}u auto;animation:sit 2s step-end infinite;transition:opacity .25s}}.up{{background-image:{img('rise.webp')};background-size:{CW * 10}u auto;opacity:0}}.idle{{background-image:{img('idle.webp')};background-size:{CW * 10}u auto;opacity:0}}
{film('sit', CW, CH, 20, 10)}{film('rise', CW, CH, 30, 10)}{film('idle', CW, CH, 20, 10)}@keyframes on{{to{{opacity:1}}}}@keyframes off{{to{{opacity:0}}}}
#w{{opacity:0;pointer-events:none}}#w:checked~.sit{{opacity:0;transition:none}}#w:checked~.up{{opacity:1;animation:rise 2.2s step-end forwards,off .01s 2.25s forwards}}#w:checked~.idle{{animation:on .01s 2.15s forwards,idle 2s 2.15s step-end infinite}}
.fire{{left:{FX - 150}u;top:{FY - 372}u;width:300u;height:382u;background-image:{img('bonfire.webp')};background-size:3600u auto;mix-blend-mode:screen;pointer-events:none;animation:fire 2.4s step-end infinite}}{film('fire', 300, 300 * 224 / 176, 48, 12)}
.mist{{background-image:{img('mist.webp')};background-size:1600u 520u;background-position:0 100%;background-repeat:repeat-x;opacity:.3;animation:mist 95s linear infinite;-webkit-mask:linear-gradient(#0000 48%,#000 70%,#0003);mask:linear-gradient(#0000 48%,#000 70%,#0003)}}@keyframes mist{{to{{background-position:1600u 100%}}}}
.vig{{background:radial-gradient(75% 85% at 50% 58%,#0000 45%,#020305d0)}}
.title{{left:390u;top:26u;width:820u;height:180u;background-image:{img('title.webp')};background-size:100% 100%;filter:drop-shadow(0 6u 14u #000)}}
.pick{{left:330u;top:330u;width:260u;height:440u;cursor:pointer}}#w:focus-visible~.pick{{outline:2u solid #c98b45}}
.hint{{left:0;width:100%;bottom:44u;text-align:center;font-size:23u;color:#cdb98f;text-shadow:0 2u 6u #000;transition:opacity .5s}}#w:checked~.hint{{opacity:0}}
.card{{right:96u;bottom:70u;width:400u;padding:0;text-shadow:0 2u 5u #000,0 0 14u #000;opacity:0;transform:translateY(14u);transition:.7s;pointer-events:none}}#w:checked~.card{{opacity:1;transform:none;transition-delay:1.5s;pointer-events:auto}}
.card h3{{margin:0;font-size:44u;font-weight:400;color:#ecd6a6;line-height:1.1}}.card p{{margin:8u 0 16u;color:#bfae8b}}.card input{{width:100%;height:46u;background:#0a0807d8;border:1u solid #6b5233;color:#ecd6a6;font:20u "Palatino Linotype",Georgia,serif;padding:0 14u}}
.go{{margin-top:12u;height:52u;background:linear-gradient(#5b2314,#30100a);border:1u solid #a4643a;box-shadow:inset 0 0 0 3u #1b0906;color:#f0d6a4;font-size:22u;display:grid;place-items:center}}
video{{left:0;top:0;width:100%;height:100%;object-fit:cover}}
.hud{{left:320u;top:740u;width:960u;height:160u;background-image:{img('hud.webp')};background-size:100% 100%}}
.right{{left:980u;top:20u;width:620u;height:725u;background-image:{img('right.webp')};background-size:100% 100%}}.left{{left:0;top:20u;width:500u;height:725u;background-image:{img('left.webp')};background-size:100% 100%}}
.right,.left,.hud{{filter:drop-shadow(0 10u 18u #000)}}
.it{{outline:0}}.it p{{margin:0;width:100%;height:100%;background-image:{img('items.webp')};background-size:600u 250u;filter:drop-shadow(0 4u 4u #000c)}}.it:hover p{{filter:brightness(1.35) drop-shadow(0 4u 4u #000c)}}
.tip{{position:absolute;z-index:9;right:calc(100% + 14u);top:-6u;width:max-content;max-width:330u;padding:13u 18u;background:#070605f2;border:1u solid #5d4a30;box-shadow:0 8u 26u #000;text-align:center;opacity:0;pointer-events:none;transition:opacity .12s}}
.tip b{{display:block;font-weight:400;font-size:20u;color:#e6dcc6}}.tip i{{display:block;font-style:normal;color:#b5a88d}}.tip .good{{color:#8fb2ea}}.tip .bad{{color:#c26a52}}.mag b,b.mag{{color:#8fb2ea}}.rare b{{color:#dca94a}}
.it:hover,.it:focus{{z-index:20}}.it:hover .tip,.it:focus .tip,.open .tip{{opacity:1}}.s:has(.it:hover) .open:not(:hover) .tip{{opacity:0}}
.key{{top:826u;font:12u Georgia,serif;color:#cbb994;text-shadow:0 1u 2u #000,0 0 3u #000;pointer-events:none}}
.spell{{top:822u;width:58u;height:58u;overflow:hidden}}.spell s{{position:absolute;inset:7u}}.bolt{{background:radial-gradient(circle at 64% 36%,#fff3c8 0 9%,#ffb23e 20%,#d8480f 34%,#0000 52%),linear-gradient(45deg,#0000 22%,#a92d0a88 45%,#f0851f 62%,#0000 63%);filter:blur(.8u)}}.shield_{{border-radius:50%;background:radial-gradient(circle,#0000 38%,#5f8fe066 52%,#b9d4ff 62%,#2c4f9a 68%,#0000 72%)}}
.xp{{left:560u;top:806u;width:480u;height:9u;background:#060505;border:1u solid #4a3b28}}.xp s{{display:block;width:63%;height:100%;background:linear-gradient(#e2b45c,#7c4f18)}}
.map{{left:1236u;top:12u;width:352u;height:289u}}.map polyline{{fill:none;stroke:#c98f3a;stroke-width:1;opacity:.62}}.map .st{{stroke:#ffd98a}}.map .me{{fill:#f6ead0}}
.name{{left:24u;top:18u;font-size:19u;color:#c8b48a;text-shadow:0 2u 4u #000}}
.foe{{left:560u;top:22u;width:480u;height:34u;border:1u solid #4a3b28;background:linear-gradient(90deg,#64130d 58%,#0c0808 58%);text-align:center;line-height:32u;color:#ead9b4;text-shadow:0 1u 3u #000}}
.dim{{background:#020205a8}}
.who{{left:60u;top:92u;width:380u;height:62u;padding:6u 18u;text-align:center;line-height:1.2;color:#e8d5a8;font-size:22u}}.who small{{display:block;font-size:16u;color:#a89878}}
.pts{{left:60u;top:177u;width:380u;text-align:center;color:#e0a950;text-shadow:0 2u 3u #000}}.st_{{left:64u;width:376u;height:36u;margin-top:-8u;line-height:36u;text-shadow:0 2u 3u #000;font-size:20u}}.st_ b{{position:absolute;left:236u;width:84u;text-align:center;font-weight:400;color:#f0dfb8}}.st_:after{{content:"+";position:absolute;right:8u;top:4u;width:28u;height:28u;line-height:25u;text-align:center;background:linear-gradient(#6d2a18,#34120b);border:1u solid #a4643a;color:#ffdc9c}}
.fact{{left:80u;width:340u}}.fact b{{float:right;font-weight:400;color:#f0dfb8}}.fact b.mag{{color:#8fb2ea}}
.gold{{left:1040u;top:702u;width:500u;text-align:center;color:#dcae58;text-shadow:0 1u 3u #000;font-size:16u}}
@media(prefers-reduced-motion:reduce){{.lit,.fire,.mist{{animation:none}}}}
'''
css = re.sub(r'(?<![\w#.;/+=])(-?\d*\.?\d+)u\b', r'calc(var(--u)*\1)', css)
body = f'''
<h2><b>Start screen.</b> Click the wizard by the fire.</h2>
<div class="s"><div class="full camp"></div><div class="full lit"></div><input type="checkbox" id="w" aria-label="Choose the wizard"><div class="w sit"></div><div class="fire"></div><div class="w up"></div><div class="w idle"></div><div class="full mist"></div><div class="full vig"></div><div class="title" role="img" aria-label="Vessenmoor"></div><label class="pick" for="w"></label><div class="hint">Choose who goes down</div><div class="card"><h3>Wizard</h3><p>Weak in the arm and slow to heal. The dead burn all the same.</p><input value="Osric" aria-label="Name"><div class="go">Enter Vessenmoor</div></div></div>
<h2><b>The first dungeon.</b> The rooms are drawn new for every game.</h2>
<div class="s"><video autoplay loop muted playsinline poster="data:image/webp;base64,{b64('still.webp')}" src="data:video/mp4;base64,{b64('crypt.mp4')}"></video><div class="name">Under the chapel, level 1</div><div class="foe">Risen Sexton</div>{minimap()}{hud}</div>
<h2><b>Inventory and level-up.</b> Point at the items.</h2>
<div class="s"><div class="full" style="background-image:{img('still.webp')}"></div><div class="full dim"></div><div class="left"></div><div class="right"></div><div class="who">Osric<small>Wizard, level 3</small></div><div class="pts">4 points to place</div>{rows((('Might', 12), ('Lore', 31), ('Grace', 16), ('Grit', 21)))}{facts}{hud}{goods}<div class="gold">229 gold</div></div>'''
body = re.sub(r'(style="[^"]*")', lambda m: re.sub(r'(?<=[:\s])(-?\d*\.?\d+)u\b', r'calc(var(--u)*\1)', m[1]) if len(m[1]) < 400 else m[1], body)
html = f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vessenmoor: start screen, dungeon, inventory</title><style>{css}</style></head><body>{body}</body></html>'
open(out, 'w', encoding='utf-8').write(html); print(len(html) // 1024, 'KB')
