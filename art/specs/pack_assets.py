"""把 art/raw/ 的 codeart2d 輸出整理成遊戲用 spritesheet，並寫 config/asset-manifest.json。
原始輸出保留在 art/raw/，不覆蓋。執行：python art/specs/pack_assets.py（專案根目錄）。
"""
import json
import shutil
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "art" / "raw"
PUB = ROOT / "game" / "public" / "assets"
SCALE = 3
STAGES = ["baby", "toddler", "child", "teen", "adult"]
FR = ["idle0", "idle1", "cry0", "cry1", "eat0", "eat1"]
manifest = []


def strip(files, out, fw, fh):
    im = Image.new("RGBA", (fw * len(files), fh), (0, 0, 0, 0))
    for i, f in enumerate(files):
        im.alpha_composite(Image.open(f).convert("RGBA"), (i * fw, 0))
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out)
    return im.size


def rel(p):
    return p.relative_to(ROOT).as_posix()


def add(id, cat, path, src, disp, fw=None, fh=None, n=None, load="image", scenes=(), extra=None):
    e = {"id": id, "category": cat, "path": rel(path), "sourceSize": list(src), "displayScale": SCALE,
         "displaySize": [disp[0] * SCALE, disp[1] * SCALE], "load": load, "scenes": list(scenes),
         "artSource": "code-drawn, no image model", "status": "done"}
    if fw:
        e.update(frameWidth=fw, frameHeight=fh, frameCount=n)
    if extra:
        e.update(extra)
    manifest.append(e)


