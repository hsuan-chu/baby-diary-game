"""女生服裝 PixelSpec（程式繪製，無圖片模型）。
開發者 2026-11-28 要求：女生衣服像男生一樣有外形變化、不要都是裙子；名稱不變，照名稱做出該風格。
每套服裝一份規格（外形不同，不能只靠換色）：
  player_girl__<outfit>.pixelspec.json       主畫面動作（5 階段 × 6 格，與原本相同排列）
  player_girl_walk__<outfit>.pixelspec.json  走路（兒童、少年、成人 × 下／上／側 × 4 步）
  thumb_girl__<outfit>.pixelspec.json        衣櫃／商店縮圖 16×16
頭、臉、髮型沿用 gen_player.py，只換身體服裝。
"""
import json
from pathlib import Path

import gen_player as P

W, H, CX, FOOT = P.W, P.H, P.CX, P.FOOT
put, hspan, rect, shade_right, blank = P.put, P.hspan, P.rect, P.shade_right, P.blank

# 上衣 top：blouse 襯衫、tee 短袖T恤、jacket 運動外套、hoodie 帽T、blazer 西裝外套、dress 洋裝上身、robe 浴衣
# 下身 bottom：pleated 百褶短裙、pants 長褲、shorts 短褲、skirt 小洋裝裙、long 長裙到腳踝、frill 蓬蓬荷葉裙
# collar：ribbon 蝴蝶結、tie 領帶
WEAR = {
    "baby_a": dict(top="tee", bottom="pants", name="寶寶連身衣"),
    "baby_b": dict(top="tee", bottom="pants", name="小熊裝"),
    "age8": dict(top="blouse", collar="ribbon", bottom="pleated", name="小學制服"),
    "age10": dict(top="jacket", bottom="pants", stripe=True, name="運動服"),
    "age12": dict(top="tee", bottom="shorts", name="休閒套裝"),
    "age14": dict(top="blouse", collar="tie", bottom="pleated", name="國中制服"),
    "age16": dict(top="hoodie", bottom="pants", name="街頭潮服"),
    "age18": dict(top="blazer", bottom="pleated", name="高中制服"),
    "age20": dict(top="dress", bottom="long", name="成年禮洋裝"),
    "shop_sailor": dict(top="blouse", bottom="pleated", name="水手服"),
    "shop_pajama": dict(top="tee", bottom="pants", long_sleeve=True, name="恐龍睡衣"),
    "shop_yukata": dict(top="robe", bottom="long", flare=6, name="夏日浴衣"),
    "shop_special": dict(top="dress", bottom="frill", name="偶像裝"),
    "formal": dict(top="dress", bottom="long", flare=2, name="舞會禮服"),
}

# 配色：c/C 上衣、n/N 下身、a 配色（緞帶、條紋、腰帶）；u 白（襯衫、領子）
COLORS = {
    "baby_a": P.V("#fff1a8", "#ecd277"),
    "baby_b": P.V("#c69c6d", "#a47a50"),
    "age8": P.V("#fdfaf4", "#e6dccf", "#4a5a8e", "#3a4876", "#e0607e"),
    "age10": P.V("#9fd8c8", "#78b8a6", "#5f9e8c", "#4c8273", "#fdfaf4"),
    "age12": P.V("#ffd86b", "#e8b84a", "#8a9fb8", "#6f849e", "#e0607e"),  # 芥末黃T恤（避免和膚色混在一起）
    "age14": P.V("#fdfaf4", "#e6dccf", "#5d6fb0", "#4a5a94", "#5d6fb0"),
    "age16": P.V("#b983ff", "#9562d8", "#4a4a5a", "#36364a", "#ffd34e"),
    "age18": P.V("#8c3f5d", "#6e2e48", "#5a4a6e", "#463a58", "#e0607e"),
    "age20": P.V("#d64f72", "#b03a5a", "#d64f72", "#b03a5a", "#ffd34e"),
    "shop_sailor": P.V("#fdfaf4", "#e6dccf", "#4a7bd0", "#3a62aa", "#4a7bd0"),
    "shop_pajama": P.V("#7cc46b", "#5ea54e", "#7cc46b", "#5ea54e", "#ffd34e"),
    "shop_yukata": P.V("#f28fad", "#d9708e", "#f28fad", "#d9708e", "#fff1a8"),
    "shop_special": P.V("#ff7ec4", "#e05ea6", "#ff7ec4", "#e05ea6", "#fdfaf4"),
    "formal": P.V("#e0607e", "#c0566e", "#e0607e", "#c0566e", "#ffd34e"),
}


