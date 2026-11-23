# -*- coding: utf-8 -*-
"""合成音（WebAudio の発振器・雑音）の代わりの効果音を、Kenney の CC0 素材から作り、
   assets/tsunagu-naraberu/sound/se_<名前>.mp3 に書く（Playgama の要件 3.3.2: 録った・音の道具で作った音だけ）。
   素材: Kenney「Interface Sounds」「Impact Sounds」（CC0。https://kenney.nl/assets/interface-sounds ・ /impact-sounds）。
         取ってきて E:\\tmp\\kenney_dl\\interface-sounds・impact-sounds に展開したもの（License.txt は CC0）。
   頭の無音を削り、長さを上限で切って終わりをフェードし、山の高さでそろえる（モノラル 44.1kHz 96kbps）。
   使い方: python _dev/tsunagu-naraberu/make_se_kenney.py
   選び方: 2026-11-23 に候補の長さと明るさ（周波数の重心）を測って、場面に合うものを名前で決めた。"""
import io
import subprocess
import sys
from pathlib import Path

import numpy as np

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
SRC = Path(r"E:\tmp\kenney_dl")
OUT = Path(__file__).resolve().parents[2] / "assets" / "tsunagu-naraberu" / "sound"
SR = 44100

# 名前 → (素材のファイル名, 長さの上限 秒, 山の高さ dBFS, 場面)。何度も続けて鳴る音ほど小さく
SPEC = {
    "glint": ("glass_004.ogg", 0.35, -9, "ならべる派がそろって光る"),
    "reveal": ("tick_002.ogg", 0.12, -12, "おじゃまが 1 マスずつパネルに戻る（高さを上げて続けて鳴らす）"),
    "thaw": ("impactGlass_light_002.ogg", 0.3, -6, "おじゃまの塊にひびが入る"),
    "break": ("impactGlass_heavy_001.ogg", 0.5, -4, "おじゃまを消す"),
    "sparkle": ("confirmation_002.ogg", 0.6, -5, "6 つ以上消す・大きな塊がほどけきる"),
    "clash": ("impactMetal_light_003.ogg", 0.4, -5, "相殺の「キン」"),
    "ui": ("select_004.ogg", 0.2, -10, "メニューのボタン"),
}


def find(name):
    hits = list(SRC.rglob(name))
    if not hits:
        raise FileNotFoundError(f"{name} が {SRC} に無い（Kenney の素材を展開してから）")
    return hits[0]


def decode(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def make(name, src, cap, top_db):
    x = decode(src)
    a = np.abs(x)
    on = np.nonzero(a >= a.max() * 10 ** (-45 / 20))[0]
    y = x[on[0]:on[-1] + 1]
    n = min(len(y), int(cap * SR))
    cut = n < len(y)
    y = y[:n].copy()
    fade = min(int((0.3 * cap if cut else 0.02) * SR), n // 3)
    if fade > 0:
        y[-fade:] *= np.linspace(1, 0, fade, dtype=np.float32)
    y *= (10 ** (top_db / 20)) / max(1e-9, float(np.abs(y).max()))
    dst = OUT / f"se_{name}.mp3"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                    "-map_metadata", "-1", "-b:a", "96k", str(dst)], input=y.astype(np.float32).tobytes(), check=True)
    return n / SR, dst


def main():
    for name, (file, cap, top_db, scene) in SPEC.items():
        sec, dst = make(name, find(file), cap, top_db)
        print(f"{name:8s} {file:28s} → {dst.name} {sec:.2f}s {dst.stat().st_size // 1024}KB  {scene}")


if __name__ == "__main__":
    main()
