"""圖示、食物、哭鬧雲朵 PixelSpec（程式繪製，無圖片模型）。
每個圖示 16×16，繪製區 14×14（origin [1,1]），外框由渲染器加上深可可色。
"""
import json
from pathlib import Path

PAL = {
    "k": "#6a4a3a", "w": "#ffffff", "W": "#e6dccf", "e": "#4a3226",
    "r": "#c0566e", "R": "#8e3a4e", "p": "#f28fad", "P": "#e0607e",
    "y": "#ffd34e", "Y": "#e2a86b", "o": "#ffa630", "O": "#e07f1a",
    "g": "#8fbf7a", "G": "#5ea54e", "b": "#8ec5e8", "B": "#5f9cc8",
    "t": "#f3d9b1", "T": "#e2a86b", "c": "#a5805f", "C": "#6f4630",
    "s": "#b5a79a", "S": "#8a7e74", "a": "#e94b4b", "A": "#b8333b",
}

ICONS = {
    "ic_bottle": [
        "......pp......",
        ".....pPPp.....",
        ".....pPPp.....",
        "....bbbbbB....",
        "....bbbbbB....",
        "...wwwwwwwW...",
        "...wwwwwwwW...",
        "...wWWWwwwW...",
        "...wtttttTW...",
        "...wtttttTW...",
        "...wtttttTW...",
        "...wtttttTW...",
        "...WtttttTW...",
        "....WWWWWW....",
    ],
    "ic_sandwich": [
        "..............",
        "......tt......",
        ".....tttt.....",
        "....tttttT....",
        "...ttttttTT...",
        "..tttttttTTT..",
        ".gggggggggggg.",
        ".aaaaaaaaaaAA.",
        ".yyyyyyyyyyYY.",
        ".tttttttttTTT.",
        ".TTTTTTTTTTTT.",
        "..............",
        "..............",
        "..............",
    ],
    "ic_shirt": [
        "..............",
        "...bbb..bbB...",
        "..bbbbwwbbBB..",
        ".bbbbbbbbbbBB.",
        "bbbbbbbbbbbbBB",
        "bbb.bbbbbbB.BB",
        "....bbbbbbB...",
        "....bbbbbbB...",
        "....bbbbbbB...",
        "....bbbbbbB...",
        "....bbbbbbB...",
        "....BBBBBBB...",
        "..............",
        "..............",
    ],
    "ic_star": [
        "......yy......",
        "......yy......",
        ".....yyyY.....",
        ".....ywyY.....",
        "yyyyyywyyyyyYY",
        ".yyyyyyyyyyYY.",
        "..yyyyyyyyYY..",
        "...yyyyyyYY...",
        "...yyyyyyYY...",
        "..yyyyYYyyYY..",
        "..yyyY..YyYY..",
        ".yyY......YYY.",
        ".yY........YY.",
        "..............",
    ],
    "ic_diaper": [
        "..............",
        "..............",
        "pppwwwwwwwwppp",
        "pPpwwwwwwwwpPp",
        ".wwwwwwwwwwwW.",
        ".wwwwbbbwwwwW.",
        "..wwwwwwwwwW..",
        "..wwwwwwwwwW..",
        "...wwwwwwwW...",
        "....wwwwwW....",
        ".....wwwW.....",
        "......WW......",
        "..............",
        "..............",
    ],
    "ic_coin": [
        "....yyyyyY....",
        "..yyyyyyyyyY..",
        ".yyywwyyyyyYY.",
        ".yywyYYYYyyYY.",
        "yyyyYyyyyYyyYY",
        "yyyYyyyyyyYyYY",
        "yyyYyyyyyyYyYY",
        "yyyYyyyyyyYyYY",
        "yyyyYyyyyYyyYY",
        "yyyyyYYYYyyyYY",
        ".yyyyyyyyyyYY.",
        ".YyyyyyyyyyYY.",
        "..YYYYYYYYYY..",
        "....YYYYYY....",
    ],
    "ic_heart": [
        "..............",
        "..ppp....ppP..",
        ".pwwpp..ppppP.",
        "pwwppppppppppP",
        "pwpppppppppppP",
        "ppppppppppppPP",
        "pppppppppppPPP",
        ".pppppppppPPP.",
        "..ppppppppPP..",
        "...ppppppPP...",
        "....ppppPP....",
        ".....ppPP.....",
        "......PP......",
        "..............",
    ],
    "ic_lock": [
        "..............",
        "....ssssS.....",
        "...sS....sS...",
        "...s......S...",
        "...s......S...",
        "..yyyyyyyyyY..",
        "..yyyyyyyyyY..",
        "..yyyyCCyyyY..",
        "..yyyyCCyyyY..",
        "..yyyyyCyyyY..",
        "..yyyyyyyyyY..",
        "..YYYYYYYYYY..",
        "..............",
        "..............",
    ],
    "ic_check": [
        "..............",
        "..............",
        "...........gg.",
        "..........ggG.",
        ".........ggG..",
        "........ggG...",
        ".gg....ggG....",
        ".ggg..ggG.....",
        "..gggggG......",
        "...gggG.......",
        "....gG........",
        "..............",
        "..............",
        "..............",
    ],
    "ic_home": [
        "......rr......",
        ".....rrrR.....",
        "....rrrrrR....",
        "...rrrrrrrR...",
        "..rrrrrrrrrR..",
        ".rrrrrrrrrrrR.",
        "..ttttttttTT..",
        "..ttbbttttTT..",
        "..ttbbttccTT..",
        "..ttttttccTT..",
        "..ttttttccTT..",
        "..TTTTTTTTTT..",
        "..............",
        "..............",
    ],
}

