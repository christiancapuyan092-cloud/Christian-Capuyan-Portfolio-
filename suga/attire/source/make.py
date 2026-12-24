#!/usr/bin/env python3
"""Draws Suga's attire: lit cloth from flat shapes. Needs numpy, scipy and pillow.
Every piece shares one frame: 1600 x 1300 px, chin at (800, 200), face 300 px wide.
Each attire is two pictures: <id>-back.webp goes behind the neck, <id>.webp in front."""
import sys, os
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as G, shift as SH, map_coordinates
W, H, CX, CY = 1600, 1300, 800, 200
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
rng = np.random.default_rng(4)
def noise(sx, sy, seed=0):
    n = G(np.random.default_rng(seed).standard_normal((H, W)).astype(np.float32), (sy, sx)); return n / n.std()
def smooth(p, n=14, closed=True):
    p = np.array(p, float); m = len(p); o = []
    for i in range(m if closed else m - 1):
        a, b, c, d = (p[(i + k) % m] if closed else p[min(max(i + k, 0), m - 1)] for k in (-1, 0, 1, 2))
        for t in np.linspace(0, 1, n, endpoint=False): o.append(.5 * (2*b + (c-a)*t + (2*a-5*b+4*c-d)*t*t + (3*b-a-3*c+d)*t**3))
    return o
def fill(p):
    k = 2; im = Image.new('L', (W*k, H*k)); ImageDraw.Draw(im).polygon([((CX+x)*k, (CY+y)*k) for x, y in p], fill=255)
    return np.asarray(im.resize((W, H), Image.LANCZOS), np.float32) / 255
def line(p, w):
    k = 2; im = Image.new('L', (W*k, H*k)); ImageDraw.Draw(im).line([((CX+x)*k, (CY+y)*k) for x, y in p], fill=255, width=int(w*k), joint='curve')
    return np.asarray(im.resize((W, H), Image.LANCZOS), np.float32) / 255
