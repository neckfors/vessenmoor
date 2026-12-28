"""Fire and chimney smoke from a small 2D fluid simulation, plus a drifting mist tile. numpy only; run inside Blender."""
import numpy as np


def sample(f, y, x):
    H, W = f.shape; y = np.clip(y, 0, H - 1.001); x = np.clip(x, 0, W - 1.001)
    j, i = y.astype(int), x.astype(int); a, b = y - j, x - i
    return (f[j, i] * (1 - b) + f[j, i + 1] * b) * (1 - a) + (f[j + 1, i] * (1 - b) + f[j + 1, i + 1] * b) * a


def fluid(W, H, frames, warm, sub, buoy, cool, src, curl, wind=0, seed=3):
    """Returns frames x H x W heat (row 0 = bottom). src(t, rng) gives (heat to add, sideways push)."""
    r = np.random.default_rng(seed); u, v, T, p = (np.zeros((H, W)) for _ in range(4)); Y, X = np.mgrid[0:H, 0:W].astype(float); out = []
    for fr in range(warm + frames):
        for s in range(sub):
            add, push = src(fr + s / sub, r); T = np.maximum(T, add); u += push
            v += buoy * T; u += wind * .02
            w = np.gradient(v, axis=1) - np.gradient(u, axis=0); gy, gx = np.gradient(np.abs(w)); n = np.hypot(gx, gy) + 1e-5
            u += curl * (gy / n) * w; v -= curl * (gx / n) * w
            by, bx = Y - v, X - u; u, v, T = sample(u, by, bx) * .995, sample(v, by, bx) * .995, sample(T, by, bx)
            T = np.maximum(0, T - cool * (.35 + T * T))
            d = np.zeros_like(u); d[1:-1, 1:-1] = (u[1:-1, 2:] - u[1:-1, :-2] + v[2:, 1:-1] - v[:-2, 1:-1]) * .5
            for _ in range(36): p[1:-1, 1:-1] = (p[1:-1, 2:] + p[1:-1, :-2] + p[2:, 1:-1] + p[:-2, 1:-1] - d[1:-1, 1:-1]) * .25
            u[1:-1, 1:-1] -= (p[1:-1, 2:] - p[1:-1, :-2]) * .5; v[1:-1, 1:-1] -= (p[2:, 1:-1] - p[:-2, 1:-1]) * .5
            v[0] = 0; u[:, 0] = u[:, -1] = 0
        if fr >= warm: out.append(T.copy())
    return np.array(out)


def loop(a, n):
    """Fold the frames past n back over the start, so frame n-1 runs into frame 0."""
    k = len(a) - n; o = a[:n].copy()
    for i in range(k): w = (i + .5) / k; w = w * w * (3 - 2 * w); o[i] = a[i] * w + a[n + i] * (1 - w)
    return o


