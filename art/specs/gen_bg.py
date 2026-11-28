"""背景 PixelSpec（程式繪製，無圖片模型）。320×180，以 segments 輸出。
目前：bg_home（家）。版面避開左側按鈕欄（x<80）、上方心情條、右下金錢。
"""
import json
from pathlib import Path

W, H = 320, 180
PAL = {
    "k": "#6a4a3a",  # 深可可
    "q": "#fdf0e2", "Q": "#f6e4cf",  # 牆 奶油／條紋
    "l": "#f3d9b1", "L": "#e8c89a",  # 淺木
    "m": "#e2a86b", "M": "#c98f55",  # 暖木
    "d": "#a5805f",  # 深木
    "r": "#c0566e", "R": "#a8455c", "p": "#e07d93", "P": "#f2a3b4",  # 地毯
    "s": "#bfe3f2", "S": "#a6d3e8", "w": "#ffffff",  # 窗、天空
    "g": "#8fbf7a", "G": "#6fa35c",  # 植物
    "b": "#8ec5e8", "y": "#ffd34e", "c": "#c69c6d",
    "h": "#b5d99e", "Y": "#e2a86b", "x": "#d08566", "X": "#a8604a",
    # 窗外天氣（開發者 2026-11-28 追加：晴、陰、雨）
    "n": "#d3d9de", "N": "#c2cad1", "o": "#eef1f3", "O": "#aeb8c0",  # 陰天：灰天空、淺／深雲
    "u": "#93a3b2", "U": "#8292a2", "e": "#6f7f8f", "E": "#c8d6e2",  # 雨天：深灰藍天空、烏雲、雨絲
}


def grid():
    return [["q"] * W for _ in range(H)]


def rect(g, x0, y0, x1, y1, ch):
    for y in range(max(0, y0), min(H, y1 + 1)):
        for x in range(max(0, x0), min(W, x1 + 1)):
            g[y][x] = ch


def ellipse(g, cx, cy, rx, ry, ch):
    for y in range(cy - ry, cy + ry + 1):
        for x in range(cx - rx, cx + rx + 1):
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0 and 0 <= x < W and 0 <= y < H:
                g[y][x] = ch