def legs(g, ly0, top_row, colors_l, colors_r, until=FOOT - 1):
    lx = [(CX - 4, CX - 2), (CX + 1, CX + 3)]
    rect(g, lx[0][0], ly0, lx[0][1], until, colors_l)
    rect(g, lx[1][0], ly0, lx[1][1], until, colors_r)
    return lx


def skirt_rows(g, ly0, rows, tx0, tx1, ch, chd, every=2, start=1):
    for i in range(rows):
        f = i // every + start
        hspan(g, ly0 + i, tx0 - f + 1, tx1 + f - 1, ch)
    shade_right(g, ly0, ly0 + rows - 1, {ch: chd})


def draw_body_girl(g, stage, top, wear, back=False):
    """女生正面／背面身體（嬰兒期沿用原本的坐姿連身衣）。"""
    name, hh, th, lh, tw = stage
    if name == "baby":
        P.draw_body(g, stage, top, "girl", back)
        return
    t, b = wear["top"], wear["bottom"]
    tx0 = CX - tw // 2
    tx1 = tx0 + tw - 1
    tb = top + th - 1
    # 軀幹＋手臂（與原本相同的骨架）
    rect(g, tx0, top, tx1, tb, "c")
    put(g, tx0, top, ".")
    put(g, tx1, top, ".")
    if not back:
        put(g, CX - 1, top, "s")
        put(g, CX, top, "s")
    arm_h = max(3, th - 1)
    rect(g, tx0 - 3, top + 1, tx0 - 2, top + arm_h - 1, "c")
    rect(g, tx1 + 2, top + 1, tx1 + 3, top + arm_h - 1, "C")
    hspan(g, top + 1, tx0 - 1, tx0 - 1, "c")
    hspan(g, top + 1, tx1 + 1, tx1 + 1, "c")
    rect(g, tx0 - 3, top + arm_h, tx0 - 2, top + arm_h, "s")
    rect(g, tx1 + 2, top + arm_h, tx1 + 3, top + arm_h, "S")
    if t == "tee" and not wear.get("long_sleeve"):  # 短袖：手臂下半露出皮膚
        rect(g, tx0 - 3, top + 3, tx0 - 2, top + arm_h - 1, "s")
        rect(g, tx1 + 2, top + 3, tx1 + 3, top + arm_h - 1, "S")
    shade_right(g, top, tb, {"c": "C"})

    # 上衣細節
    if t == "blouse" and not back:
        if wear.get("collar") == "ribbon":
            for x in (CX - 2, CX - 1, CX, CX + 1):
                put(g, x, top + 1, "a")
            put(g, CX - 2, top + 2, "a")
            put(g, CX + 1, top + 2, "a")
        elif wear.get("collar") == "tie":
            hspan(g, top + 1, CX - 1, CX, "a")
            rect(g, CX - 1, top + 2, CX - 1, min(tb - 1, top + 4), "a")
    elif t == "jacket":
        if not back:
            rect(g, CX - 1, top + 1, CX - 1, tb, "C")  # 拉鍊
        if wear.get("stripe"):
            rect(g, tx0 - 3, top + 1, tx0 - 3, top + arm_h - 1, "a")
            rect(g, tx1 + 3, top + 1, tx1 + 3, top + arm_h - 1, "a")
    elif t == "hoodie":
        if back:
            rect(g, CX - 3, top, CX + 2, top + 2, "C")  # 背後的帽子
        else:
            rect(g, CX - 3, tb - 2, CX + 2, tb - 1, "C")  # 口袋
            for x in (CX - 2, CX + 1):
                put(g, x, top + 1, "a")
                put(g, x, top + 2, "a")
    elif t == "blazer" and not back:
        hspan(g, top, CX - 2, CX + 1, "u")  # 白襯衫 V 領
        hspan(g, top + 1, CX - 1, CX, "a")  # 蝴蝶結
        put(g, CX - 2, top + 1, "u")
        put(g, CX + 1, top + 1, "u")
        put(g, CX - 1, top + 2, "u")
        put(g, CX, top + 2, "u")
        put(g, CX - 1, top + 4, "C")  # 鈕扣
    elif t == "robe":
        if not back:
            put(g, CX - 2, top, "u")
            put(g, CX - 1, top + 1, "u")
            put(g, CX, top + 2, "u")  # 交領
        hspan(g, tb - 1, tx0, tx1, "a")  # 寬腰帶
        hspan(g, tb, tx0, tx1, "a")
        if back:
            rect(g, CX - 2, tb - 2, CX + 1, tb, "a")  # 背後的蝴蝶結
    if t in ("dress",):
        hspan(g, tb, tx0, tx1, "a")  # 腰間緞帶

    # 下身
    ly0 = tb + 1
    if b == "pants":
        lx = legs(g, ly0, top, "n", "N")
        rect(g, lx[0][1] + 1, ly0, lx[1][0] - 1, ly0 + 1, "n")
    elif b == "shorts":
        sl = max(2, lh // 3)
        legs(g, ly0, top, "s", "S")
        lx = legs(g, ly0, top, "n", "N", until=ly0 + sl - 1)
        rect(g, lx[0][1] + 1, ly0, lx[1][0] - 1, ly0 + 1, "n")
    elif b == "pleated":
        sk = max(3, lh // 3)
        rect(g, tx0 - 1, ly0, tx1 + 1, ly0 + sk - 1, "n")
        for x in range(tx0, tx1 + 1, 2):  # 百褶線
            rect(g, x, ly0 + 1, x, ly0 + sk - 1, "N")
        shade_right(g, ly0, ly0 + sk - 1, {"n": "N"})
        legs(g, ly0 + sk, top, "s", "S")
    elif b == "frill":
        sk = max(3, lh // 3) + 1
        skirt_rows(g, ly0, sk, tx0, tx1, "c", "C", every=1)
        hspan(g, ly0 + sk - 1, tx0 - sk + 1, tx1 + sk - 1, "a")  # 白色荷葉邊
        hspan(g, ly0 + sk // 2, tx0 - sk // 2, tx1 + sk // 2, "a")
        legs(g, ly0 + sk, top, "s", "S")
    elif b == "long":
        rows = FOOT - ly0
        skirt_rows(g, ly0, rows, tx0, tx1, "n", "N", every=wear.get("flare", 3))
        hspan(g, FOOT - 1, tx0 - 1, tx1 + 1, "N")
    else:  # skirt
        sk = max(2, lh // 3)
        skirt_rows(g, ly0, sk, tx0, tx1, "c", "C")
        legs(g, ly0 + sk, top, "s", "S")
    if t == "robe":  # 浴衣：白色小花點
        for i, y in enumerate(range(top + 2, FOOT - 1, 3)):
            for x in range(CX - 6 + (i % 2) * 2, CX + 6, 4):
                if g[y][x] in ("c", "n"):
                    g[y][x] = "u"
    # 鞋
    hspan(g, FOOT, CX - 5, CX - 2, "o")
    hspan(g, FOOT, CX + 1, CX + 4, "O")


def draw_body_girl_side(g, stage, top, wear, step):
    """女生側面身體（面向右）。"""
    name, hh, th, lh, tw = stage
    t, b = wear["top"], wear["bottom"]
    tx0, tx1 = CX - 3, CX + 2
    tb = top + th - 1
    rect(g, tx0, top, tx1, tb, "c")
    put(g, tx0, top, ".")
    put(g, tx1, top, ".")
    shade_right(g, top, tb, {"c": "C"})
    if t == "robe":
        hspan(g, tb - 1, tx0, tx1, "a")
        hspan(g, tb, tx0, tx1, "a")
    elif t == "dress":
        hspan(g, tb, tx0, tx1, "a")
    elif t == "hoodie":
        rect(g, tx0, top, tx0 + 1, top + 2, "C")  # 帽子
    ly0 = tb + 1
    # 腿（先畫皮膚或褲子，再依下身覆蓋）
    leg, legd = ("n", "N") if b == "pants" else ("s", "S")
    if step in (0, 2):
        rect(g, CX - 2, ly0, CX + 1, FOOT - 1, leg)
        rect(g, CX + 1, ly0, CX + 1, FOOT - 1, legd)
        hspan(g, FOOT, CX - 2, CX + 2, "o")
    else:
        near, far = ((CX + 1, CX + 3), (CX - 4, CX - 2)) if step == 1 else ((CX - 4, CX - 2), (CX + 1, CX + 3))
        for (a, bb), ch, sh in ((far, legd, "O"), (near, leg, "o")):
            span = FOOT - ly0
            for i, y in enumerate(range(ly0, FOOT)):
                off = round((a - (CX - 1)) * i / max(1, span - 1))
                rect(g, CX - 1 + off, y, CX + 1 + off, y, ch)
            hspan(g, FOOT, a, bb + 1, sh)
    if b == "shorts":
        sl = max(2, lh // 3)
        for y in range(ly0, ly0 + sl):
            for x in range(W):
                if g[y][x] == "s":
                    g[y][x] = "n"
                elif g[y][x] == "S":
                    g[y][x] = "N"
    elif b == "pleated":
        sk = max(3, lh // 3)
        rect(g, tx0 - 1, ly0, tx1 + 1, ly0 + sk - 1, "n")
        for x in range(tx0, tx1 + 1, 2):
            rect(g, x, ly0 + 1, x, ly0 + sk - 1, "N")
    elif b == "frill":
        sk = max(3, lh // 3) + 1
        skirt_rows(g, ly0, sk, tx0, tx1, "c", "C", every=1)
        hspan(g, ly0 + sk - 1, tx0 - sk + 1, tx1 + sk - 1, "a")
    elif b == "long":
        rows = FOOT - ly0
        skirt_rows(g, ly0, rows, tx0, tx1, "n", "N", every=wear.get("flare", 3) + 1)
    elif b == "skirt":
        sk = max(2, lh // 3)
        skirt_rows(g, ly0, sk, tx0, tx1, "c", "C")
    # 手臂（近側，跟腿反向擺動）
    swing = {0: 0, 1: -1, 2: 0, 3: 1}[step]
    arm_h = max(3, th - 1)
    short = t == "tee" and not wear.get("long_sleeve")
    for i in range(arm_h):
        x = CX - 1 + (swing * i * 2) // arm_h
        rect(g, x, top + 1 + i, x + 1, top + 1 + i, "s" if short and i >= 2 else "C")
    xh = CX - 1 + (swing * arm_h * 2) // arm_h
    rect(g, xh, top + 1 + arm_h, xh + 1, top + 1 + arm_h, "s")


def figure(stage, wear, face="idle", bob=0):
    name, hh, th, lh, tw = stage
    g = blank()
    top = P.head_top(stage)
    hb = P.draw_head(g, top, hh, "girl", face)
    draw_body_girl(g, stage, hb + 1, wear)
    if bob:
        cut = hb + (th if name != "baby" else th - 1)
        for y in range(cut, 0, -1):
            g[y] = list(g[y - 1])
        g[0] = ["."] * W
    return ["".join(r) for r in g]


def walk_figure(stage, wear, view, step):
    name, hh, th, lh, tw = stage
    g = blank()
    top = P.head_top(stage)
    if view == "side":
        hb = P.draw_head_side(g, top, hh, "girl")
        draw_body_girl_side(g, stage, hb + 1, wear, step)
    else:
        hb = P.draw_head(g, top, hh, "girl", "idle") if view == "down" else P.draw_head_back(g, top, hh, "girl")
        draw_body_girl(g, stage, hb + 1, wear, back=(view == "up"))
        if step == 1:
            P.lift_leg(g, range(CX - 5, CX - 1))
        elif step == 3:
            P.lift_leg(g, range(CX + 1, CX + 5))
    if step in (1, 3):
        for y in range(0, FOOT - 6):
            g[y] = list(g[y + 1])
    return ["".join(r) for r in g]


def palette(outfit):
    pal = {k: v for k, v in P.PALETTE.items() if k not in ("p", "P")}
    pal.update(COLORS[outfit])
    pal["t"] = "#8ec5e8"
    return pal


def main_spec(outfit):
    wear = WEAR[outfit]
    poses, frames = {}, []
    for st in P.STAGES:
        for fname, face, bob in P.FRAMES:
            key = f"{st[0]}_{fname}"
            poses[key] = figure(st, wear, face, bob)
            frames.append({"name": key, "layers": {"fig": {"rows": key}}})
    return {
        "schema": "codeart2d.pixelspec.v1", "name": "player_girl", "canvas": [W, H], "anchor_px": [16, 47],
        "palette": palette(outfit), "outline": {"mode": "solid", "color": "k"}, "poses": poses,
        "layers": [{"name": "fig", "origin": [0, 0], "rows": "baby_idle0"}], "frames": frames,
    }


def walk_spec(outfit):
    wear = WEAR[outfit]
    poses, frames, clips = {}, [], {}
    for st in P.STAGES[2:]:
        names = []
        for view in ("down", "up", "side"):
            names = []
            for step in range(4):
                key = f"{st[0]}_{view}{step}"
                poses[key] = walk_figure(st, wear, view, step)
                frames.append({"name": key, "layers": {"fig": {"rows": key}}})
                names.append(key)
            clips[f"{st[0]}_walk_{view}"] = {"frames": names, "duration_ms": 125, "loop": True}
    return {
        "schema": "codeart2d.pixelspec.v1", "name": "player_girl_walk", "canvas": [W, H], "anchor_px": [16, 47],
        "palette": palette(outfit), "outline": {"mode": "solid", "color": "k"}, "poses": poses,
        "layers": [{"name": "fig", "origin": [0, 0], "rows": frames[0]["name"]}], "frames": frames, "clips": clips,
    }


# ---------------- 縮圖 14×14（外框由渲染器加） ----------------
def thumb_rows(wear):
    g = [["."] * 14 for _ in range(14)]

    def r(x0, y0, x1, y1, ch):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                g[y][x] = ch

    t, b = wear["top"], wear["bottom"]
    long = b == "long"
    # 上衣（含袖子）
    top_end = 6 if not long else 5
    r(4, 1, 9, top_end, "c")
    r(1, 2, 3, 4, "c")
    r(10, 2, 12, 4, "C")
    r(9, 1, 9, top_end, "C")
    if t == "tee" and not wear.get("long_sleeve"):
        r(1, 4, 3, 4, "s")
        r(10, 4, 12, 4, "S")
    if t == "blouse":
        r(6, 1, 7, 1, "a" if wear.get("collar") else "u")
    if t == "blazer":
        r(6, 1, 7, 2, "u")
        r(6, 1, 7, 1, "a")
    if t == "jacket":
        r(6, 2, 6, top_end, "C")
        if wear.get("stripe"):
            r(1, 2, 1, 4, "a")
            r(12, 2, 12, 4, "a")
    if t == "hoodie":
        r(5, 5, 8, 6, "C")
        r(5, 2, 5, 3, "a")
        r(8, 2, 8, 3, "a")
    if t in ("dress", "robe"):
        r(4, top_end, 9, top_end, "a")
    if t == "robe":
        r(4, top_end - 1, 9, top_end, "a")
        g[1][5] = "u"
        g[2][6] = "u"
    # 下身
    if b == "pants":
        r(4, 7, 9, 13, "n")
        r(9, 7, 9, 13, "N")
        r(6, 10, 7, 13, ".")
    elif b == "shorts":
        r(4, 7, 9, 10, "n")
        r(9, 7, 9, 10, "N")
        r(6, 9, 7, 10, ".")
    elif b == "pleated":
        r(3, 7, 10, 11, "n")
        for x in (4, 6, 8, 10):
            r(x, 8, x, 11, "N")
    elif b == "frill":
        for i, y in enumerate(range(7, 12)):
            r(3 - i // 2, y, 10 + i // 2, y, "c")
        r(1, 11, 12, 11, "a")
        r(2, 9, 11, 9, "a")
    elif b == "long":
        for i, y in enumerate(range(6, 14)):
            f = i // (wear.get("flare", 3) // 2 + 1)
            r(max(0, 4 - f), y, min(13, 9 + f), y, "n")
        for y in range(6, 14):
            xs = [x for x in range(14) if g[y][x] == "n"]
            if xs:
                g[y][max(xs)] = "N"
    return ["".join(row) for row in g]


def thumb_spec(outfit):
    return {
        "schema": "codeart2d.pixelspec.v1", "name": "outfit_thumbs_girl", "canvas": [16, 16],
        "palette": {"k": "#6a4a3a", "s": "#fbdcc0", "S": "#eab58e", "u": "#ffffff", **COLORS[outfit]},
        "outline": {"mode": "solid", "color": "k"},
        "layers": [{"name": "art", "origin": [1, 1], "rows": thumb_rows(WEAR[outfit])}],
    }


def main():
    here = Path(__file__).parent / "girl"
    here.mkdir(exist_ok=True)
    for o in WEAR:
        for kind, fn in (("player_girl", main_spec), ("player_girl_walk", walk_spec), ("thumb_girl", thumb_spec)):
            (here / f"{kind}__{o}.pixelspec.json").write_text(json.dumps(fn(o), ensure_ascii=False, indent=1), encoding="utf-8")
    print("ok", len(WEAR))


if __name__ == "__main__":
    main()