def sheet(frames, cols):
    n, h, w = frames.shape[:3]; rows = -(-n // cols); o = np.zeros((rows * h, cols * w, frames.shape[3]), np.float32)
    for i, f in enumerate(frames): y, x = i // cols * h, i % cols * w; o[y:y + h, x:x + w] = f[::-1]
    return o


def save(arr, path, fmt='WEBP', q=88):
    """arr: top row first, values 0..1 as they should look on screen."""
    import bpy
    h, w, c = arr.shape; im = bpy.data.images.new('VM tmp', w, h, alpha=c == 4, float_buffer=False); im.alpha_mode = 'CHANNEL_PACKED' if c == 4 else 'NONE'
    px = np.ones((h, w, 4), np.float32); px[..., :c] = np.clip(arr, 0, 1); im.pixels.foreach_set(px[::-1].ravel())
    im.filepath_raw = path; im.file_format = fmt; im.save(quality=q); bpy.data.images.remove(im)


def load(path):
    import bpy
    im = bpy.data.images.load(path, check_existing=False); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    return a.reshape(h, w, 4)[::-1].copy()


def flames(n=48):
    W, H = 88, 128; Y, X = np.mgrid[0:H, 0:W].astype(float)
    def src(t, r):
        s = np.zeros((H, W))
        for x0, a, f in ((32, .9, 1.7), (44, 1.15, 1.1), (55, .95, 2.3)):
            k = a * (.72 + .28 * math.sin(t * .23 * f + x0) + r.normal(0, .07)); s = np.maximum(s, k * np.exp(-((X - x0 - math.sin(t * .11 * f) * 3) / 6.5) ** 2 - ((Y - 6) / 4.5) ** 2))
        return s, r.normal(0, .035) * np.exp(-((Y - 25) / 14) ** 2)
    T = loop(fluid(W, H, n + 14, 40, 3, .085, .017, src, .22), n)
    e = np.clip(T, 0, 1.2); base = 1 - .35 * np.exp(-(Y / 7) ** 2)          # colder, bluer at the very root
    rgb = np.stack([np.clip(e * 2.5, 0, 1) ** 1.25, np.clip(e * 1.55 - .16, 0, 1) ** 1.5 * .84, np.clip(e * 1.5 - .75, 0, 1) ** 1.6 * .55], -1)
    return rgb * base[None, ..., None]


def smoke(n=72):
    W, H = 110, 170; Y, X = np.mgrid[0:H, 0:W].astype(float)
    def src(t, r): return .75 * (.8 + .2 * math.sin(t * .13)) * np.exp(-((X - 34) / 5) ** 2 - ((Y - 6) / 4) ** 2), r.normal(0, .02) * np.exp(-((Y - 20) / 18) ** 2)
    T = loop(fluid(W, H, n + 26, 130, 3, .034, .0009, src, .12, wind=.05), n)
    fade = np.clip(1 - Y / H, 0, 1) ** .8 * np.clip(Y / 10, 0, 1) * np.clip((W - X) / 14, 0, 1); a = np.clip(T * 2.2, 0, 1) * fade * .6
    return np.concatenate([np.broadcast_to(np.array([.36, .39, .44]), a.shape + (3,)), a[..., None]], -1)


def mist(w=1024, h=512, seed=5):
    """A tile that repeats sideways."""
    r = np.random.default_rng(seed); f = np.fft.fft2(r.normal(size=(h, w))); ky, kx = np.meshgrid(np.fft.fftfreq(h) * h * 2.4, np.fft.fftfreq(w) * w, indexing='ij'); k = np.hypot(kx, ky); k[0, 0] = 1
    n = np.real(np.fft.ifft2(f * k ** -1.75 * (k > 1.5))); n = (n - n.mean()) / n.std(); a = np.clip(n * .3 + .3, 0, 1) ** 1.6
    a *= np.sin(np.linspace(0, math.pi, h))[:, None] ** 1.2
    return np.concatenate([np.broadcast_to(np.array([.5, .58, .66]), a.shape + (3,)), a[..., None] * .8], -1)


def bonfire(n=48, cool=.0115, buoy=.075, curl=.3):
    """The camp fire: many licking tongues over a wide bed."""
    W, H = 176, 224; Y, X = np.mgrid[0:H, 0:W].astype(float)
    beds = [(54, .8, 1.9, 6), (67, 1.0, 1.3, 8), (81, 1.15, .9, 10), (94, 1.2, 1.6, 10), (107, 1.0, 1.1, 8), (120, .8, 2.2, 6)]
    def src(t, r):
        s = np.zeros((H, W))
        for x0, a, f, w in beds:
            k = a * (.66 + .34 * math.sin(t * .21 * f + x0) + r.normal(0, .09)); s = np.maximum(s, k * np.exp(-((X - x0 - math.sin(t * .13 * f) * 4) / w) ** 2 - ((Y - 9) / 7) ** 2))
        return s, r.normal(0, .05, (1, 1)) * np.exp(-((Y - 40) / 26) ** 2) + .012 * np.sin(Y * .12 - t * .5) * np.exp(-((Y - 60) / 40) ** 2)
    T = loop(fluid(W, H, n + 14, 50, 3, buoy, cool, src, curl), n); e = np.clip(T, 0, 1.2)
    rgb = np.stack([np.clip(e * 2.3, 0, 1) ** 1.35, np.clip(e * 1.5 - .17, 0, 1) ** 1.5 * .8, np.clip(e * 1.4 - .8, 0, 1) ** 1.6 * .5], -1)
    edge = np.clip(np.minimum(X, W - 1 - X) / 14, 0, 1) * np.clip((H - 1 - Y) / 30, 0, 1) * np.clip(Y / 9, 0, 1)
    a = rgb * edge[None, ..., None]; o = a.copy()           # three fires side by side, out of step, one of them mirrored
    for lag, dx, k, m in ((n // 3, -27, .8, 1), (2 * n // 3, 25, .86, -1), (n // 2, 7, .7, -1)):
        q = np.roll(np.roll(a, lag, 0)[:, :, ::m], dx, 2); h = int(H * k); q = q[:, (np.arange(H) / k).clip(0, H - 1).astype(int)] * (np.arange(H) < h)[None, :, None, None]; o = 1 - (1 - o) * (1 - np.clip(q, 0, 1) * .85)
    return o
