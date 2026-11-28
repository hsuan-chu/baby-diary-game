"""產生主角 PixelSpec（程式繪製，無圖片模型）。
輸出 art/specs/player.pixelspec.json：男／女 × 5 年齡階段的正面待機姿勢。
畫布 32×48，錨點腳底中央 [16,47]；外框由渲染器以深可可色自動加上。
"""
import json
from pathlib import Path

W, H = 32, 48
CX = 16  # 中線：左半 cols < 16，右半 cols >= 16
FOOT = 45  # 最低填色列（外框在 46）

PALETTE = {
    "k": "#6a4a3a",  # 外框（深可可）
    "s": "#fbdcc0", "S": "#eab58e",  # 皮膚 亮／暗
    "h": "#9a6440", "H": "#6f4630",  # 棕髮 亮／暗
    "e": "#4a3226", "w": "#ffffff",  # 眼睛、高光
    "b": "#f4a0a0", "m": "#c0566e",  # 腮紅、嘴
    "c": "#8ec5e8", "C": "#5f9cc8",  # 男生衣服（淺藍）
    "p": "#f6b3c8", "P": "#e0809e",  # 女生衣服（粉）
    "n": "#a5805f", "N": "#86644a",  # 褲子（可可）
    "o": "#c0566e", "O": "#8e3a4e",  # 鞋子、蝴蝶結（玫瑰紅）
    "u": "#ffffff", "U": "#e6dccf",  # 尿布／襪子
}

# 各階段：(名稱, 頭高, 軀幹高, 腿高, 軀幹寬)
STAGES = [
    ("baby", 12, 5, 2, 12),
    ("toddler", 12, 6, 6, 10),
    ("child", 12, 8, 10, 8),
    ("teen", 12, 10, 14, 8),
    ("adult", 14, 12, 16, 10),
]


def blank():
    return [["."] * W for _ in range(H)]


def put(g, x, y, ch):
    if 0 <= x < W and 0 <= y < H:
        g[y][x] = ch


def hspan(g, y, x0, x1, ch):
    for x in range(x0, x1 + 1):
        put(g, x, y, ch)


def rect(g, x0, y0, x1, y1, ch):
    for y in range(y0, y1 + 1):
        hspan(g, y, x0, x1, ch)


def shade_right(g, y0, y1, ch_map):
    """左上光源：每列最右側 1px 換成暗色。"""
    for y in range(y0, y1 + 1):
        xs = [x for x in range(W) if g[y][x] in ch_map]
        if xs:
            x = max(xs)
            g[y][x] = ch_map[g[y][x]]


BOW = ["oo.oo", "ooOoo", "Oo.oO"]


def hair_style(g, top, bot, cap, style, mirror=False, side=False):
    """髮型特徵。mirror＝背面（左右相反）；side＝側面（長髮只垂在後腦左側）。
    主角：tuft（男，翹毛）、longbow（女，長髮＋蝴蝶結）。NPC：spiky、buzz、bob、twin、long。"""
    x0, x1 = CX - 7, CX + 6
    if style == "tuft":
        put(g, CX + 1, top - 1, "h")
        put(g, CX + 2, top - 2, "h")
        put(g, CX + 2, top - 1, "H")
    elif style == "spiky":
        for x in range(x0 + 1, x1, 3):
            put(g, x, top - 1, "h")
            put(g, x + 1, top - 1, "H")
            put(g, x + 1, top - 2, "h")
    if style in ("longbow", "long", "twin", "bob"):
        length = {"longbow": 5, "long": 5, "bob": 0, "twin": 4}[style]
        cols_l = (x0 - 1, x0) if not side else (x0 - 1, x0, x0 + 1, x0 + 2)
        cols_r = (x1, x1 + 1) if not side else ()
        for y in range(top + cap, bot + length + 1):
            for x in cols_l:
                put(g, x, y, "h")
            for x in cols_r:
                put(g, x, y, "H")
        if style == "twin":  # 雙馬尾：頭兩側上方的髮束
            for dx in ((-2, -1) if side else (-2, -1)):
                for y in range(top + 1, bot + 3):
                    put(g, x0 + dx, y, "h")
            if not side:
                for y in range(top + 1, bot + 3):
                    put(g, x1 + 1, y, "H")
                    put(g, x1 + 2, y, "H")
    if style == "longbow":
        bx = (x1 - 2) if not mirror else (x0 + 2)
        if side:
            bx = x0 + 3
        for dy, row in enumerate(BOW):
            for dx, ch in enumerate(row):
                if ch != ".":
                    put(g, bx - 2 + dx, top - 1 + dy, ch)


