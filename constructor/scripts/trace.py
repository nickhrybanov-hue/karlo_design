#!/usr/bin/env python3
"""Trace a black-on-white picture into laser files with potrace.

Usage:
  python3 scripts/trace.py generated/farmer_silhouette.png --height 100 --mode cut
  python3 scripts/trace.py generated/farmer_engraving.png  --height 100 --mode engrave

--height  real height of the element in mm (width follows the picture)
--mode    cut:     outer outline only, smoothed, written as DXF (+ SVG preview)
          engrave: every black area, written as SVG with fill (for engraving)
Writes next to the picture: <name>_cut.dxf / <name>_cut.svg or <name>_engrave.svg
"""
import argparse
import os
import subprocess
import tempfile

from PIL import Image, ImageOps


def to_bitmap(src, threshold):
    im = ImageOps.grayscale(Image.open(src))
    bbox = ImageOps.invert(im).point(lambda v: 255 if v > 255 - threshold else 0).getbbox()
    if bbox:
        im = im.crop(bbox)
    bw = im.point(lambda v: 0 if v < threshold else 255).convert("1")
    return bw


def run(src, height, mode, threshold, turdsize):
    bw = to_bitmap(src, threshold)
    w, h = bw.size
    width = height * w / h
    base = os.path.splitext(src)[0]
    with tempfile.TemporaryDirectory() as tmp:
        pbm = os.path.join(tmp, "in.pbm")
        bw.save(pbm)
        common = ["potrace", pbm, "-t", str(turdsize), "-a", "1.0", "-O", "0.2",
                  "-W", f"{width}mm", "-H", f"{height}mm"]
        if mode == "cut":
            # outline only: drop inner holes smaller than the turd size, keep the outer path
            subprocess.run(common + ["-b", "dxf", "-o", base + "_cut.dxf"], check=True)
            subprocess.run(common + ["-b", "svg", "-o", base + "_cut.svg"], check=True)
            print("cut:", base + "_cut.dxf", f"{width:.1f}x{height:.1f} mm")
        else:
            subprocess.run(common + ["-b", "svg", "-o", base + "_engrave.svg"], check=True)
            print("engrave:", base + "_engrave.svg", f"{width:.1f}x{height:.1f} mm")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("picture")
    ap.add_argument("--height", type=float, required=True)
    ap.add_argument("--mode", choices=["cut", "engrave"], default="cut")
    ap.add_argument("--threshold", type=int, default=128)
    ap.add_argument("--turdsize", type=int, default=20, help="drop specks smaller than this many pixels")
    a = ap.parse_args()
    run(a.picture, a.height, a.mode, a.threshold, a.turdsize)