def mir(p): return [(-x, y) for x, y in p][::-1]
rgb = lambda h: (np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], np.float32) / 255) ** 2.2
LIGHT = np.array([-.34, -.52, .78]); LIGHT /= np.linalg.norm(LIGHT)
class Cloth:
    def __init__(s): s.c = np.zeros((H, W, 3), np.float32); s.a = np.zeros((H, W), np.float32)
    def add(s, m, color, height=0, bevel=5, lift=0, spec=0, weave=.02, shade=1., soft=26, amb=.42, drop=(6, 10)):
        """m: mask, height: relief in px, bevel: rounded edge, lift: shadow thrown on what lies below"""
        if lift:
            sh = G(SH(m, (drop[1], drop[0]), order=1), 9) * .6 + G(m, 22) * .4
            s.c *= (1 - lift * np.clip(sh, 0, 1) * (1 - m))[..., None]
        h = np.asarray(height, np.float32) + G(m, max(bevel, .6)) * bevel * 2.2
        gy, gx = np.gradient(h) if h.ndim == 2 else (np.zeros((H, W)),) * 2
        n = np.stack([-gx, -gy, np.ones((H, W))], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
        d = np.clip(n @ LIGHT, 0, 1) / LIGHT[2]; hv = LIGHT + [0, 0, 1]; hv = hv / np.linalg.norm(hv)
        l = amb + (1 - amb) * d ** shade + spec * np.clip(n @ hv, 0, 1) ** soft
        l = l * (1 + weave * (noise(.6, .6, 1) * .7 + noise(.5, 3, 2) * .5 + noise(3, .5, 3) * .5))
        col = color if getattr(color, 'ndim', 1) == 3 else np.broadcast_to(color, (H, W, 3))
        s.c = s.c * (1 - m[..., None]) + col * l[..., None] * m[..., None]; s.a = np.maximum(s.a, m)
    def stitch(s, p, w=2, k=.35, m=None):
        q = line(p, w) * (1 if m is None else m); s.c *= (1 - k * G(q, .7))[..., None]
    def dark(s, m, k): s.c *= (1 - k * m)[..., None]
    def save(s, name):
        v = np.clip(s.c / np.maximum(s.a, 1e-3)[..., None] * (s.a > 0)[..., None] if False else s.c, 0, 1) ** (1/2.2)
        a = np.clip(s.a, 0, 1); im = np.dstack([v, a]); Image.fromarray((im * 255 + .5).astype(np.uint8), 'RGBA').save(os.path.join(OUT, name + '.webp'), quality=86, alpha_quality=92, method=6)
def creases(lines, amp, width):
    h = np.zeros((H, W), np.float32)
    for p in lines: h -= G(line(smooth(p, closed=False), 3), width) * width * 2.5 * amp
    return h
# ---- the body everything hangs on ----
def body(sh=390, slope=135, arm=478, waist=0):
    half = [(112, 0), (150, 34), (240, 66), (sh-60, slope-28), (sh-8, slope-8), (sh+34, slope+44), (arm-22, slope+170), (arm-2, slope+360), (arm+10, slope+700), (arm+16, 1300), (arm+16, 1500)]
    m = fill(smooth([*mir(half), *half], 14)); return m * (1 - fill([(-112, -90), (-114, 0), (-72, 54), (0, 88), (72, 54), (114, 0), (112, -90)]))
def form(m, sh=390, slope=135, k=1.):
    t = np.clip(np.abs(xx-CX) / 520, 0, 1); chest = 150 * np.sqrt(np.clip(1 - t**2.2, 0, 1))
    dip = -26 * np.exp(-((np.abs(xx-CX) - 268) / 34) ** 2) * np.clip((yy-CY-slope-120) / 160, 0, 1)
    top = -90 * np.exp(-np.clip(yy - CY - 20 - np.abs(xx-CX)*.27, 0, None) / 42)
    fold = noise(26, 90, 11) * 1.5 + noise(60, 34, 12) * 1.7
    pulls = creases([[(x*s, y) for x, y in q] for s in (-1, 1) for q in ([(270, 300), (215, 330), (160, 400)], [(275, 330), (225, 390), (190, 470)], [(300, 420), (350, 470), (400, 480)], [(300, 560), (350, 590), (420, 585)], [(330, 700), (400, 690), (455, 720)], [(280, 480), (240, 580), (225, 700)])], .8, 9)
    return (chest + dip + top + fold + pulls) * k
def armhole(c, m, sh=390, slope=135, k=.5):
    for s in (-1, 1):
        p = smooth([(s*(sh-58), slope-22), (s*(sh-50), slope+60), (s*(sh-66), slope+160), (s*(sh-108), slope+240)], closed=False); c.stitch(p, 3, k, m)
        c.dark(G(line(smooth([(s*(sh-108), slope+235), (s*(sh-112), slope+420), (s*(sh-104), slope+700), (s*(sh-100), 1130)], closed=False), 8), 7) * m * np.clip((yy-CY-slope-200)/260, .15, 1), .62)
# ---- parts ----
NECK = 118
def collar_back(c, col, dy=0, w=NECK, spec=0):
    c.add(fill(smooth([(x, y+dy) for x, y in [(-w-14, 26), (-w-4, -34), (-w*.6, -62), (0, -70), (w*.6, -62), (w+4, -34), (w+14, 26), (w*.6, 90), (0, 116), (-w*.6, 90)]])), col, height=-60*((xx-CX)/w)**2, bevel=3, spec=spec, amb=.36)
    c.dark(np.clip((yy-CY+20-dy)/110, 0, 1), .62)
def shirt_collar(c, col, spread=1., open_=0, lift=.45):
    """two leaves meeting at the button; open_ lets the throat show"""
    for s in (1, -1):
        b = 92 + open_
        leaf = [(s*(NECK+8), -26), (s*(NECK+24), 6), (s*(NECK+14), 60), (s*92*spread, 196), (s*(8+open_*.12), b+4), (s*(2+open_*.1), b-12), (s*(NECK*.62), 52-open_*.1), (s*(NECK-3), -8)]
        m = fill(leaf); m = np.clip(G(m, 1.1), 0, 1)
        c.add(m, col, height=9*G(m, 14) - .00042*(xx-CX-s*70)**2 + noise(40, 40, 21)*.6, bevel=4, lift=lift, weave=.012, amb=.55)
        e = [(s*(NECK+12), 58), (s*(92*spread-3), 184), (s*(16+open_*.12), b+2)]; c.stitch(e, 1.4, .13, m)
def shirt(c, col, m=None, buttons=0, btn='#e9e9e6'):
    v = fill([(-128, 22), (-72, 56), (0, 88), (72, 56), (128, 22), (190, 300), (170, 1130), (-170, 1130), (-190, 300)]) if m is None else m
    c.add(v, col, height=70*np.sqrt(np.clip(1-((xx-CX)/420)**2, 0, 1)) + noise(14, 90, 31)*1.3 + noise(50, 40, 32)*.8, bevel=1, weave=.012, amb=.55)
    if buttons:
        for x in (-20, 20): c.stitch([(x, 100), (x, 1130)], 1.6, .16, v)
        for y in range(170, 1130, 132): button(c, 0, y, 10, btn)
def button(c, x, y, r, col):
    a = np.linspace(0, 6.283, 40); m = fill([(x+r*np.cos(t), y+r*np.sin(t)) for t in a])
    c.add(m, rgb(col), bevel=3, lift=.4, spec=.35, weave=0, drop=(2, 3))
    for i in (-1, 1):
        for j in (-1, 1): c.dark(fill([(x+i*r*.27+r*.13*np.cos(t), y+j*r*.27+r*.13*np.sin(t)) for t in a]), .75)
def tie(c, col, stripe=None, knot=1.):
    k = [(-37*knot, 72), (0, 66), (37*knot, 72), (24*knot, 142), (0, 150), (-24*knot, 142)]
    bl = [(-23*knot, 138), (23*knot, 138), (40, 330), (56, 640), (66, 1130), (-66, 1130), (-56, 640), (-40, 330)]
    base = rgb(col); u = (xx-CX) + (yy-CY); tex = np.broadcast_to(base, (H, W, 3)).copy()
    rib = 1 + .10*np.sin((xx-yy)*1.1)[..., None]; tex = tex*rib
    if stripe:
        for off, wd in ((0, 15), (24, 3)): b = 1/(1+np.exp(-(wd/2-np.abs(((u*.72+off) % 92)-46))*1.2)); tex = tex*(1-b[..., None]) + rgb(stripe)*b[..., None]
    c.add(fill(smooth(bl, 5) if False else bl), tex, height=34*np.sqrt(np.clip(1-((xx-CX)/72)**2, 0, 1)) + creases([[(0, 140), (5, 230), (2, 340)]], 1.6, 7) + noise(30, 80, 41), bevel=3, lift=.55, spec=.16, weave=.02, soft=16)
    m = np.clip(G(fill(smooth(k, 8)), 1.2), 0, 1)
    c.add(m, tex[:, ::-1] if stripe else tex, height=26*np.sqrt(np.clip(1-((xx-CX)/46)**2, 0, 1)) + creases([[(-14, 80), (-6, 142)], [(16, 78), (8, 144)]], .6, 5), bevel=5, lift=.6, spec=.2, weave=.02, soft=16)
def bow(c, col):
    for s in (1, -1): m = fill(smooth([(s*10, 88), (s*60, 58), (s*112, 54), (s*118, 96), (s*112, 142), (s*60, 134), (s*10, 112)])); c.add(m, rgb(col), height=22*G(m, 16)+creases([[(s*14, 98), (s*50, 90), (s*88, 84)], [(s*14, 104), (s*54, 110), (s*90, 118)]], 1.2, 6), bevel=5, lift=.5, spec=.3, soft=18)
    c.add(fill(smooth([(-17, 80), (17, 80), (19, 100), (17, 122), (-17, 122), (-19, 100)])), rgb(col), height=16*np.sqrt(np.clip(1-((xx-CX)/22)**2, 0, 1)), bevel=5, lift=.5, spec=.3, soft=18)
def jacket(c, col, v=700, lapel=1., notch='notch', satin=None, sh=390, slope=135, arm=478, spec=.09, button_=True, pin=None, pocket=True, gap=0):
    """v: where the fronts cross, measured down from the chin"""
    m = body(sh, slope, arm); base = rgb(col); lc = rgb(satin) if satin else base
    vee = fill([(-150-gap, -80), (-150-gap, 26), (-118-gap*.6, 200), (0, v), (118+gap*.6, 200), (150+gap, 26), (150+gap, -80)])
    m = m * (1-vee); fm = form(m, sh, slope)
    pin_ = None
    if pin: q = np.exp(-((((xx-CX) % 34)-17)/1.3)**2)*.55; pin_ = base*(1-q[..., None]) + rgb(pin)*q[..., None]
    c.add(m, pin_ if pin else base, height=fm, bevel=5, lift=.55, spec=spec, weave=.05, amb=.3)
    armhole(c, m, sh, slope)
    c.stitch([(0, v), (-10, v+120), (-26, 1130)], 4, .75, m); c.dark(G(line([(4, v), (-6, v+120), (-22, 1130)], 10), 8)*m, .55)
    w = 1.*lapel
    for s in (-1, 1):  # the left front (viewer's right) lies on top
        if notch == 'shawl': p = smooth([(s*(148+gap), 14), (s*(182*w+gap), 90), (s*196*w, 250), (s*150*w, 460), (s*6, v+8), (s*0, v-4), (s*64, 380), (s*(116+gap*.6), 200), (s*(136+gap), 60)], 10)
        elif notch == 'peak': p = [(s*(118+gap*.6), 196), (s*(144+gap), 104), (s*(182+gap), 150), (s*262*w, 104), (s*236*w, 250), (s*160*w, 470), (s*70*w, 640), (s*4, v+6), (s*0, v-6)]
        else: p = [(s*(118+gap*.6), 196), (s*(146+gap), 96), (s*(178+gap), 168), (s*238*w, 186), (s*226*w, 260), (s*158*w, 470), (s*74*w, 620), (s*4, v+6), (s*0, v-6)]
        lm = np.clip(G(fill(p), 1.3), 0, 1)
        c.add(lm, pin_ if pin else lc, height=fm*.55+12*G(lm, 20)+s*(xx-CX)*.10, bevel=6, lift=.62, spec=.26 if satin else spec, weave=.02 if satin else .05, amb=.34, soft=14)
        if notch != 'shawl':
            cp = [(s*(150+gap*.9), 10), (s*(136+gap), 62), (s*(140+gap), 118), (s*(180+gap), 172), (s*(232+gap*.4), 142), (s*(214+gap*.6), 92), (s*(178+gap*.9), 40), (s*(162+gap), 14)]
            cm = np.clip(G(fill(cp), 1.3), 0, 1); c.add(cm, pin_ if pin else base, height=fm*.4+10*G(cm, 14), bevel=6, lift=.55, spec=spec, weave=.05, amb=.34)
        if not satin: c.stitch([(q[0]*.985, q[1]) for q in p[3:-1]], 1.5, .22, lm)
    if button_: button(c, -4, v+46, 17, '#15161a' if col < '#777777' else '#5a4632')
    if pocket:
        pm = fill([(196, 372), (322, 352), (326, 380), (200, 401)]); c.add(pm, base, height=fm, bevel=3, lift=.5, weave=.05, amb=.36)
def hanky(c, col='#f4f4f2'):
    m = fill([(214, 372), (222, 338), (246, 356), (262, 326), (284, 348), (304, 334), (310, 357)]); c.add(m, rgb(col), height=creases([[(235, 345), (240, 372)], [(266, 330), (270, 368)], [(292, 342), (292, 362)]], 1, 5), bevel=3, lift=.4, amb=.5)
    pm = fill([(196, 372), (322, 352), (323, 358), (197, 379)]); c.dark(G(pm, 2), .35)
# ---- wardrobe ----
WHITE = rgb('#f1f2f3'); LAWN = '#eee6d2'
def suit(col, tie_, stripe=None, shirt_='#f1f2f3', pin=None, hk=False, spec=.09):
    b = Cloth(); collar_back(b, rgb(shirt_)); c = Cloth(); shirt(c, rgb(shirt_)); tie(c, tie_, stripe); shirt_collar(c, rgb(shirt_)); jacket(c, col, pin=pin, spec=spec)
    if hk: hanky(c)
    return b, c
def tuxedo():
    b = Cloth(); collar_back(b, WHITE); c = Cloth(); shirt(c, WHITE)
    for x in (-84, -66, -48, 48, 66, 84): c.stitch([(x, 120), (x*.6, 700)], 2, .16)
    for y in (240, 350, 460): button(c, 0, y, 9, '#17181b')
    bow(c, '#141519'); shirt_collar(c, WHITE, spread=1.05)
    k = Cloth(); k.c, k.a = c.c, c.a; bow(k, '#141519'); jacket(k, '#17181c', satin='#0e0f12', notch='shawl'); return b, k
def barong(col='#efe8d6', mandarin=False):
    b = Cloth(); collar_back(b, rgb(col)); c = Cloth(); m = body(); fm = form(m)
    u = np.abs(xx-CX); y = yy-CY; cloth = np.broadcast_to(rgb(col), (H, W, 3)).copy(); sl = 1+.035*np.sin(yy*1.7)+.03*np.sin(xx*1.5); cloth = cloth*sl[..., None]
    thread = rgb('#b79a5c'); e = np.zeros((H, W), np.float32)
    band = lambda a, z: ((u > a) & (u < z)).astype(np.float32)
    # embroidered panels: rows of diamonds, leaves and dots down the front
    for cxk, hw, per in ((78, 30, 118), (156, 26, 118)):
        t = (y+(cxk == 156)*59) % per-per/2; q = np.abs(u-cxk)/hw+np.abs(t)/(per*.40)
        e = np.maximum(e, ((q < 1) & (q > .82)).astype(np.float32)); e = np.maximum(e, ((q < .62) & (np.sin((xx+yy)*.9) > -.1)).astype(np.float32)*.8); e = np.maximum(e, ((q < .24)).astype(np.float32))
        for d in (-1, 1): e = np.maximum(e, (np.hypot(u-cxk-d*hw*.86, (np.abs(t)-per/2)*.9) < 5).astype(np.float32))
    for a in (40, 117, 194): e = np.maximum(e, band(a-1.4, a+1.4)); e = np.maximum(e, (np.abs(u-a-7*np.sin(y*.105)) < 1.7).astype(np.float32)*.9)
    e *= (y > 118)*np.clip(1-(y-960)/160, 0, 1); e = G(e, .8); cloth = cloth*(1-.62*e[..., None])+thread*.62*e[..., None]
    c.add(m, cloth, height=fm*.9+e*2.2, bevel=5, weave=.03, amb=.5); armhole(c, m, k=.28)
    pl = fill([(-24, 80), (24, 80), (24, 560), (0, 586), (-24, 560)]); lat = ((np.sin((xx+yy)*.42) > .55) | (np.sin((xx-yy)*.42) > .55)).astype(np.float32); pc = cloth*(1-.5*G(lat, .7)[..., None])+thread*.5*G(lat, .7)[..., None]
    c.add(pl, pc, height=fm*.8, bevel=3, lift=.22, amb=.5)
    for yb in (176, 296, 416, 520): button(c, 0, yb, 10, '#f3eee2')
    if mandarin:
        for s in (1, -1): cm = fill(smooth([(s*(NECK+6), -14), (s*(NECK+14), 34), (s*70, 100), (s*8, 128), (s*7, 84), (s*64, 58), (s*(NECK-6), -2)], 8)); c.add(cm, pc, height=8*G(cm, 12), bevel=4, lift=.3, amb=.52)
    else: shirt_collar(c, rgb(col), spread=1.02, lift=.3)
    return b, c
def polo(col, buttons=True, tie_=None, stripe=None):
    b = Cloth(); collar_back(b, rgb(col)); c = Cloth(); m = body(); fm = form(m); c.add(m, rgb(col), height=fm, bevel=5, weave=.02, amb=.48); armhole(c, m, k=.28)
    for x in (-22, 22): c.stitch([(x, 104), (x, 1130)], 1.7, .2, m)
    if not tie_:
        for y in range(196, 1130, 132): button(c, 0, y, 10, '#e9e9e6')
    pk = [(150, 390), (292, 378), (296, 520), (226, 548), (156, 532), (150, 390)]; c.stitch(pk, 2, .28, m)
    if tie_: tie(c, tie_, stripe)
    shirt_collar(c, rgb(col)); return b, c
F_ = dict(sh=352, slope=128, arm=428)
def blazer(col, top, scoop=True, notch='notch', shell=None):
    b = Cloth(); c = Cloth()
    if scoop: collar_back(b, rgb(col), dy=26, w=134)
    if scoop:  # round-neck shell under the blazer
        v = fill(smooth([(-146, 60), (-136, 124), (-84, 196), (0, 222), (84, 196), (136, 124), (146, 60), (200, 300), (150, 900), (0, 1120), (-150, 900), (-200, 300)], 10)); shirt(c, rgb(top), v)
        c.stitch(smooth([(-150, 128), (-88, 204), (0, 231), (88, 204), (150, 128)], closed=False), 1.6, .18, v)
    else: collar_back(b, rgb(top)); shirt(c, rgb(top), buttons=1); shirt_collar(c, rgb(top), open_=0)
    jacket(c, col, v=640, lapel=.92, notch=notch, pocket=False, gap=0, **F_); return b, c
def blouse(col, bowtie=False):
    b = Cloth(); collar_back(b, rgb(col)); c = Cloth(); m = body(**F_); fm = form(m, F_['sh'], F_['slope']); c.add(m, rgb(col), height=fm+noise(12, 80, 51)*1.2, bevel=5, weave=.012, amb=.5, spec=.04); armhole(c, m, F_['sh'], F_['slope'], .25)
    for x in (-20, 20): c.stitch([(x, 104), (x, 1130)], 1.6, .18, m)
    for y in range(196, 1130, 126): button(c, 0, y, 9, '#ece9e2')
    shirt_collar(c, rgb(col), spread=.96); return b, c
def toga(col='#15161b', hood='#e8c14a'):
    b = Cloth(); collar_back(b, WHITE); c = Cloth(); shirt(c, WHITE); tie(c, '#1b1c22'); shirt_collar(c, WHITE)
    m = body(410, 140, 520)*(1-fill([(-150, -80), (-146, 26), (-96, 200), (0, 372), (96, 200), (146, 26), (150, -80)])); fm = form(m, 410, 140)+creases([[(s*x, 170), (s*(x+14), 600), (s*(x+26), 1130)] for s in (-1, 1) for x in (90, 150, 215, 290, 370)], 1.5, 11)
    c.add(m, rgb(col), height=fm, bevel=6, lift=.55, weave=.03, amb=.3, spec=.05, soft=10); c.stitch([(0, 372), (0, 1130)], 3, .7, m)
    for s in (-1, 1):
        p = smooth([(s*146, 6), (s*196, 40), (s*204, 180), (s*150, 380), (s*8, 640), (s*0, 560), (s*76, 330), (s*106, 190), (s*138, 60)], 10); q = np.clip(G(fill(p), 1.2), 0, 1); c.add(q, rgb(hood), height=fm*.4+16*G(q, 18), bevel=6, lift=.6, spec=.16, soft=12, amb=.4)
    return b, c
ALL = {
 'suit-black': lambda: suit('#1d1e23', '#8c1524'), 'suit-navy': lambda: suit('#1f2b4a', '#274a94', '#dfe6f2'), 'suit-charcoal': lambda: suit('#4a4d54', '#23315c', hk=True),
 'suit-pinstripe': lambda: suit('#1c2234', '#a01c2c', shirt_='#dce7f5', pin='#8d95ab'), 'tuxedo': tuxedo,
 'barong': barong, 'barong-mandarin': lambda: barong('#f3eee0', True), 'polo-white': lambda: polo('#f2f3f4'), 'polo-tie': lambda: polo('#f2f3f4', tie_='#1c1e26'),
 'blazer-black': lambda: blazer('#1d1e23', '#f1f0ee'), 'blazer-navy': lambda: blazer('#222f52', '#f1f0ee', scoop=False), 'blazer-cream': lambda: blazer('#dccfb8', '#1c1d21'),
 'blouse-white': lambda: blouse('#f4f3f1'), 'toga': toga}
if __name__ == '__main__':
    for n in sys.argv[1:] or ALL:
        b, c = ALL[n](); b.save(n + '-back'); c.save(n)