def draw_head(g, top, hh, gender, face="idle", style=None):
    cry = face.startswith("cry")
    """頭寬 14（cols 9..22），圓角。回傳頭底列。"""
    x0, x1 = CX - 7, CX + 6
    bot = top + hh - 1
    for y in range(top, bot + 1):
        inset = 0
        if y == top or y == bot:
            inset = 3
        elif y == top + 1 or y == bot - 1:
            inset = 1
        hspan(g, y, x0 + inset, x1 - inset, "s")
    # 頭髮帽：上方約 40%
    cap = hh * 2 // 5
    for y in range(top, top + cap + 1):
        for x in range(x0, x1 + 1):
            if g[y][x] == "s":
                g[y][x] = "h"
    # 瀏海鋸齒
    fy = top + cap + 1
    for x in range(x0 + 1, x1):
        if (x - x0) % 3 != 1:
            put(g, x, fy, "h")
    # 兩側鬢角
    for y in range(top + cap, top + cap + 4):
        put(g, x0, y, "h")
        put(g, x1, y, "H")
    # 髮色明暗：右側與帽底
    for y in range(top, top + cap + 2):
        xs = [x for x in range(W) if g[y][x] == "h"]
        if xs:
            g[y][max(xs)] = "H"
    hair_style(g, top, bot, cap, style or ("tuft" if gender == "boy" else "longbow"), mirror=False)
    # 臉
    ey = top + hh * 3 // 5
    for ex in (CX - 4, CX + 3):
        if cry:  # 擠眼 > <
            put(g, ex - 1, ey, "e")
            put(g, ex, ey + 1, "e")
            put(g, ex + 1, ey, "e")
            put(g, ex, ey + (2 if face == "cry0" else 3), "t")  # 淚滴
        elif face == "eat1":  # 開心瞇眼 ^ ^
            put(g, ex - 1, ey + 1, "e")
            put(g, ex, ey, "e")
            put(g, ex + 1, ey + 1, "e")
        else:
            put(g, ex, ey, "e")
            put(g, ex, ey + 1, "e")
            put(g, ex + (1 if ex < CX else -1), ey, "e")
            put(g, ex + (1 if ex < CX else -1), ey + 1, "e")
            put(g, ex, ey, "w") if ex < CX else put(g, ex - 1, ey, "w")
    put(g, CX - 6, ey + 2, "b")
    put(g, CX - 5, ey + 2, "b")
    put(g, CX + 4, ey + 2, "b")
    put(g, CX + 5, ey + 2, "b")
    if cry:  # 大哭張嘴
        hspan(g, ey + 3, CX - 1, CX, "e")
        hspan(g, ey + 4, CX - 1, CX, "m")
    elif face == "eat0":  # 張嘴
        hspan(g, ey + 3, CX - 1, CX, "e")
        hspan(g, ey + 4, CX - 1, CX, "m")
    elif face == "eat1":  # 鼓臉咀嚼
        put(g, CX - 1, ey + 3, "m")
        put(g, CX, ey + 3, "m")
        put(g, CX - 6, ey + 3, "b")
        put(g, CX + 5, ey + 3, "b")
    else:
        put(g, CX - 1, ey + 3, "m")
        put(g, CX, ey + 3, "m")
    # 下巴陰影
    for x in range(x0, x1 + 1):
        if g[bot][x] == "s":
            g[bot][x] = "S"
    return bot