def home(weather="sunny"):
    """weather: sunny／cloudy／rainy（只改窗外天空與地板窗光）。"""
    g = grid()
    FLOOR = 122
    # 牆面直條紋
    for x in range(0, W, 12):
        rect(g, x, 0, x, FLOOR - 6, "Q")
    # 踢腳板
    rect(g, 0, FLOOR - 5, W - 1, FLOOR - 2, "m")
    rect(g, 0, FLOOR - 5, W - 1, FLOOR - 5, "l")
    rect(g, 0, FLOOR - 1, W - 1, FLOOR - 1, "k")
    # 木地板：每 8 列一片，接縫交錯
    for i, y in enumerate(range(FLOOR, H, 8)):
        rect(g, 0, y, W - 1, y + 7, "m" if i % 2 == 0 else "L" if False else "m")
        rect(g, 0, y + 7, W - 1, y + 7, "M")
        off = 0 if i % 2 == 0 else 24
        for x in range(off, W, 48):
            rect(g, x, y, x, y + 6, "M")
    # 窗戶（左中）＋窗外天空與雲
    wx0, wy0, wx1, wy1 = 96, 36, 150, 86
    rect(g, wx0 - 3, wy0 - 3, wx1 + 3, wy1 + 3, "k")
    rect(g, wx0 - 2, wy0 - 2, wx1 + 2, wy1 + 2, "l")
    sky, sky2 = {"sunny": ("s", "S"), "cloudy": ("n", "N"), "rainy": ("u", "U")}[weather]

    def ellipse(g, cx, cy, rx, ry, ch):  # 窗外雲朵只畫在玻璃範圍內
        for y in range(max(wy0, cy - ry), min(wy1, cy + ry) + 1):
            for x in range(max(wx0, cx - rx), min(wx1, cx + rx) + 1):
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0:
                    g[y][x] = ch

    rect(g, wx0, wy0, wx1, wy1, sky)
    rect(g, wx0, wy1 - 10, wx1, wy1, sky2)
    if weather == "sunny":
        ellipse(g, wx0 + 14, wy0 + 14, 8, 4, "w")
        ellipse(g, wx0 + 38, wy0 + 26, 7, 3, "w")
    elif weather == "cloudy":
        ellipse(g, wx0 + 12, wy0 + 10, 12, 5, "O")
        ellipse(g, wx0 + 12, wy0 + 9, 11, 4, "o")
        ellipse(g, wx0 + 40, wy0 + 20, 13, 5, "O")
        ellipse(g, wx0 + 40, wy0 + 19, 12, 4, "o")
        ellipse(g, wx0 + 22, wy0 + 32, 10, 4, "O")
    else:
        ellipse(g, wx0 + 10, wy0 + 6, 14, 6, "e")
        ellipse(g, wx0 + 38, wy0 + 8, 16, 7, "e")
        ellipse(g, wx0 + 26, wy0 + 4, 10, 5, "e")
        # 靜態雨絲（遊戲中另有落下的雨滴動畫）
        for i, x in enumerate(range(wx0 + 2, wx1, 5)):
            for y in range(wy0 + 14 + (i * 7) % 9, wy1 - 2, 12):
                if g[y][x] == sky or g[y][x] == sky2:
                    g[y][x] = "E"
                    if y + 1 <= wy1 and g[y + 1][x] in (sky, sky2):
                        g[y + 1][x] = "E"
    rect(g, (wx0 + wx1) // 2 - 1, wy0, (wx0 + wx1) // 2, wy1, "l")
    rect(g, wx0, (wy0 + wy1) // 2 - 1, wx1, (wy0 + wy1) // 2, "l")
    rect(g, wx0 - 6, wy1 + 4, wx1 + 6, wy1 + 7, "m")  # 窗台
    rect(g, wx0 - 6, wy1 + 7, wx1 + 6, wy1 + 7, "M")
    ellipse = globals()["ellipse"]
    # 窗台小盆栽
    rect(g, wx1 - 8, wy1 - 2, wx1 - 2, wy1 + 3, "r")
    ellipse(g, wx1 - 5, wy1 - 6, 5, 4, "g")
    ellipse(g, wx1 - 3, wy1 - 7, 2, 2, "G")
    # 書櫃（右側）
    bx0, by0, bx1 = 252, 52, 300
    rect(g, bx0 - 1, by0 - 1, bx1 + 1, FLOOR - 2, "k")
    rect(g, bx0, by0, bx1, FLOOR - 3, "m")
    rect(g, bx1 - 2, by0, bx1, FLOOR - 3, "M")
    books = ["r", "g", "b", "y", "p", "c", "r", "b", "g", "y"]
    for row, sy in enumerate((by0 + 4, by0 + 24, by0 + 44)):
        rect(g, bx0 + 3, sy, bx1 - 3, sy + 16, "d")
        x = bx0 + 4
        i = row * 3
        while x < bx1 - 6:
            bw = 3 + (i % 2)
            bh = 12 + (i % 3) * 2
            rect(g, x, sy + 16 - bh, x + bw - 1, sy + 15, books[i % len(books)])
            rect(g, x + bw - 1, sy + 16 - bh, x + bw - 1, sy + 15, "k")
            x += bw + (1 if i % 4 == 3 else 0)
            i += 1
        rect(g, bx0 + 3, sy + 16, bx1 - 3, sy + 17, "M")
    # 書櫃頂小熊（愛心擺飾）
    ellipse(g, 276, by0 - 6, 5, 5, "p")
    ellipse(g, 272, by0 - 10, 2, 2, "p")
    ellipse(g, 280, by0 - 10, 2, 2, "p")
    rect(g, 275, by0 - 6, 277, by0 - 5, "r")
    # 窗光落在地板（只有晴天）
    for i, y in enumerate(range(FLOOR + 2, FLOOR + 30) if weather == "sunny" else []):
        x0 = 92 + i
        for x in range(x0, x0 + 50):
            if g[y][x] == "m":
                g[y][x] = "l"
            elif g[y][x] == "M":
                g[y][x] = "L"
    # 地毯（主角腳下）
    ellipse(g, 160, 152, 70, 17, "R")
    ellipse(g, 160, 151, 68, 15, "r")
    ellipse(g, 160, 151, 56, 11, "p")
    ellipse(g, 160, 151, 44, 7, "P")
    return g


def tree(g, cx, base, r):
    rect(g, cx - 2, base - r, cx + 1, base, "d")
    rect(g, cx + 1, base - r, cx + 1, base, "k")
    ellipse(g, cx, base - r - r // 2, r, r - 2, "G")
    ellipse(g, cx - 2, base - r - r // 2 - 2, r - 3, r - 5, "g")
    ellipse(g, cx - 4, base - r - r // 2 - 4, 2, 1, "h")


def picnic():
    """草地＋紅白格子墊（中央 x70–250, y67–133）＋外圍樹木；下方留食物托盤區。"""
    g = [["g"] * W for _ in range(H)]
    rect(g, 0, 0, W - 1, 18, "s")  # 天空
    ellipse(g, 60, 8, 14, 4, "w")
    ellipse(g, 240, 6, 18, 4, "w")
    rect(g, 0, 19, W - 1, 30, "G")  # 遠方草叢帶
    for x in range(0, W, 16):
        ellipse(g, x + 8, 20, 10, 5, "G")
    for i, (x, y) in enumerate([(30, 50), (95, 40), (180, 44), (270, 52), (60, 150), (300, 120), (20, 110), (250, 150)]):
        g[y][x] = "y" if i % 2 else "w"
        g[y + 1][x] = "G"
    for x in range(0, W, 7):  # 草紋
        for y in range(34 + (x * 13) % 9, H, 11):
            g[y][x] = "G"
    for cx, base, r in [(18, 44, 12), (300, 46, 13), (8, 128, 10), (312, 132, 11)]:
        tree(g, cx, base, r)
    # 格子野餐墊
    x0, y0, x1, y1 = 70, 67, 250, 133
    rect(g, x0 + 2, y1 + 1, x1 + 2, y1 + 2, "G")  # 陰影
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            g[y][x] = "r" if ((x - x0) // 18 + (y - y0) // 17) % 2 == 0 else "w"
    for x in range(x0, x1 + 1):
        g[y1][x] = "R" if g[y1][x] == "r" else "q"
    # 食物托盤（下方木托盤）
    rect(g, 64, 150, 256, 172, "k")
    rect(g, 65, 151, 255, 171, "m")
    rect(g, 65, 169, 255, 171, "M")
    rect(g, 65, 151, 255, 151, "l")
    return g


def ball():
    """玫瑰紅牆＋金色吊燈＋拼花地板（可走動 y53–157）。"""
    g = [["R"] * W for _ in range(H)]
    WALL = 46
    rect(g, 0, 0, W - 1, WALL, "r")
    for x in range(8, W, 40):  # 拱窗
        rect(g, x, 14, x + 18, WALL - 6, "k")
        rect(g, x + 1, 15, x + 17, WALL - 7, "S")
        ellipse(g, x + 9, 15, 9, 5, "k")
        ellipse(g, x + 9, 15, 8, 4, "S")
        rect(g, x + 9, 12, x + 9, WALL - 7, "k")
    rect(g, 0, 0, W - 1, 3, "y")  # 金色頂飾
    rect(g, 0, 4, W - 1, 4, "Y")
    rect(g, 0, WALL - 3, W - 1, WALL, "y")
    rect(g, 0, WALL + 1, W - 1, WALL + 1, "k")
    # 拼花地板（菱形交錯）
    for y in range(WALL + 2, H):
        for x in range(W):
            u, v = (x + y) // 10, (x - y) // 10
            g[y][x] = "m" if (u + v) % 2 == 0 else "M"
    # 中央紅地毯
    rect(g, 120, WALL + 2, 199, H - 1, "R")
    rect(g, 122, WALL + 2, 197, H - 1, "r")
    rect(g, 124, WALL + 2, 124, H - 1, "y")
    rect(g, 195, WALL + 2, 195, H - 1, "y")
    # 吊燈
    for cx in (60, 160, 260):
        rect(g, cx, 5, cx, 12, "k")
        ellipse(g, cx, 16, 11, 4, "Y")
        ellipse(g, cx, 15, 10, 3, "y")
        for dx in (-9, -3, 3, 9):
            rect(g, dx + cx, 10, dx + cx, 12, "w")
            g[9][dx + cx] = "y"
        for dx in (-8, 0, 8):
            g[20][cx + dx] = "y"
            g[21][cx + dx] = "Y"
    # 兩側布幔
    for x0 in (0, W - 10):
        rect(g, x0, 5, x0 + 9, WALL + 30, "R")
        for x in range(x0, x0 + 10, 3):
            rect(g, x, 5, x, WALL + 30, "r")
        rect(g, x0, WALL + 10, x0 + 9, WALL + 12, "y")
    return g


def shop():
    """磚紅街道，左衣服店（粉遮陽棚）、右食物店（黃遮陽棚）。店名招牌留空白由遊戲寫字。"""
    g = [["s"] * W for _ in range(H)]
    ellipse(g, 160, 8, 20, 4, "w")
    STREET = 88
    rect(g, 0, 18, W - 1, STREET - 1, "L")  # 後方牆面
    for y in range(18, STREET, 6):
        rect(g, 0, y, W - 1, y, "l")
    for cx, awn, awn2 in ((93, "P", "w"), (227, "y", "w")):
        x0, x1 = cx - 44, cx + 43
        rect(g, x0 - 1, 22, x1 + 1, STREET - 1, "k")
        rect(g, x0, 23, x1, STREET - 1, "q")
        rect(g, x0 + 14, 26, x1 - 14, 36, "k")  # 招牌
        rect(g, x0 + 15, 27, x1 - 15, 35, "w")
        for i, x in enumerate(range(x0 - 2, x1 + 3, 6)):  # 條紋遮陽棚
            rect(g, x, 40, min(x + 5, x1 + 2), 47, awn if i % 2 == 0 else awn2)
        for x in range(x0 - 2, x1 + 3, 6):
            ellipse(g, x + 3, 48, 3, 2, awn)
        rect(g, x0 - 2, 39, x1 + 2, 39, "k")
        # 櫥窗
        for wx in (x0 + 6, x1 - 24):
            rect(g, wx - 1, 53, wx + 19, 75, "k")
            rect(g, wx, 54, wx + 18, 74, "S")
            rect(g, wx, 54, wx + 3, 74, "w")
        # 門（門口為互動點，DOOR_Y=83）
        rect(g, cx - 11, 55, cx + 10, STREET - 1, "k")
        rect(g, cx - 10, 56, cx + 9, STREET - 1, "d")
        rect(g, cx - 1, 56, cx, STREET - 1, "k")
        g[72][cx - 4] = "y"
        g[72][cx + 3] = "y"
    # 街道磚
    rect(g, 0, STREET, W - 1, STREET + 2, "X")
    for i, y in enumerate(range(STREET + 3, H, 7)):
        rect(g, 0, y, W - 1, y + 6, "x")
        rect(g, 0, y + 6, W - 1, y + 6, "X")
        off = 0 if i % 2 == 0 else 7
        for x in range(off, W, 14):
            rect(g, x, y, x, y + 5, "X")
    # 路燈與花盆
    for x in (20, 160, 300):
        rect(g, x, 50, x + 1, STREET + 6, "k")
        ellipse(g, x, 48, 3, 3, "y")
    for x in (40, 136, 184, 280):
        rect(g, x - 5, STREET - 8, x + 5, STREET - 1, "r")
        ellipse(g, x, STREET - 10, 6, 4, "g")
        g[STREET - 12][x - 2] = "P"
        g[STREET - 11][x + 2] = "y"
    return g


def flower(g, x, y, petal):
    for dx, dy in ((0, -1), (-1, 0), (1, 0), (0, 1)):
        if 0 <= x + dx < W and 0 <= y + dy < H:
            g[y + dy][x + dx] = petal
    g[y][x] = "y"


def title():
    """標題：天空、山丘、三角旗串、兩側花叢；中央留給標題、性別選擇與名字輸入。"""
    g = [["s"] * W for _ in range(H)]
    rect(g, 0, 0, W - 1, 40, "b")
    for y in range(41, 60):  # 天空兩階（以抖動交界取代漸層）
        for x in range(W):
            if y < 50 and (x + y) % 2 == 0:
                g[y][x] = "b"
    ellipse(g, 290, 24, 12, 12, "y")  # 太陽
    for cx, cy, rx in ((40, 30, 16), (120, 18, 12), (220, 40, 14)):
        ellipse(g, cx, cy, rx, 4, "w")
        ellipse(g, cx - rx // 3, cy - 3, rx // 2, 3, "w")
    # 山丘
    ellipse(g, 60, 190, 120, 60, "G")
    ellipse(g, 260, 195, 130, 62, "G")
    ellipse(g, 160, 205, 170, 62, "g")
    # 三角旗串
    cols = ["r", "y", "b", "P", "g"]
    for i, x in enumerate(range(4, W - 4, 12)):
        sag = int(10 - abs((x - 160) / 16) ** 1.0 * 0.6)
        y0 = 4 + max(0, sag)
        rect(g, x, y0 - 1, x + 11, y0 - 1, "k")
        c = cols[i % len(cols)]
        for r in range(7):
            rect(g, x + 1 + r // 2, y0 + r, x + 10 - r // 2, y0 + r, c)
    # 兩側花叢
    for side in (0, 1):
        for i in range(26):
            x = (6 + (i * 7) % 34) if side == 0 else (W - 7 - (i * 19) % 34)
            y = 140 + ((i * 13) % 38 if side == 0 else (i * 5 + i * i) % 38)
            ellipse(g, x, y + 2, 4, 2, "G")
            flower(g, x, y, ["r", "P", "w", "p"][i % 4])
    # 中央小徑
    for y in range(150, H):
        half = 8 + (y - 150) * 2 // 3
        rect(g, 160 - half, y, 160 + half, y, "l")
        g[y][160 - half] = "L"
        g[y][160 + half] = "L"
    return g


def to_segments(g):
    out = []
    for row in g:
        segs, prev, n = [], row[0], 0
        for ch in row:
            if ch == prev:
                n += 1
            else:
                segs.append(f"{n}{prev}" if n > 1 else prev)
                prev, n = ch, 1
        segs.append(f"{n}{prev}" if n > 1 else prev)
        out.append("".join(segs))
    return out


def main():
    here = Path(__file__).parent
    for name, fn in (("bg_home", home), ("bg_home_cloudy", lambda: home("cloudy")), ("bg_home_rainy", lambda: home("rainy")),
                     ("bg_picnic", picnic), ("bg_ball", ball), ("bg_shop", shop), ("bg_title", title)):
        spec = {
            "schema": "codeart2d.pixelspec.v1", "name": name, "canvas": [W, H], "palette": PAL,
            "outline": {"mode": "none"},
            "layers": [{"name": "bg", "origin": [0, 0], "segments": to_segments(fn())}],
        }
        (here / f"{name}.pixelspec.json").write_text(json.dumps(spec, ensure_ascii=False, indent=1), encoding="utf-8")
    print("ok")


if __name__ == "__main__":
    main()