def main():
    # 主角：每個性別 × 服裝一張 30 格橫條（5 階段 × 6 動作）
    order = [f"{s}_{f}" for s in STAGES for f in FR]
    for g in ("boy", "girl"):
        for var in sorted(p.name for p in (RAW / f"player_{g}").iterdir() if p.is_dir()):
            files = [RAW / f"player_{g}" / var / "frames" / f"{k}.png" for k in order]
            out = PUB / "sprites" / f"player_{g}_{var}.png"
            size = strip(files, out, 32, 48)
            add(f"player_{g}_{var}", "player", out, size, (32, 48), 32, 48, len(files), "spritesheet",
                ["Home", "Picnic", "Ball", "Shop", "Ending", "Title"],
                {"frameOrder": "index = stage*6 + action；stage: baby,toddler,child,teen,adult；action: idle0,idle1,cry0,cry1,eat0,eat1",
                 "anchor": [16, 47]})
    # 走路：少年、成人 × 下／上／側 × 4 步（左走＝側面 flipX）
    walk_order = [f"{s}_{v}{i}" for s in ("child", "teen", "adult") for v in ("down", "up", "side") for i in range(4)]
    alt = {0: 2, 2: 0, 1: 3, 3: 1}
    for g in ("boy", "girl"):
        for var in sorted(p.name for p in (RAW / f"player_{g}_walk").iterdir() if p.is_dir()):
            d = RAW / f"player_{g}_walk" / var / "frames"
            files = []
            for k in walk_order:
                f = d / f"{k}.png"
                files.append(f if f.exists() else d / f"{k[:-1]}{alt[int(k[-1])]}.png")
            out = PUB / "sprites" / f"player_{g}_walk_{var}.png"
            size = strip(files, out, 32, 48)
            add(f"player_{g}_walk_{var}", "player", out, size, (32, 48), 32, 48, len(files), "spritesheet",
                ["Ball", "Shop"], {"frameOrder": "index = stage*12 + view*4 + step；stage: child,teen,adult；view: down,up,side(右；左用 flipX)",
                                   "anchor": [16, 47]})
    # NPC
    for d in sorted(RAW.glob("npc_*")):
        names = sorted(p.stem for p in (d / "base" / "frames").glob("*.png"))
        out = PUB / "sprites" / f"{d.name}.png"
        size = strip([d / "base" / "frames" / f"{n}.png" for n in names], out, 32, 48)
        add(d.name, "npc", out, size, (32, 48), 32, 48, len(names), "spritesheet",
            ["Picnic"] if "friend" in d.name else ["Ball"], {"frameNames": names, "anchor": [16, 47]})
    # 衣服縮圖：每個性別一張，依服裝順序
    import sys
    sys.path.insert(0, str(Path(__file__).parent))
    import gen_player as GP
    for g in ("boy", "girl"):
        order = list(GP.OUTFITS[g])
        files = [RAW / f"outfit_thumbs_{g}" / o / "frames" / f"outfit_thumbs_{g}.png" for o in order]
        out = PUB / "ui" / f"outfit_thumbs_{g}.png"
        size = strip(files, out, 16, 16)
        add(f"outfit_thumbs_{g}", "ui", out, size, (16, 16), 16, 16, len(files), "spritesheet", ["Home", "Shop"],
            {"frameNames": order})
    names = ["arrow_left", "arrow_down", "arrow_up", "arrow_right", "target"]
    out = PUB / "ui" / "arrows.png"
    size = strip([RAW / "arrows" / "base" / "frames" / f"{n}.png" for n in names], out, 16, 16)
    add("arrows", "ui", out, size, (16, 16), 16, 16, 5, "spritesheet", ["Dance"], {"frameNames": names})
    out = PUB / "ui" / "marker.png"
    shutil.copy(RAW / "marker" / "base" / "frames" / "marker.png", out)
    add("marker", "ui", out, (8, 7), (8, 7), scenes=["Ball", "Shop"])
    for bg, sc in (("bg_home_cloudy", "Home"), ("bg_home_rainy", "Home"), ("bg_picnic", "Picnic"), ("bg_ball", "Ball"), ("bg_shop", "Shop"), ("bg_title", "Title")):
        out = PUB / "backgrounds" / f"{bg}.png"
        shutil.copy(RAW / bg / "base" / "frames" / f"{bg}.png", out)
        add(bg, "background", out, (320, 180), (320, 180), scenes=[sc])
    acc_names = [f"{st}_{a}" for st in STAGES for a in ("bear_hood", "dino_hood", "detective_hat", "sailor_collar", "idol_star")]
    acc = [RAW / "player_acc" / "base" / "frames" / f"{n}.png" for n in acc_names]
    out = PUB / "sprites" / "player_acc.png"
    size = strip(acc, out, 32, 48)
    add("player_acc", "player", out, size, (32, 48), 32, 48, len(acc), "spritesheet", ["Home", "Picnic", "Ball", "Shop"],
        {"frameNames": acc_names, "frameOrder": "index = stage*5 + acc", "anchor": [16, 47]})
    # 圖示、食物
    for name, sub in (("icons", "ui"), ("foods", "items")):
        files = sorted((RAW / name / "base" / "frames").glob("*.png"))
        meta = json.loads((RAW / name / "codeart-meta.json").read_text(encoding="utf-8"))
        names = [f["name"] for f in meta.get("frames", [])] or [p.stem for p in files]
        files = [RAW / name / "base" / "frames" / f"{n}.png" for n in names]
        out = PUB / sub / f"{name}.png"
        size = strip(files, out, 16, 16)
        add(name, sub, out, size, (16, 16), 16, 16, len(files), "spritesheet", ["Home", "Picnic", "Shop", "Dance"],
            {"frameNames": names})
    # 雲朵、背景
    out = PUB / "ui" / "cloud.png"
    shutil.copy(RAW / "cloud" / "base" / "frames" / "cloud.png", out)
    add("cloud", "ui", out, (44, 32), (44, 32), scenes=["Home"])
    out = PUB / "backgrounds" / "bg_home.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy(RAW / "bg_home" / "base" / "frames" / "bg_home.png", out)
    add("bg_home", "background", out, (320, 180), (320, 180), scenes=["Home"])
    # pixelfx 特效
    for key in ("collect", "heart_beat", "confetti"):
        j = json.loads((PUB / "vfx" / f"{key}.json").read_text(encoding="utf-8"))["meta"]["pixelfx"]
        fw, fh = j["frameSize"]
        im = Image.open(PUB / "vfx" / f"{key}.png")
        add(f"fx_{key}", "vfx", PUB / "vfx" / f"{key}.png", im.size, (fw, fh), fw, fh, j["frames"], "atlas",
            ["Home", "Picnic", "Shop", "Ending"],
            {"atlasJson": rel(PUB / "vfx" / f"{key}.json"), "fps": j["fps"], "loop": j["loop"], "pivot": j["pivot"],
             "artSource": "pixelfx (MIT), recolored"})
    for e in manifest:
        assert (ROOT / e["path"]).exists(), e["path"]
    # 程式即時產生的特效（不是圖片檔）
    vfx = json.loads((ROOT / "config" / "vfx-generation.json").read_text(encoding="utf-8"))
    runtime = [{"id": e["id"], "category": "vfx", "load": "runtime (Phaser particles / tween)", "status": "pending（STEP 12 實作）"}
               for e in vfx["effects"] if "tool" not in e]
    data = {"generated": "2026-11-28", "pixelScale": SCALE, "sampling": "nearest", "assets": manifest,
            "runtimeEffects": runtime, "pendingAssets": {},
            "knownLimits": ["商店配件（帽子、兜帽、水手領）只有正面疊圖，走路時沿用正面疊圖"]}
    (ROOT / "config" / "asset-manifest.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    print(len(manifest), "assets")


if __name__ == "__main__":
    main()