def draw_body(g, stage, top, gender, back=False):
    name, hh, th, lh, tw = stage
    cloth, clothd = "c", "C"
    tx0 = CX - tw // 2
    tx1 = tx0 + tw - 1
    tb = top + th - 1
    if name == "baby":
        # 坐姿連身衣：圓肚＋尿布＋兩隻腳
        rect(g, tx0, top, tx1, tb, cloth)
        put(g, tx0, top, ".")
        put(g, tx1, top, ".")
        rect(g, tx0 + 2, tb - 1, tx1 - 2, tb, "u")
        rect(g, tx0 - 2, top + 1, tx0 - 1, top + 2, "s")  # 小手
        rect(g, tx1 + 1, top + 1, tx1 + 2, top + 2, "S")
        rect(g, tx0, tb + 1, tx0 + 3, FOOT, "s")  # 腳丫
        rect(g, tx1 - 3, tb + 1, tx1, FOOT, "S")
        shade_right(g, top, tb, {cloth: clothd, "u": "U"})
        return
    # 軀幹（肩膀圓角）
    rect(g, tx0, top, tx1, tb, cloth)
    put(g, tx0, top, ".")
    put(g, tx1, top, ".")
    if not back:
        put(g, CX - 1, top, "s")
        put(g, CX, top, "s")  # 領口
    # 手臂 2px，和軀幹隔 1px（外框會畫出分界）＋手
    arm_h = max(3, th - 1)
    rect(g, tx0 - 3, top + 1, tx0 - 2, top + arm_h - 1, cloth)
    rect(g, tx1 + 2, top + 1, tx1 + 3, top + arm_h - 1, clothd)
    hspan(g, top + 1, tx0 - 1, tx0 - 1, cloth)  # 肩膀連接
    hspan(g, top + 1, tx1 + 1, tx1 + 1, cloth)
    rect(g, tx0 - 3, top + arm_h, tx0 - 2, top + arm_h, "s")
    rect(g, tx1 + 2, top + arm_h, tx1 + 3, top + arm_h, "S")
    shade_right(g, top, tb, {cloth: clothd})
    ly0 = tb + 1
    if gender == "boy":
        hspan(g, tb, tx0, tx1, "N")  # 腰帶
        # 領帶／領結（配色 a；不需要時與衣服同色）
        if not back:
            hspan(g, top + 1, CX - 1, CX, "a")
            rect(g, CX - 1, top + 2, CX - 1, min(tb - 1, top + 3), "a")
    elif name != "toddler":
        # 裙襬每 2 列外擴 1px
        sk = max(2, lh // 3)
        for i in range(sk):
            f = i // 2 + 1
            hspan(g, ly0 + i, tx0 - f + 1, tx1 + f - 1, cloth)
        shade_right(g, ly0, ly0 + sk - 1, {cloth: clothd})
        hspan(g, tb, tx0, tx1, "a")  # 腰間緞帶（配色 a）
        ly0 += sk
    leg = "n" if gender == "boy" else "s"
    legd = "N" if gender == "boy" else "S"
    lx = [(CX - 4, CX - 2), (CX + 1, CX + 3)]
    rect(g, lx[0][0], ly0, lx[0][1], FOOT - 1, leg)
    rect(g, lx[1][0], ly0, lx[1][1], FOOT - 1, legd)
    if gender == "boy":
        rect(g, lx[0][1] + 1, ly0, lx[1][0] - 1, ly0 + 1, leg)  # 褲襠
    # 鞋
    hspan(g, FOOT, lx[0][0] - 1, lx[0][1], "o")
    hspan(g, FOOT, lx[1][0], lx[1][1] + 1, "O")


def head_shape(g, top, hh, ch):
    x0, x1 = CX - 7, CX + 6
    bot = top + hh - 1
    for y in range(top, bot + 1):
        inset = 3 if y in (top, bot) else 1 if y in (top + 1, bot - 1) else 0
        hspan(g, y, x0 + inset, x1 - inset, ch)
    return x0, x1, bot


def draw_head_back(g, top, hh, gender, style=None):
    x0, x1, bot = head_shape(g, top, hh, "h")
    hspan(g, bot, CX - 2, CX + 1, "S")  # 後頸
    shade_right(g, top, bot - 1, {"h": "H"})
    cap = hh * 2 // 5
    hair_style(g, top, bot, cap, style or ("tuft" if gender == "boy" else "longbow"), mirror=True)
    return bot


def draw_head_side(g, top, hh, gender, style=None):
    """面向右的側臉。"""
    x0, x1, bot = head_shape(g, top, hh, "s")
    cap = hh * 2 // 5
    for y in range(top, bot - 1):
        for x in range(x0, x1 + 1):
            if g[y][x] == "s" and (y <= top + cap or x <= x0 + 6):
                g[y][x] = "h"
    hspan(g, top + cap + 1, x1 - 4, x1 - 1, "h")  # 瀏海
    shade_right(g, top, top + cap, {"h": "H"})
    ey = top + hh * 3 // 5
    put(g, x0 + 6, ey, "S")  # 耳朵
    put(g, x0 + 6, ey + 1, "S")
    put(g, x1 - 3, ey, "e")
    put(g, x1 - 3, ey + 1, "e")
    put(g, x1 - 4, ey, "w")
    put(g, x1 - 4, ey + 1, "e")
    put(g, x1 - 4, ey + 2, "b")
    put(g, x1 - 3, ey + 2, "b")
    put(g, x1 - 1, ey + 3, "m")
    for x in range(x0, x1 + 1):
        if g[bot][x] == "s":
            g[bot][x] = "S"
    hair_style(g, top, bot, cap, style or ("tuft" if gender == "boy" else "longbow"), side=True)
    return bot


def draw_body_side(g, stage, top, gender, step):
    """側面身體。step 0/2 併腿；1 近腿在前；3 近腿在後。遠側腿用暗色。"""
    name, hh, th, lh, tw = stage
    tx0, tx1 = CX - 3, CX + 2
    tb = top + th - 1
    rect(g, tx0, top, tx1, tb, "c")
    put(g, tx0, top, ".")
    put(g, tx1, top, ".")
    shade_right(g, top, tb, {"c": "C"})
    ly0 = tb + 1
    if gender == "boy":
        hspan(g, tb, tx0, tx1, "N")
    else:
        sk = max(2, lh // 3)
        for i in range(sk):
            f = i // 2 + 1
            hspan(g, ly0 + i, tx0 - f + 1, tx1 + f - 1, "c")
        shade_right(g, ly0, ly0 + sk - 1, {"c": "C"})
        hspan(g, tb, tx0, tx1, "a")
        ly0 += sk
    leg, legd = ("n", "N") if gender == "boy" else ("s", "S")
    if step in (0, 2):
        rect(g, CX - 2, ly0, CX + 1, FOOT - 1, leg)
        rect(g, CX + 1, ly0, CX + 1, FOOT - 1, legd)
        hspan(g, FOOT, CX - 2, CX + 2, "o")
    else:
        near, far = ((CX + 1, CX + 3), (CX - 4, CX - 2)) if step == 1 else ((CX - 4, CX - 2), (CX + 1, CX + 3))
        for (a, b), ch, sh in ((far, legd, "O"), (near, leg, "o")):
            # 斜腿：上端在胯下，下端分開
            span = FOOT - ly0
            for i, y in enumerate(range(ly0, FOOT)):
                off = round((a - (CX - 1)) * i / max(1, span - 1))
                rect(g, CX - 1 + off, y, CX + 1 + off, y, ch)
            hspan(g, FOOT, a, b + 1, sh)
    # 手臂（近側，跟腿反向擺動）
    swing = {0: 0, 1: -1, 2: 0, 3: 1}[step]
    arm_h = max(3, th - 1)
    for i in range(arm_h):
        x = CX - 1 + (swing * i * 2) // arm_h
        rect(g, x, top + 1 + i, x + 1, top + 1 + i, "C")
    xh = CX - 1 + (swing * arm_h * 2) // arm_h
    rect(g, xh, top + 1 + arm_h, xh + 1, top + 1 + arm_h, "s")


def lift_leg(g, cols):
    for x in cols:
        for y in range(FOOT - 4, FOOT):
            g[y][x] = g[y + 1][x]
        g[FOOT][x] = "."


def walk_figure(stage, gender, view, step, style=None):
    name, hh, th, lh, tw = stage
    g = blank()
    top = head_top(stage)
    if view == "side":
        hb = draw_head_side(g, top, hh, gender, style)
        draw_body_side(g, stage, hb + 1, gender, step)
    else:
        if view == "down":
            hb = draw_head(g, top, hh, gender, "idle", style)
        else:
            hb = draw_head_back(g, top, hh, gender, style)
        draw_body(g, stage, hb + 1, gender, back=(view == "up"))
        if step == 1:
            lift_leg(g, range(CX - 5, CX - 1))
        elif step == 3:
            lift_leg(g, range(CX + 1, CX + 5))
    if step in (1, 3):  # 走路上下起伏：抬腳時身體上移 1px
        for y in range(0, FOOT - 6):
            g[y] = list(g[y + 1])
    return ["".join(r) for r in g]


def walk_spec(gender):
    poses, frames, clips = {}, [], {}
    for st in STAGES[2:]:  # 兒童、少年、成人（10 歲起可逛街）
        n = st[0]
        for view in ("down", "up", "side"):
            names = []
            for step in range(4):
                key = f"{n}_{view}{step}"
                poses[key] = walk_figure(st, gender, view, step)
                frames.append({"name": key, "layers": {"fig": {"rows": key}}})
                names.append(key)
            clips[f"{n}_walk_{view}"] = {"frames": names, "duration_ms": 125, "loop": True}
    pal = {k: v for k, v in PALETTE.items() if k not in ("p", "P")}
    pal.update(OUTFITS[gender]["age14"])
    pal["t"] = "#8ec5e8"
    return {
        "schema": "codeart2d.pixelspec.v1", "name": f"player_{gender}_walk", "canvas": [W, H],
        "anchor_px": [16, 47], "palette": pal, "variants": OUTFITS[gender],
        "outline": {"mode": "solid", "color": "k"}, "poses": poses,
        "layers": [{"name": "fig", "origin": [0, 0], "rows": frames[0]["name"]}],
        "frames": frames, "clips": clips,
    }


def head_top(stage):
    name, hh, th, lh, tw = stage
    return FOOT - (hh + th + lh) + 1


def figure(stage, gender, face="idle", bob=0):
    name, hh, th, lh, tw = stage
    g = blank()
    top = head_top(stage)
    hb = draw_head(g, top, hh, gender, face)
    draw_body(g, stage, hb + 1, gender)
    if bob:  # 呼吸：頭與軀幹下移 1px，腿與腳不動
        cut = hb + (th if name != "baby" else th - 1)
        for y in range(cut, 0, -1):
            g[y] = list(g[y - 1])
        g[0] = ["."] * W
    return ["".join(r) for r in g]


# 服裝調色盤：c/C 衣服亮暗、n/N 褲子亮暗、a 配色（領帶、緞帶）
def V(c, C, n=None, N=None, a=None):
    return {"c": c, "C": C, "n": n or c, "N": N or C, "a": a or c}


OUTFITS = {
    "boy": {
        "baby_a": V("#fff1a8", "#ecd277"),
        "baby_b": V("#c69c6d", "#a47a50"),
        "age8": V("#fdfaf4", "#e6dccf", "#5f7fae", "#4a6690", "#c0566e"),
        "age10": V("#4caf7a", "#3a8f60", "#2f6e4c", "#245a3e"),
        "age12": V("#e9a23b", "#c98224", "#8a9fb8", "#6f849e"),
        "age14": V("#fdfaf4", "#e6dccf", "#3d5a80", "#2e476a", "#3d5a80"),
        "age16": V("#8e5bd1", "#6f42ad", "#4a4a5a", "#36364a", "#ffd34e"),
        "age18": V("#2f4858", "#22384a", "#4a5a68", "#384654", "#c0566e"),
        "age20": V("#3a3a4e", "#2b2b3a", "#3a3a4e", "#2b2b3a", "#c0566e"),
        "shop_sailor": V("#fdfaf4", "#e6dccf", "#4a7bd0", "#3a62aa", "#4a7bd0"),
        "shop_pajama": V("#7cc46b", "#5ea54e"),
        "shop_yukata": V("#5b6dbf", "#46559e", a="#f3d9b1"),
        "shop_special": V("#8a6a4f", "#6e523a", "#5a4a3a", "#463828", "#c0566e"),
        "formal": V("#4a3a5e", "#3a2c4a", "#4a3a5e", "#3a2c4a", "#ffd34e"),
    },
    "girl": {
        "baby_a": V("#fff1a8", "#ecd277"),
        "baby_b": V("#c69c6d", "#a47a50"),
        "age8": V("#f4a6c0", "#e0809e", a="#fdfaf4"),
        "age10": V("#9fd8c8", "#78b8a6", a="#fdfaf4"),
        "age12": V("#ffc9a3", "#eea67a", a="#c0566e"),
        "age14": V("#5d6fb0", "#4a5a94", a="#fdfaf4"),
        "age16": V("#b983ff", "#9562d8", a="#ffd34e"),
        "age18": V("#8c3f5d", "#6e2e48", a="#fdfaf4"),
        "age20": V("#d64f72", "#b03a5a", a="#ffd34e"),
        "shop_sailor": V("#fdfaf4", "#e6dccf", a="#4a7bd0"),
        "shop_pajama": V("#7cc46b", "#5ea54e"),
        "shop_yukata": V("#f28fad", "#d9708e", a="#fff1a8"),
        "shop_special": V("#ff7ec4", "#e05ea6", a="#ffd34e"),
        "formal": V("#e0607e", "#c0566e", a="#ffd34e"),
    },
}
FRAMES = [("idle0", "idle", 0), ("idle1", "idle", 1), ("cry0", "cry0", 0), ("cry1", "cry1", 1),
          ("eat0", "eat0", 0), ("eat1", "eat1", 0)]


def player_spec(gender):
    poses, frames, clips = {}, [], {}
    for st in STAGES:
        n = st[0]
        for fname, face, bob in FRAMES:
            key = f"{n}_{fname}"
            poses[key] = figure(st, gender, face, bob)
            frames.append({"name": key, "layers": {"fig": {"rows": key}}})
        clips[f"{n}_idle"] = {"frames": [f"{n}_idle0", f"{n}_idle1"], "duration_ms": 500, "loop": True}
        clips[f"{n}_cry"] = {"frames": [f"{n}_cry0", f"{n}_cry1"], "duration_ms": 250, "loop": True}
        clips[f"{n}_eat"] = {"frames": [f"{n}_eat0", f"{n}_eat1"], "duration_ms": 200, "loop": True}
    pal = {k: v for k, v in PALETTE.items() if k not in ("p", "P")}
    pal.update(OUTFITS[gender]["baby_a"])
    pal["t"] = "#8ec5e8"
    return {
        "schema": "codeart2d.pixelspec.v1", "name": f"player_{gender}", "canvas": [W, H],
        "anchor_px": [16, 47], "palette": pal, "variants": OUTFITS[gender],
        "outline": {"mode": "solid", "color": "k"}, "poses": poses,
        "layers": [{"name": "fig", "origin": [0, 0], "rows": "baby_idle0"}],
        "frames": frames, "clips": clips,
    }


def acc_spec():
    """服裝配件疊圖（5 個年齡階段）。與主角同畫布、同錨點。"""
    poses, frames = {}, []
    x0, x1 = CX - 7, CX + 6
    for st in STAGES:
        top = head_top(st)
        hb = top + st[1] - 1
        tw = st[4]
        tx0 = CX - tw // 2
        tx1 = tx0 + tw - 1

        def hood(body, dark, ears):
            g = blank()
            for y in range(top - 1, top + 4):
                inset = 2 if y == top - 1 else 0
                hspan(g, y, x0 - 1 + inset, x1 + 1 - inset, body)
            for y in range(top + 4, hb - 1):
                put(g, x0 - 1, y, body)
                put(g, x0, y, body)
                put(g, x1, y, dark)
                put(g, x1 + 1, y, dark)
            shade_right(g, top - 1, top + 3, {body: dark})
            for ex, ey, ch in ears:
                put(g, ex, ey, ch)
            return g

        bear = hood("B", "D", [(x0, top - 3, "B"), (x0 + 1, top - 3, "B"), (x0, top - 2, "B"), (x0 + 1, top - 2, "B"),
                                (x1, top - 3, "D"), (x1 - 1, top - 3, "D"), (x1, top - 2, "D"), (x1 - 1, top - 2, "D")])
        dino = hood("G", "g", [(CX - 3, top - 2, "y"), (CX - 1, top - 2, "y"), (CX - 1, top - 3, "y"),
                                (CX + 1, top - 2, "y"), (CX + 1, top - 3, "y"), (CX + 3, top - 2, "y")])
        hat = blank()
        rect(hat, x0 + 1, top - 3, x1 - 1, top + 1, "B")
        hspan(hat, top - 1, x0 + 1, x1 - 1, "D")
        hspan(hat, top + 2, x0 - 1, x1 + 1, "D")
        collar = blank()
        nb = hb + 1
        hspan(collar, nb, tx0 - 1, CX - 2, "L")
        hspan(collar, nb, CX + 1, tx1 + 1, "L")
        hspan(collar, nb + 1, tx0 - 1, tx0 + 1, "L")
        hspan(collar, nb + 1, tx1 - 1, tx1 + 1, "L")
        rect(collar, CX - 1, nb + 1, CX, nb + 2, "r")
        star = blank()
        for dx, dy in [(1, 0), (0, 1), (1, 1), (2, 1), (1, 2)]:
            put(star, x0 + 1 + dx, top + 1 + dy, "y")
        for nm, g in (("bear_hood", bear), ("dino_hood", dino), ("detective_hat", hat),
                      ("sailor_collar", collar), ("idol_star", star)):
            key = f"{st[0]}_{nm}"
            poses[key] = ["".join(r) for r in g]
            frames.append({"name": key, "layers": {"acc": {"rows": key}}})
    return {
        "schema": "codeart2d.pixelspec.v1", "name": "player_acc", "canvas": [W, H], "anchor_px": [16, 47],
        "palette": {"k": "#6a4a3a", "B": "#a07a5a", "D": "#7a5a42", "G": "#7cc46b", "g": "#5ea54e",
                    "y": "#ffd34e", "L": "#4a7bd0", "r": "#c0566e"},
        "outline": {"mode": "solid", "color": "k"}, "poses": poses,
        "layers": [{"name": "acc", "origin": [0, 0], "rows": frames[0]["name"]}], "frames": frames,
    }


def main():
    here = Path(__file__).parent
    for gender in ("boy", "girl"):
        (here / f"player_{gender}.pixelspec.json").write_text(
            json.dumps(player_spec(gender), ensure_ascii=False, indent=1), encoding="utf-8")
    for gender in ("boy", "girl"):
        (here / f"player_{gender}_walk.pixelspec.json").write_text(
            json.dumps(walk_spec(gender), ensure_ascii=False, indent=1), encoding="utf-8")
    (here / "player_acc.pixelspec.json").write_text(
        json.dumps(acc_spec(), ensure_ascii=False, indent=1), encoding="utf-8")
    print("ok")


if __name__ == "__main__":
    main()
