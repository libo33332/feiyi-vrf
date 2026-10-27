# 用产品正交渲染图（正 / 后 / 左 / 右 / 顶 / 底）重建 3D 模型：
#   1. 每张图按透明通道抠出轮廓，按已知尺寸换算成毫米；
#   2. 正视轮廓沿 z 拉伸、侧视轮廓沿 x 拉伸（可选再加顶视沿 y），三者求交得到体素外壳（visual hull）；
#   3. 体素表面按朝向贴对应视图的照片（正交投影 UV），贪心合并成大面片；
#   4. 写成带贴图的 GLB（public/models/recon/<id>.glb）。
# 用法：python3 -I tools/recon.py [产品 id ...]
import json, struct, sys, io, os
import numpy as np
from PIL import Image, ImageFilter

SRC = os.path.expanduser("~/Downloads/产品渲染图")
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "models", "recon")

# 每个产品：视图文件；size 给一个已知尺寸（毫米，H 为正视整体高度，W 为正视整体宽度）；
# carve 是参与求交的视图；flip 可把某张图左右 / 上下翻转以对齐朝向
PRODUCTS = {
    "W01P": dict(dir="W01P", front="W01P正.png", back="W01P后.png", right="W01P右.png", left="W01P左.png", top="W01P顶.png", bottom="底.png", size=("H", 135)),
    "A13FG": dict(dir="A13FG", front="A13FG正.png", back="A13FG后.png", right="A13FG右.png", left="A13FG左.png", top="A13FG顶.png", bottom="A13FG底.png", size=("H", 130)),
    "A03L": dict(dir="A03FG", front="A03FG正.png", back="A03FG正后.png", right="A03FG右.png", left="A03FG左.png", top="A03FG顶.png", bottom="底.png", size=("H", 130)),
    "FQ32": dict(dir="FQ32-TX_ALL", front="正.png", back="后.png", right="右.png", left="左.png", top="顶.png", bottom="底.png", size=("H", 128)),
    "FQ23": dict(dir="FQ23-KZ", front="FQ23-KZ正 (1).png", back="FQ23-KZ后.png", right="FQ23-KZ右.png", left="FQ23-KZ左.png", top="FQ23-KZ顶.png", bottom="FQ23-KZ底.png", size=("H", 104)),
    "E90": dict(dir="e90-a", front="11.png", back="4.png", right="8.png", left="10.png", top="5.png", bottom="3.png", size=("H", 100)),
    "R7": dict(dir="R7-2026", front="前视图.png", back="后视图.png", top="顶视图.png", bottom="底视图.png", size=("H", 185)),
    "FD01G": dict(dir="FD01G", front="FD01G正.png", back="FD01G后.png", top="FD01G顶.png", bottom="FD01G底.png", size=("W", 168)),
    "B25LG": dict(dir="B25LG-2026", front="2-1.png", right="4-1.png", top="3-1.png", bottom="5-1.png", size=("W", 86)),
}

ATLAS = 4096


def load(path):
    im = Image.open(path).convert("RGBA")
    bb = im.getchannel("A").point(lambda a: 255 if a > 40 else 0).getbbox()
    return im.crop(bb)


def bleed(im):
    # 透明像素用周围颜色填上，贴图边缘采样时不会出现黑边 / 白边
    small = im.copy()
    small.thumbnail((1024, 1024))
    a = np.asarray(small.getchannel("A"), dtype=np.float32) / 255
    rgb = np.asarray(small.convert("RGB"), dtype=np.float32)
    out = rgb.copy()
    known = a > 0.5
    from scipy.ndimage import gaussian_filter
    blur = lambda arr, r: gaussian_filter(arr.astype(np.float32), r)
    for r in (2, 5, 12, 30):
        w = blur(known.astype(np.float32), r)
        fill = np.stack([blur(out[..., i] * known, r) for i in range(3)], -1) / np.maximum(w[..., None], 1e-4)
        add = (~known) & (w > 1e-3)
        out[add] = fill[add]
        known = known | add
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).resize(im.size, Image.LANCZOS)


