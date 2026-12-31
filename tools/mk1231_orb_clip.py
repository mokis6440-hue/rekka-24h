#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v914 (#237913) — 승인된 720×1280 흰 배경 AI 영상 → 구슬(#rkOrb)용 640×640 투명 VP9 알파 .webm

  python3 tools/mk1231_orb_clip.py <in.mp4> <out.webm> [--crf=32]

  · 흰 배경 매트: tmp/_v905_matte_webm.py 의 flood-fill + 저채도 밝은 배경 키잉 그대로 사용
  · 프레임별 알파 bbox 합집합(작은 잔점 제외) → 정사각형 크롭(가운데 정렬 · 4% 여백 · 화면 밖이면 투명 패딩)
  · 640×640 Lanczos 스케일 → 24fps VP9 yuva420p (기존 orb 영상들과 같은 규격 · 무음)
"""
import sys, os
import cv2
import numpy as np

def matte_fg(im):
    h, w = im.shape[:2]
    mask = np.zeros((h + 2, w + 2), np.uint8)
    flags = 4 | cv2.FLOODFILL_MASK_ONLY | cv2.FLOODFILL_FIXED_RANGE | (255 << 8)
    lo = (16, 16, 16); up = (16, 16, 16)
    for x in range(1, w - 1, 2):
        for y in (1, h - 2):
            if mask[y + 1, x + 1] == 0:
                cv2.floodFill(im, mask, (x, y), 0, lo, up, flags)
    for y in range(1, h - 1, 2):
        for x in (1, w - 2):
            if mask[y + 1, x + 1] == 0:
                cv2.floodFill(im, mask, (x, y), 0, lo, up, flags)
    bg = mask[1:-1, 1:-1].astype(bool)
    mn = im.min(axis=2).astype(np.int16); mx = im.max(axis=2).astype(np.int16)
    light = (mn >= 150) & ((mx - mn) <= 78)
    cand = (bg | light).astype(np.uint8)
    seed = np.zeros((h, w), np.uint8)
    k = np.ones((3, 3), np.uint8)
    seed[(cv2.dilate(bg.astype(np.uint8), k) > 0) & (cand > 0)] = 255
    seed[bg] = 255
    nlab, lab = cv2.connectedComponents(cand, connectivity=4)
    keep = np.zeros(nlab, bool)
    keep[np.unique(lab[seed > 0])] = True
    fg = (~keep[lab]).astype(np.uint8) * 255
    n2, lab2, stats, _ = cv2.connectedComponentsWithStats(fg, connectivity=8)
    for i in range(1, n2):
        if stats[i, cv2.CC_STAT_AREA] < 500:
            fg[lab2 == i] = 0
    return fg

def alpha8(fg):
    a = cv2.GaussianBlur(fg, (0, 0), 1.0).astype(np.float32) / 255.0
    a = np.clip((a - 0.08) / 0.84, 0, 1)
    return (a * 255).astype(np.uint8)

def main():
    src = os.path.abspath(sys.argv[1]); out = os.path.abspath(sys.argv[2])
    crf = '32'; size = 640
    for a in sys.argv[3:]:
        if a.startswith('--crf='): crf = a.split('=', 1)[1]
    cap = cv2.VideoCapture(src)
    fps = cap.get(cv2.CAP_PROP_FPS) or 24.0
    n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    W = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)); H = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    frames = []
    while True:
        ok, fr = cap.read()
        if not ok: break
        frames.append(fr)
    print('SRC', W, H, round(fps, 3), n, 'read', len(frames), flush=True)

    # 1) bbox 합집합 (4프레임마다 · 잔점 < 1500px 제외, 가장 큰 덩어리 포함)
    x0 = y0 = 10 ** 9; x1 = y1 = -1
    for i in range(0, len(frames), 4):
        fg = matte_fg(frames[i].copy())
        n2, lab2, stats, _ = cv2.connectedComponentsWithStats(fg, connectivity=8)
        big = [k for k in range(1, n2) if stats[k, cv2.CC_STAT_AREA] >= 1500]
        if not big: continue
        x0 = min(x0, min(int(stats[k, cv2.CC_STAT_LEFT]) for k in big))
        y0 = min(y0, min(int(stats[k, cv2.CC_STAT_TOP]) for k in big))
        x1 = max(x1, max(int(stats[k, cv2.CC_STAT_LEFT] + stats[k, cv2.CC_STAT_WIDTH]) for k in big))
        y1 = max(y1, max(int(stats[k, cv2.CC_STAT_TOP] + stats[k, cv2.CC_STAT_HEIGHT]) for k in big))
    print('bbox', x0, y0, x1, y1, flush=True)
    bw = x1 - x0; bh = y1 - y0
    side = int(round(max(bw, bh) * 1.04))
    cx = (x0 + x1) / 2.0; cy = (y0 + y1) / 2.0
    # 정사각 크롭 좌상단 (음수/초과 가능 → 투명 패딩)
    ox = int(round(cx - side / 2.0)); oy = int(round(cy - side / 2.0))
    print('crop side', side, 'origin', ox, oy, flush=True)

    cmd = ['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', '%dx%d' % (size, size), '-r', str(fps), '-i', '-',
           '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', crf, '-auto-alt-ref', '0',
           '-g', '48', '-row-mt', '1', '-an', '-metadata:s:v:0', 'alpha_mode=1', out]
    p = __import__('subprocess').Popen(cmd, stdin=__import__('subprocess').PIPE)
    for i, fr in enumerate(frames):
        a8 = alpha8(matte_fg(fr.copy()))
        rgba = np.dstack([fr[:, :, 2], fr[:, :, 1], fr[:, :, 0], a8])
        # 정사각 크롭(+투명 패딩)
        canvas = np.zeros((side, side, 4), np.uint8)
        sx0 = max(0, ox); sy0 = max(0, oy); sx1 = min(W, ox + side); sy1 = min(H, oy + side)
        canvas[sy0 - oy:sy1 - oy, sx0 - ox:sx1 - ox] = rgba[sy0:sy1, sx0:sx1]
        small = cv2.resize(canvas, (size, size), interpolation=cv2.INTER_AREA)
        p.stdin.write(small.tobytes())
        if (i + 1) % 24 == 0:
            print('  frame', i + 1, 'alpha mean %.1f' % float(a8.mean()), flush=True)
    p.stdin.close()
    rc = p.wait()
    print('DONE', len(frames), 'frames rc', rc, out, os.path.getsize(out) if os.path.exists(out) else -1, flush=True)

if __name__ == '__main__':
    main()