FOODS = {
    "food_apple": [
        "......C.......",
        "......Cgg.....",
        "...aaaCaaa....",
        "..aawaaaaaA...",
        ".aawaaaaaaAA..",
        ".aaaaaaaaaAA..",
        ".aaaaaaaaaAA..",
        ".aaaaaaaaaAA..",
        "..aaaaaaaAA...",
        "..aaaaaaaAA...",
        "...aaAaaAA....",
        "....A..AA.....",
        "..............",
        "..............",
    ],
    "food_onigiri": [
        "......ww......",
        ".....wwwW.....",
        "....wwwwwW....",
        "....wwwwwW....",
        "...wwwwwwwW...",
        "...wwwwwwwW...",
        "..wwwwwwwwwW..",
        "..wwwwwwwwwW..",
        ".wwweeeeeewWW.",
        ".wwweeeeeewWW.",
        ".wwweeeeeewWW.",
        "..WWeeeeeeWW..",
        "..............",
        "..............",
    ],
    "food_cake": [
        "......aa......",
        "......aA......",
        "..wwwwwwwwwW..",
        ".wwwwwwwwwwWW.",
        ".ppppppppppPP.",
        ".ttttttttttTT.",
        ".ttttttttttTT.",
        ".wwwwwwwwwwWW.",
        ".ppppppppppPP.",
        ".ttttttttttTT.",
        ".ttttttttttTT.",
        "..TTTTTTTTTT..",
        "..............",
        "..............",
    ],
    "food_donut": [
        "..............",
        "....pppppP....",
        "..pppbpppppP..",
        ".ppypppppypPP.",
        ".pppppTTpppPP.",
        "ppppT....TpppP",
        "pbppT....TppyP",
        "ppppT....TpppP",
        ".TppppTTppppP.",
        ".TTppypppbpPT.",
        "..TTTpppppTT..",
        "....TTTTTT....",
        "..............",
        "..............",
    ],
    "food_juice": [
        "........r.....",
        "........r.....",
        "...wwwwwrwW...",
        "...woooorooW..",
        "...wooooooOW..",
        "...wooooooOW..",
        "...wooooooOW..",
        "...wyyyoooOW..",
        "...wooooooOW..",
        "...wooooooOW..",
        "...wooooooOW..",
        "....WWWWWWW...",
        "..............",
        "..............",
    ],
    "food_pudding": [
        "..............",
        "......aa......",
        ".....CCCC.....",
        "....CCCCCC....",
        "....yyyyyY....",
        "...yyyyyyyY...",
        "...ywyyyyyY...",
        "..yyyyyyyyyY..",
        "..yyyyyyyyyY..",
        ".yyyyyyyyyyYY.",
        "wwwwwwwwwwwwwW",
        ".WWWWWWWWWWWW.",
        "..............",
        "..............",
    ],
}

# 哭鬧思考雲 44×32（繪製區 42×30），尾巴在左下
def cloud():
    W, H = 42, 30
    g = [["."] * W for _ in range(H)]
    blobs = [(12, 11, 9), (22, 8, 10), (31, 11, 9), (17, 16, 8), (27, 16, 8)]
    for y in range(H):
        for x in range(W):
            for cx, cy, r in blobs:
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                    g[y][x] = "w"
    for y in range(H):  # 右下陰影一階
        for x in range(W):
            if g[y][x] == "w":
                below = y + 1 >= H or g[y + 1][x] == "."
                right = x + 1 >= W or g[y][x + 1] == "."
                if below or right:
                    g[y][x] = "W"
    for x, y in [(5, 25), (6, 25), (5, 26), (6, 26), (2, 28), (1, 28)]:
        g[y][x] = "w"
    return ["".join(r) for r in g]


def spec(name, table, canvas=(16, 16)):
    frames = [{"name": k, "layers": {"art": {"rows": k}}} for k in table]
    return {
        "schema": "codeart2d.pixelspec.v1", "name": name, "canvas": list(canvas),
        "palette": PAL, "outline": {"mode": "solid", "color": "k"}, "poses": table,
        "layers": [{"name": "art", "origin": [1, 1], "rows": next(iter(table))}], "frames": frames,
    }


