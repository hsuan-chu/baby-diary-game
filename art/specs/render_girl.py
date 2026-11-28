"""渲染女生服裝規格（gen_girl.py 產生），整理到 pack_assets.py 讀取的位置：
  art/raw/player_girl/<outfit>/frames/        主畫面動作
  art/raw/player_girl_walk/<outfit>/frames/   走路
  art/raw/outfit_thumbs_girl/<outfit>/frames/ 縮圖
每份都用 codeart2d render_pixelspec.py --strict-qc；任何一份 QA 失敗就停止。
執行（專案根目錄）：python art/specs/render_girl.py
"""
import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SPECS = ROOT / "art" / "specs" / "girl"
RAW = ROOT / "art" / "raw"
RENDER = ROOT / ".claude" / "skills" / "codeart2d" / "scripts" / "render_pixelspec.py"
TARGET = {"player_girl": "player_girl", "player_girl_walk": "player_girl_walk", "thumb_girl": "outfit_thumbs_girl"}


def main():
    results = []
    for kind, folder in TARGET.items():
        dest_root = RAW / folder
        if dest_root.exists():
            shutil.rmtree(dest_root)
        dest_root.mkdir(parents=True)
        for spec in sorted(SPECS.glob(f"{kind}__*.pixelspec.json")):
            outfit = spec.name.split("__")[1].replace(".pixelspec.json", "")
            tmp = RAW / f"_tmp_{kind}_{outfit}"
            if tmp.exists():
                shutil.rmtree(tmp)
            cmd = [sys.executable, str(RENDER), "--spec", str(spec), "--output-dir", str(tmp), "--strict-qc"]
            if kind == "player_girl_walk":
                cmd.append("--allow-duplicate-half-cycle")
            r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8")
            if r.returncode != 0:
                print(r.stdout, r.stderr)
                raise SystemExit(f"render failed: {spec.name}")
            info = json.loads(r.stdout.strip().splitlines()[-1])
            results.append((kind, outfit, info["qa"], info.get("warned_checks")))
            shutil.move(str(tmp / "base"), str(dest_root / outfit))
            shutil.move(str(tmp / "codeart-meta.json"), str(dest_root / outfit / "codeart-meta.json"))
            shutil.rmtree(tmp)
    bad = [x for x in results if x[2] != "pass" or x[3]]
    print(f"{len(results)} renders, QA not clean: {bad}")


if __name__ == "__main__":
    main()
