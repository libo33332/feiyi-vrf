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
    "W01G": dict(dir="W01P", front="W01P正.png", back="W01P后.png", right="W01P右.png", left="W01P左.png", top="W01P顶.png", bottom="底.png", size=("H", 135)),
    "A13FG": dict(dir="A13FG", front="A13FG正.png", back="A13FG后.png", right="A13FG右.png", left="A13FG左.png", top="A13FG顶.png", bottom="A13FG底.png", size=("H", 130)),
    "A03L": dict(dir="A03FG", front="A03FG正.png", back="A03FG正后.png", right="A03FG右.png", left="A03FG左.png", top="A03FG顶.png", bottom="底.png", size=("H", 130)),
    "FQ32": dict(dir="FQ32-TX_ALL", front="正.png", back="后.png", right="右.png", left="左.png", top="顶.png", bottom="底.png", size=("H", 128)),
    "FQ23": dict(dir="FQ23-KZ", front="FQ23-KZ正 (1).png", back="FQ23-KZ后.png", right="FQ23-KZ右.png", left="FQ23-KZ左.png", top="FQ23-KZ顶.png", bottom="FQ23-KZ底.png", size=("H", 104)),
    "E90A": dict(dir="e90-a", front="11.png", back="4.png", right="8.png", left="10.png", top="5.png", bottom="3.png", size=("H", 100)),
    "R7": dict(dir="R7-2026", front="前视图.png", back="后视图.png", top="顶视图.png", bottom="底视图.png", size=("H", 185),
               protrude=dict(top=(-0.5, -0.42), below=(-0.15, 0.4), rod=0.15)),  # 透视图：挂耳是贴背面的薄片，端子和天线在下方偏前
    "FD01G": dict(dir="FD01G", front="FD01G正.png", back="FD01G后.png", right="FD01G右.png", left="FD01G左.png", top="FD01G顶.png", bottom="FD01G底.png", size=("W", 168)),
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
    A = lambda im: np.asarray(im.getchannel("A")) > 100

    def rs(m, w, h):
        return np.asarray(Image.fromarray(m.astype(np.uint8) * 255).resize((w, h), Image.NEAREST)) > 127

    def iou(a, b):
        return (a & b).sum() / max((a | b).sum(), 1)

    def best_flip(im, ref, w, h, cands):
        # 在几种翻转里挑和参考轮廓最吻合的（参考已缩放到同一尺寸）
        scores = []
        for fl in cands:
            t = im
            if "x" in fl: t = t.transpose(Image.FLIP_LEFT_RIGHT)
            if "y" in fl: t = t.transpose(Image.FLIP_TOP_BOTTOM)
            scores.append((iou(rs(A(t), w, h), ref), fl, t))
        scores.sort(key=lambda x: -x[0])
        return scores[0]

    # 1. 后视 ↔ 正视（应左右镜像）；左 ↔ 右；底 ↔ 顶：逐对自动校正翻转
    fm = A(f)
    if "back" in views:
        sc, fl, views["back"] = best_flip(views["back"], fm, f.width, f.height, ["", "x"])
        print(f"  后视 与正视吻合 {sc:.2f}（{'已翻转' if fl else '未翻转'}）")
    if "left" in views and "right" not in views:
        views["right"] = views.pop("left").transpose(Image.FLIP_LEFT_RIGHT)
    sides = [k for k in ("right", "left") if k in views]
    if len(sides) == 2:
        r = views["right"]
        sc, fl, views["left"] = best_flip(views["left"], rs(A(r), r.width, r.height) if False else A(r), r.width, r.height, ["", "x"])
        print(f"  左视 与右视吻合 {sc:.2f}")
    # 2. 深度：侧视按高度换算，顶 / 底视按宽度换算，取平均
    Ds = []
    for k in sides:
        Ds.append(views[k].width * (H / views[k].height))
    for k in ("top", "bottom"):
        if k in views: Ds.append(views[k].height * (W / views[k].width))
    D = float(np.median(Ds))
    print(f"{pid}: W {W:.0f} × H {H:.0f} × D {D:.0f} mm（深度来自 {len(Ds)} 张视图：{', '.join(f'{x:.0f}' for x in Ds)}）")

    N = 380
    v = max(W, H, D) / N
    nx, ny, nz = int(np.ceil(W / v)), int(np.ceil(H / v)), int(np.ceil(D / v))
    xs = (np.arange(nx) + 0.5) * v  # 0..W
    ys = (np.arange(ny) + 0.5) * v  # 0..H（向上）
    zs = (np.arange(nz) + 0.5) * v - D / 2  # 前面在 +z

    def mask(im, u, w):  # u、w ∈ [0,1]，w 从图像上方量起
        a = A(im)
        iu = np.clip((u * im.width).astype(int), 0, im.width - 1)
        iw = np.clip((w * im.height).astype(int), 0, im.height - 1)
        return a[np.ix_(iw, iu)]

    # 3. 先用正 / 后 / 侧视求出外壳，投影到顶面，和顶、底视图的各种翻转比对，选最吻合的那种
    hull = np.ones((nx, ny, nz), bool)
    hull &= mask(f, xs / W, 1 - ys / H).T[:, :, None]
    if "back" in views: hull &= mask(views["back"], xs / W, 1 - ys / H).T[:, :, None]
    if "right" in views: hull &= mask(views["right"], (D / 2 - zs) / D, 1 - ys / H)[None, :, :]
    if "left" in views: hull &= mask(views["left"], (D / 2 - zs) / D, 1 - ys / H)[None, :, :]
    proj = hull.any(1)  # [x, z]
    def topCands(im):
        best = None
        for fl in ["", "x", "y", "xy"]:
            t = im
            if "x" in fl: t = t.transpose(Image.FLIP_LEFT_RIGHT)
            if "y" in fl: t = t.transpose(Image.FLIP_TOP_BOTTOM)
            T = mask(t, xs / W, (zs + D / 2) / D).T  # [x, z]
            sc = iou(T, proj)
            if best is None or sc > best[0] + 1e-6: best = (sc, fl, t)
        return best
    for k in ("top", "bottom"):
        if k in views:
            sc, fl, views[k] = topCands(views[k])
            print(f"  {k} 视图翻转 '{fl or '无'}'，与外壳投影吻合 {sc:.2f}")

    # 4. 所有视图的轮廓都参与求交（visual hull）
    occ = np.ones((nx, ny, nz), bool)
    occ &= mask(f, xs / W, 1 - ys / H).T[:, :, None]
    if "back" in views: occ &= mask(views["back"], xs / W, 1 - ys / H).T[:, :, None]  # 已翻转对齐到正视
    if "right" in views: occ &= mask(views["right"], (D / 2 - zs) / D, 1 - ys / H)[None, :, :]
    if "left" in views: occ &= mask(views["left"], (D / 2 - zs) / D, 1 - ys / H)[None, :, :]  # 已翻转对齐到右视
    if "top" in views: occ &= mask(views["top"], xs / W, (zs + D / 2) / D).T[:, None, :]
    if "bottom" in views: occ &= mask(views["bottom"], xs / W, (zs + D / 2) / D).T[:, None, :]  # 已翻转对齐到顶视
    # 没有侧视图时，正视里伸出主体上下方的部分（挂耳、端子、天线）深度无法确定：按 spec["protrude"] 给的经验范围约束
    pr = spec.get("protrude")
    if pr:
        F = mask(f, xs / W, 1 - ys / H).T  # [x, y]
        width = F.sum(0)
        body = width >= width.max() * 0.7
        rows = np.where(body)[0]
        y0, y1 = rows.min(), rows.max()
        zf = zs / D  # -0.5 背面 … 0.5 正面
        for j in range(ny):
            if y0 <= j <= y1:
                continue
            if j > y1:
                occ[:, j, :] &= ((zf >= pr["top"][0]) & (zf <= pr["top"][1]))[None, :]
                continue
            run = F[:, j]
            i = 0
            while i < nx:
                if not run[i]:
                    i += 1
                    continue
                k0 = i
                while i < nx and run[i]: i += 1
                wrun = (i - k0) * v
                if wrun < W * 0.08:  # 细杆（天线）：截面做成和宽度一样的方形
                    c = pr["rod"] * D
                    occ[k0:i, j, :] &= (np.abs(zs - c) <= wrun / 2)[None, :]
                else:
                    occ[k0:i, j, :] &= ((zf >= pr["below"][0]) & (zf <= pr["below"][1]))[None, :]
    side = views.get("right")
    print(f"  参与建模的视图：{', '.join(k for k in ('front','back','left','right','top','bottom') if k in views)}")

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

    fallback = {"back": ("front", False), "left": ("right", False), "right": ("left", False), "bottom": ("top", False), "top": ("bottom", False)}

    def face_uv(k, x, y, z):
        mirror = False
        if k not in rects:
            k, mirror = fallback[k]
            if k not in rects:
                k, mirror = "front", False
        if k == "front": u, w = x / W, 1 - y / H
        elif k == "back": u, w = x / W, 1 - y / H
        elif k == "right": u, w = (D / 2 - z) / D, 1 - y / H
        elif k == "left": u, w = (D / 2 - z) / D, 1 - y / H
        elif k == "top": u, w = x / W, (z + D / 2) / D
        else: u, w = x / W, (z + D / 2) / D
        if mirror: u = 1 - u
        return uvmap(k, u, w)

    # 平滑表面：体素占据场先轻度高斯模糊，再用 marching cubes 提 0.5 等值面，避免体素台阶；
    # 每个三角形按面法线选最贴近的视图投影贴图（按面复制顶点，接缝处不串色）
    from scipy.ndimage import gaussian_filter
    from skimage.measure import marching_cubes
    field = gaussian_filter(np.pad(occ, 2).astype(np.float32), 0.6)
    verts, faces, _, _ = marching_cubes(field, 0.5)
    verts = (verts - 2) * v  # 体素坐标 → 毫米（体素中心在 (i+0.5)v，这里整体偏 0.5 体素，对外形无影响）
    # Taubin 平滑：再磨掉等值面上残留的细台阶，体积基本不缩
    import trimesh
    tm = trimesh.Trimesh(verts, faces, process=True)
    tm.update_faces(tm.nondegenerate_faces())
    tm.remove_unreferenced_vertices()
    trimesh.smoothing.filter_taubin(tm, lamb=0.5, nu=-0.53, iterations=3)
    verts, faces = np.asarray(tm.vertices), np.asarray(tm.faces)
    import fast_simplification
    target = 1 - min(1, 40000 / len(faces))
    verts, faces = fast_simplification.simplify(verts.astype(np.float32), faces.astype(np.int32), target_reduction=target)
    tri = verts[faces]  # [n, 3, 3]
    fn = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-9)
    # marching_cubes 的绕向在这里朝内，翻转保证法线朝外
    tri = tri[:, ::-1]
    fn = -fn
    axes = [((0, 0, 1), "front"), ((0, 0, -1), "back"), ((1, 0, 0), "right"), ((-1, 0, 0), "left"), ((0, 1, 0), "top"), ((0, -1, 0), "bottom")]
    A = np.array([a for a, _ in axes], np.float32)
    # 选贴图视图前先把面法线在邻域里平均几次，斜面上不再一块一块地在两张图之间跳
    import trimesh as _tm
    adj = _tm.Trimesh(verts, faces, process=False).face_adjacency
    sn = fn.copy()
    for _ in range(6):
        acc2 = sn.copy()
        np.add.at(acc2, adj[:, 0], sn[adj[:, 1]])
        np.add.at(acc2, adj[:, 1], sn[adj[:, 0]])
        sn = acc2 / np.maximum(np.linalg.norm(acc2, axis=1, keepdims=True), 1e-9)
    pick = np.argmax(sn[:, ::1] @ A.T, axis=1)
    P = tri.reshape(-1, 3)
    x, y, z = P[:, 0], P[:, 1], P[:, 2] - D / 2
    U = np.zeros(len(P)); Vv = np.zeros(len(P))
    for k, (_, name) in enumerate(axes):
        sel = np.repeat(pick == k, 3)
        if not sel.any():
            continue
        uu, vv = face_uv(name, x[sel], y[sel], z[sel])
        U[sel], Vv[sel] = uu, vv
    # 顶点法线：同位置的面法线平均后再和面法线混合，曲面平滑、棱角不糊
    from collections import defaultdict
    key = np.round(P / (v * 0.25)).astype(np.int64)
    acc = defaultdict(lambda: np.zeros(3))
    fnr = np.repeat(fn, 3, axis=0)
    for kk, nn in zip(map(tuple, key), fnr):
        acc[kk] += nn
    vn = np.array([acc[tuple(kk)] for kk in key])
    vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-9)
    smooth = (vn * fnr).sum(1) > 0.8  # 夹角小于约 37° 的用平均法线，大于的保留面法线（保住棱）
    nrm = np.where(smooth[:, None], vn, fnr)
    pos = np.stack([x - W / 2, y, z], 1).astype(np.float32)
    nor = nrm.astype(np.float32)
    uv = np.stack([U, Vv], 1).astype(np.float32)
    idx = np.arange(len(P), dtype=np.uint32)
    write_glb(os.path.join(OUT, f"{pid}.glb"), pos, nor, uv, idx, atlas)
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