def build(pid, spec):
    d = os.path.join(SRC, spec["dir"])
    views = {k: load(os.path.join(d, spec[k])) for k in ("front", "back", "left", "right", "top", "bottom") if spec.get(k)}
    for k, how in spec.get("flip", {}).items():
        views[k] = views[k].transpose(Image.FLIP_LEFT_RIGHT if how == "x" else Image.FLIP_TOP_BOTTOM)
    f = views["front"]
    kind, val = spec["size"]
    s = val / (f.height if kind == "H" else f.width)  # 毫米 / 像素（正视）
    W, H = f.width * s, f.height * s
    side = views.get("right") or (views["left"].transpose(Image.FLIP_LEFT_RIGHT) if "left" in views else None)
    if side is not None:
        D = side.width * (H / side.height)
    else:
        t = views["top"]
        D = t.height * (W / t.width)
    print(f"{pid}: W {W:.0f} × H {H:.0f} × D {D:.0f} mm")

    N = 170
    v = max(W, H, D) / N
    nx, ny, nz = int(np.ceil(W / v)), int(np.ceil(H / v)), int(np.ceil(D / v))
    xs = (np.arange(nx) + 0.5) * v  # 0..W
    ys = (np.arange(ny) + 0.5) * v  # 0..H（向上）
    zs = (np.arange(nz) + 0.5) * v - D / 2  # 前面在 +z

    def mask(im, u, w):  # u、w ∈ [0,1]，w 从图像上方量起
        a = np.asarray(im.getchannel("A")) > 100
        iu = np.clip((u * im.width).astype(int), 0, im.width - 1)
        iw = np.clip((w * im.height).astype(int), 0, im.height - 1)
        return a[iw[:, None], iu[None, :]] if False else a[np.ix_(iw, iu)]

    occ = np.ones((nx, ny, nz), bool)
    F = mask(f, xs / W, 1 - ys / H)  # [y, x]
    occ &= F.T[:, :, None]
    if side is not None:
        S = mask(side, (D / 2 - zs) / D, 1 - ys / H)  # [y, z]
        occ &= S[None, :, :]
    if "top" in views and spec.get("carveTop", side is None):
        T = mask(views["top"], xs / W, (zs + D / 2) / D)  # [z, x]
        occ &= T.T[:, None, :]

    # 贴图集：把各视图排进一张图
    names = [k for k in ("front", "back", "left", "right", "top", "bottom") if k in views]
    atlas = Image.new("RGB", (ATLAS, ATLAS), (60, 60, 60))
    rects = {}
    cell = ATLAS // 3
    for i, k in enumerate(names):
        im = views[k]
        sc = min((cell - 8) / im.width, (cell - 8) / im.height)
        r = bleed(im).resize((max(1, int(im.width * sc)), max(1, int(im.height * sc))), Image.LANCZOS)
        ox, oy = (i % 3) * cell + 4, (i // 3) * cell + 4
        atlas.paste(r, (ox, oy))
        rects[k] = (ox / ATLAS, oy / ATLAS, r.width / ATLAS, r.height / ATLAS)

    def uvmap(k, u, w):  # 视图内 (u,w) → 贴图集 uv（glTF：v 从上往下）
        ox, oy, rw, rh = rects[k]
        return ox + np.clip(u, 0, 1) * rw, oy + np.clip(w, 0, 1) * rh

    fallback = {"back": ("front", True), "left": ("right", True), "right": ("left", True), "bottom": ("top", False), "top": ("bottom", False)}

    def face_uv(k, x, y, z):
        mirror = False
        if k not in rects:
            k, mirror = fallback[k]
            if k not in rects:
                k, mirror = "front", False
        if k == "front": u, w = x / W, 1 - y / H
        elif k == "back": u, w = 1 - x / W, 1 - y / H
        elif k == "right": u, w = (D / 2 - z) / D, 1 - y / H
        elif k == "left": u, w = (z + D / 2) / D, 1 - y / H
        elif k == "top": u, w = x / W, (z + D / 2) / D
        else: u, w = x / W, (D / 2 - z) / D
        if mirror: u = 1 - u
        return uvmap(k, u, w)

    pos, nor, uv, idx = [], [], [], []
    pad = np.pad(occ, 1)
    # 六个方向：法线、对应视图、扫描轴
    dirs = [((0, 0, 1), "front"), ((0, 0, -1), "back"), ((1, 0, 0), "right"), ((-1, 0, 0), "left"), ((0, 1, 0), "top"), ((0, -1, 0), "bottom")]
    for n, k in dirs:
        ax = int(np.argmax(np.abs(n)))
        sgn = n[ax]
        shifted = np.roll(pad, -sgn, axis=ax)
        exposed = (pad & ~shifted)[1:-1, 1:-1, 1:-1]
        a1, a2 = [i for i in range(3) if i != ax]
        dims = exposed.shape
        for layer in range(dims[ax]):
            sl = [slice(None)] * 3
            sl[ax] = layer
            m = exposed[tuple(sl)].copy()  # [a1, a2]
            # 贪心合并矩形
            for i in range(m.shape[0]):
                j = 0
                while j < m.shape[1]:
                    if not m[i, j]:
                        j += 1
                        continue
                    w = 1
                    while j + w < m.shape[1] and m[i, j + w]:
                        w += 1
                    h = 1
                    while i + h < m.shape[0] and m[i + h, j:j + w].all():
                        h += 1
                    m[i:i + h, j:j + w] = False
                    # 角点（体素坐标）
                    plane = layer + (1 if sgn > 0 else 0)
                    corners = []
                    for di, dj in ((0, 0), (h, 0), (h, w), (0, w)):
                        c = [0, 0, 0]
                        c[ax] = plane
                        c[a1] = i + di
                        c[a2] = j + dj
                        corners.append(c)
                    base = len(pos)
                    for c in corners:
                        x, y, z = c[0] * v, c[1] * v, c[2] * v - D / 2
                        pos.append((x - W / 2, y, z))
                        nor.append(n)
                        uu, vv = face_uv(k, np.float64(x), np.float64(y), np.float64(z))
                        uv.append((float(uu), float(vv)))
                    # 绕向：保证法线朝外
                    e1 = np.subtract(corners[1], corners[0])
                    e2 = np.subtract(corners[2], corners[0])
                    if np.dot(np.cross(e1, e2), n) > 0:
                        idx += [base, base + 1, base + 2, base, base + 2, base + 3]
                    else:
                        idx += [base, base + 2, base + 1, base, base + 3, base + 2]
                    j += w
    write_glb(os.path.join(OUT, f"{pid}.glb"), np.array(pos, np.float32), np.array(nor, np.float32), np.array(uv, np.float32), np.array(idx, np.uint32), atlas)
    print(f"  {len(idx) // 3} 个三角面，{len(pos)} 个顶点")
    return dict(W=round(W, 1), H=round(H, 1), D=round(D, 1))


def write_glb(path, pos, nor, uv, idx, atlas):
    buf = io.BytesIO()
    atlas.save(buf, "JPEG", quality=88)
    img = buf.getvalue()
    chunks, views, accessors = [], [], []

    def add(data, target=None):
        off = sum(len(c) for c in chunks)
        b = data.tobytes() if hasattr(data, "tobytes") else data
        chunks.append(b + b"\0" * ((4 - len(b) % 4) % 4))
        views.append({"buffer": 0, "byteOffset": off, "byteLength": len(b), **({"target": target} if target else {})})
        return len(views) - 1

    vp = add(pos, 34962); vn = add(nor, 34962); vt = add(uv, 34962); vi = add(idx, 34963); vimg = add(img)
    accessors = [
        {"bufferView": vp, "componentType": 5126, "count": len(pos), "type": "VEC3", "min": pos.min(0).tolist(), "max": pos.max(0).tolist()},
        {"bufferView": vn, "componentType": 5126, "count": len(nor), "type": "VEC3"},
        {"bufferView": vt, "componentType": 5126, "count": len(uv), "type": "VEC2"},
        {"bufferView": vi, "componentType": 5125, "count": len(idx), "type": "SCALAR"},
    ]
    gltf = {
        "asset": {"version": "2.0", "generator": "feiyi recon.py"},
        "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0, "name": os.path.basename(path)[:-4]}],
        "meshes": [{"primitives": [{"attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2}, "indices": 3, "material": 0}]}],
        "materials": [{"pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": 0.6}}],
        "textures": [{"source": 0, "sampler": 0}], "samplers": [{"magFilter": 9729, "minFilter": 9987}],
        "images": [{"bufferView": vimg, "mimeType": "image/jpeg"}],
        "accessors": accessors, "bufferViews": views,
        "buffers": [{"byteLength": sum(len(c) for c in chunks)}],
    }
    js = json.dumps(gltf).encode()
    js += b" " * ((4 - len(js) % 4) % 4)
    bin_ = b"".join(chunks)
    total = 12 + 8 + len(js) + 8 + len(bin_)
    with open(path, "wb") as fh:
        fh.write(struct.pack("<III", 0x46546C67, 2, total))
        fh.write(struct.pack("<II", len(js), 0x4E4F534A) + js)
        fh.write(struct.pack("<II", len(bin_), 0x004E4942) + bin_)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    ids = sys.argv[1:] or list(PRODUCTS)
    dims = {}
    meta = os.path.join(OUT, "dims.json")
    if os.path.exists(meta):
        dims = json.load(open(meta))
    for pid in ids:
        dims[pid] = build(pid, PRODUCTS[pid])
    json.dump(dims, open(meta, "w"), ensure_ascii=False, indent=1)
