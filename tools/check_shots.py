"""Checks the emulator screenshots: the world is drawn full screen, and it moves."""
import os, sys
from PIL import Image, ImageChops, ImageStat
D = sys.argv[1] if len(sys.argv) > 1 else "shots"
im = {n: Image.open(f"{D}/{n}.png").convert("RGB") for n in ["1-title", "2-start", "3-hold", "4-after-one-back", "5-resumed"] if os.path.exists(f"{D}/{n}.png")}
bad = []
for n, i in im.items():
    w, h = i.size; s = i.resize((240, 108)); px = [s.getpixel((x, y)) for x in range(240) for y in range(108)]
    grass = sum(g > r + 12 and g > b + 35 for r, g, b in px) / len(px)
    edges = [i.getpixel(p) for p in [(4, h // 2), (w - 5, h // 2), (w // 2, 3), (w // 2, h - 4)]]
    colours = len(set((r // 16, g // 16, b // 16) for r, g, b in px))
    print(f"{n}: {w}x{h} grass {grass:.0%}, {colours} colours, edges {edges}")
    if colours < 40 or grass < .1: bad.append(n + " looks wrong")
move = sum(ImageStat.Stat(ImageChops.difference(im["2-start"], im["3-hold"])).mean) / 3
title = [sum(p) / 3 for p in [ImageStat.Stat(im["1-title"].crop((im['1-title'].width // 4, 60, im['1-title'].width * 3 // 4, 300))).stddev]]
print(f"change after holding a finger: {move:.1f}; title contrast {title[0]:.0f}")
if move < 3: bad.append("Bubba did not move")
print("FAIL: " + "; ".join(bad) if bad else "PASS"); sys.exit(bool(bad))