THUMB = {
    "shirt": [
        "..............",
        "...ccc..ccC...",
        "..cccc..cccC..",
        ".ccccccaccccC.",
        "cccccccaccccCC",
        "ccc.cccaccC.CC",
        "....cccaccC...",
        "....ccccccC...",
        "....nnnnnnN...",
        "....nnnnnnN...",
        "....nnn.nnN...",
        "....nnn.nnN...",
        "....NNN.NNN...",
        "..............",
    ],
    "dress": [
        "..............",
        "....cc..cC....",
        "....cc..cC....",
        "...cccccccC...",
        "..ccccccccCC..",
        "..cc.cccccC.C.",
        "....cccccC....",
        "....aaaaaa....",
        "...cccccccC...",
        "..ccccccccCC..",
        ".cccccccccCCC.",
        "ccccccccccCCCC",
        "CCCCCCCCCCCCCC",
        "..............",
    ],
}


def thumb_spec(gender):
    import gen_player as P
    shape = "shirt" if gender == "boy" else "dress"
    pal = {"k": "#6a4a3a"}
    pal.update(P.OUTFITS[gender]["baby_a"])
    return {
        "schema": "codeart2d.pixelspec.v1", "name": f"outfit_thumbs_{gender}", "canvas": [16, 16],
        "palette": pal, "variants": P.OUTFITS[gender], "outline": {"mode": "solid", "color": "k"},
        "layers": [{"name": "art", "origin": [1, 1], "rows": THUMB[shape]}],
    }


ARROW_UP = [
    "......aa......",
    ".....aaaA.....",
    "....aaaaaA....",
    "...aawaaaaA...",
    "..aawaaaaaaA..",
    ".aaaaaaaaaaaA.",
    "aaaaaaaaaaaaaA",
    "....aaaaaA....",
    "....aaaaaA....",
    "....aaaaaA....",
    "....aaaaaA....",
    "....aaaaaA....",
    "....AAAAAA....",
    "..............",
]


def rotate(rows, turns):
    g = [list(r) for r in rows]
    for _ in range(turns):  # 順時針 90°
        g = [list(r) for r in zip(*g[::-1])]
    return ["".join(r) for r in g]


def arrows_spec():
    lanes = {"left": ("r", "R", 3), "down": ("b", "B", 2), "up": ("g", "G", 0), "right": ("y", "Y", 1)}
    poses, frames = {}, []
    for name, (c, d, turns) in lanes.items():
        rows = [r.replace("a", c).replace("A", d) for r in ARROW_UP]
        poses[name] = rotate(rows, turns)
        frames.append({"name": f"arrow_{name}", "layers": {"art": {"rows": name}}})
    ring = ["".join("W" if (x in (0, 13) or y in (0, 13)) and not (x in (0, 13) and y in (0, 13)) else "."
                    for x in range(14)) for y in range(14)]
    poses["target"] = ring
    frames.append({"name": "target", "layers": {"art": {"rows": "target"}}})
    return {
        "schema": "codeart2d.pixelspec.v1", "name": "arrows", "canvas": [16, 16], "palette": PAL,
        "outline": {"mode": "solid", "color": "k"}, "poses": poses,
        "layers": [{"name": "art", "origin": [1, 1], "rows": "up"}], "frames": frames,
    }


MARKER = [
    ".pp.pp",
    "pwpppP",
    "ppppPP",
    ".ppPP.",
    "..PP..",
]


def main():
    here = Path(__file__).parent
    for gender in ("boy", "girl"):
        (here / f"outfit_thumbs_{gender}.pixelspec.json").write_text(json.dumps(thumb_spec(gender), ensure_ascii=False, indent=1), encoding="utf-8")
    (here / "arrows.pixelspec.json").write_text(json.dumps(arrows_spec(), ensure_ascii=False, indent=1), encoding="utf-8")
    mk = {"schema": "codeart2d.pixelspec.v1", "name": "marker", "canvas": [8, 7], "palette": PAL,
          "outline": {"mode": "solid", "color": "k"}, "layers": [{"name": "art", "origin": [1, 1], "rows": MARKER}]}
    (here / "marker.pixelspec.json").write_text(json.dumps(mk, ensure_ascii=False, indent=1), encoding="utf-8")
    for name, data, canvas in (("icons", ICONS, (16, 16)), ("foods", FOODS, (16, 16)),
                               ("cloud", {"cloud": cloud()}, (44, 32))):
        (here / f"{name}.pixelspec.json").write_text(json.dumps(spec(name, data, canvas), ensure_ascii=False, indent=1), encoding="utf-8")
    print("ok")


if __name__ == "__main__":
    main()
