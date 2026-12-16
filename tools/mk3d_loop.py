#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""3D 루프 mp4(640×640 흰 배경) → 512×380 알파 webm (앱 카드용).

  python3 tools/mk3d_loop.py <in.mp4> <out.webm> [--key=90]

  · 흰 배경 키잉은 work/rekki-3d-loops/tools/key_white.py + clean_floor.py 를 그대로 쓴다.
  · 프레임 전체의 알파 합집합 bbox 로 512:380 비율 상자(아래·가운데 정렬)를 잘라 스케일.
"""
import glob
import os
import shutil
import subprocess
import sys

import numpy as np
from PIL import Image

LOOPS = "/workspace/work/rekki-3d-loops"
KEY = os.path.join(LOOPS, "tools", "key_white.py")
FLOOR = os.path.join(LOOPS, "tools", "clean_floor.py")
WORK = "/workspace/tmp/mk3d"


def sh(cmd):
    print(" $", " ".join(cmd)[:160], flush=True)
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL)


def main():
    src = os.path.abspath(sys.argv[1])
    out = os.path.abspath(sys.argv[2])
    dark = "90"
    for a in sys.argv[3:]:
        if a.startswith("--key="):
            dark = a.split("=", 1)[1]
    os.makedirs(WORK, exist_ok=True)
    raw = os.path.join(WORK, "raw")
    k1 = os.path.join(WORK, "key")
    k2 = os.path.join(WORK, "clean")
    for d in (raw, k1, k2):
        shutil.rmtree(d, ignore_errors=True)
        os.makedirs(d, exist_ok=True)

    sh(["ffmpeg", "-y", "-v", "error", "-i", src, os.path.join(raw, "f%04d.png")])
    n = len(glob.glob(os.path.join(raw, "*.png")))
    print("frames", n, flush=True)
    sh(["python3", KEY, raw, k1, "--dark", dark])
    sh(["python3", FLOOR, k1, k2])

    # 알파 합집합 bbox
    x0, y0, x1, y1 = 10 ** 9, 10 ** 9, -1, -1
    files = sorted(glob.glob(os.path.join(k2, "*.png")))
    for f in files[::3]:
        a = np.array(Image.open(f).convert("RGBA"))[:, :, 3]
        ys, xs = np.nonzero(a > 24)
        if len(xs) == 0:
            continue
        x0, x1 = min(x0, xs.min()), max(x1, xs.max())
        y0, y1 = min(y0, ys.min()), max(y1, ys.max())
    W, H = Image.open(files[0]).size
    print("bbox", x0, y0, x1, y1, "of", W, H, flush=True)
    # 512:380 비율 상자
    ratio = 512 / 380
    bw = x1 - x0 + 1
    bh = y1 - y0 + 1
    cw = max(bw, int(round(bh * ratio)))
    ch = int(round(cw / ratio))
    cx = (x0 + x1) // 2
    cy = (y0 + y1) // 2
    # 아래쪽 정렬(바퀴가 바닥에 닿게)
    cy = y1 - ch // 2 + 2
    x = max(0, min(W - cw, cx - cw // 2))
    y = max(0, min(H - ch, cy - ch // 2))
    if cw > W:
        cw = W
        ch = int(round(cw / ratio))
        y = max(0, min(H - ch, y1 - ch + 2))
    print("crop", cw, ch, x, y, flush=True)

    sh(["ffmpeg", "-y", "-v", "error", "-framerate", "24", "-i", os.path.join(k2, "f%04d.png"),
        "-vf", "crop=%d:%d:%d:%d,scale=512:380:flags=lanczos" % (cw, ch, x, y),
        "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", "0", "-crf", "37",
        "-auto-alt-ref", "0", "-row-mt", "1", "-an", out])
    print("done", out, os.path.getsize(out), flush=True)


if __name__ == "__main__":
    main()
