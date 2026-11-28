"""NPC PixelSpec（程式繪製，無圖片模型）：野餐朋友 3 人、舞會賓客 4 人。
沿用主角身體模板；髮型、髮色、膚色、服裝不同，且不使用主角的棕髮。少年、成人兩種體型。
"""
import json
from pathlib import Path

import gen_player as P

SKIN = {"light": ("#fbdcc0", "#eab58e"), "fair": ("#ffe6d0", "#f0c4a0"), "tan": ("#e8b48a", "#c98f6b")}
HAIR = {"blonde": ("#f2d36b", "#d4b048"), "black": ("#4a4250", "#332d3a"), "auburn": ("#b8503a", "#8e3a2a"),
        "ash": ("#c9c2b8", "#a29a8f")}

# id: (性別, 髮型, 髮色, 膚色, 衣服 c/C/n/N/a, 用途)
NPCS = {
    "friend_mint": ("girl", "bob", "blonde", "fair", P.V("#9fd8c8", "#78b8a6", a="#fdfaf4"), "picnic"),
    "friend_orange": ("boy", "spiky", "black", "tan", P.V("#ffc36e", "#e8a04a", "#8a9fb8", "#6f849e", "#ffc36e"), "picnic"),
    "friend_lilac": ("girl", "twin", "auburn", "light", P.V("#b983ff", "#9562d8", a="#ffd34e"), "picnic"),
    "guest_lily": ("girl", "long", "blonde", "light", P.V("#8fbf7a", "#6fa35c", a="#ffd34e"), "ball"),
    "guest_zhe": ("boy", "spiky", "black", "light", P.V("#3d5a80", "#2e476a", "#3d5a80", "#2e476a", "#ffd34e"), "ball"),
    "guest_kai": ("boy", "buzz", "auburn", "tan", P.V("#8c3f5d", "#6e2e48", "#8c3f5d", "#6e2e48", "#fdfaf4"), "ball"),
    "guest_qing": ("girl", "bob", "black", "fair", P.V("#8ec5e8", "#5f9cc8", a="#fdfaf4"), "ball"),
}


def figure(stage, gender, style, face, bob):
    name, hh, th, lh, tw = stage
    g = P.blank()
    top = P.head_top(stage)
    hb = P.draw_head(g, top, hh, gender, face, style)
    P.draw_body(g, stage, hb + 1, gender)
    if bob:
        cut = hb + th
        for y in range(cut, 0, -1):
            g[y] = list(g[y - 1])
        g[0] = ["."] * P.W
    return ["".join(r) for r in g]


def spec(npc_id):
    gender, style, hair, skin, cloth, use = NPCS[npc_id]
    poses, frames, clips = {}, [], {}
    acts = [("idle0", "idle", 0), ("idle1", "idle", 1)] + ([("happy", "eat1", 0)] if use == "picnic" else [])
    for st in (P.STAGES[2:] if use == "picnic" else P.STAGES[3:]):  # 野餐 10 歲起，含兒童體型
        n = st[0]
        for fname, face, bob in acts:
            key = f"{n}_{fname}"
            poses[key] = figure(st, gender, style, face, bob)
            frames.append({"name": key, "layers": {"fig": {"rows": key}}})
        clips[f"{n}_idle"] = {"frames": [f"{n}_idle0", f"{n}_idle1"], "duration_ms": 500, "loop": True}
    pal = {k: v for k, v in P.PALETTE.items() if k not in ("p", "P")}
    pal.update(cloth)
    pal["h"], pal["H"] = HAIR[hair]
    pal["s"], pal["S"] = SKIN[skin]
    return {
        "schema": "codeart2d.pixelspec.v1", "name": npc_id, "canvas": [P.W, P.H], "anchor_px": [16, 47],
        "palette": pal, "outline": {"mode": "solid", "color": "k"}, "poses": poses,
        "layers": [{"name": "fig", "origin": [0, 0], "rows": frames[0]["name"]}], "frames": frames, "clips": clips,
    }


def main():
    here = Path(__file__).parent
    for npc_id in NPCS:
        (here / f"npc_{npc_id}.pixelspec.json").write_text(json.dumps(spec(npc_id), ensure_ascii=False, indent=1), encoding="utf-8")
    print("ok")


if __name__ == "__main__":
    main()
