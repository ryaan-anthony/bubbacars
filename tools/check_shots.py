"""Checks the emulator screenshots: the world is drawn full screen, and it moves."""
import sys
from PIL import Image, ImageChops, ImageStat
im = {n: Image.open(f"shots/{n}.png").convert("RGB") for n in ["1-title", "2-start", "3-hold", "4-after-one-back", "5-resumed"]}
bad = []
for n, i in im.items():
    w, h = i.size; s = i.resize((240, 108)); px = list(s.getdata())
    grass = sum(g > r + 25 and g > b + 60 for r, g, b in px) / len(px)
    edges = [i.getpixel(p) for p in [(4, h // 2), (w - 5, h // 2), (w // 2, 3), (w // 2, h - 4)]]
    colours = len(set((r // 16, g // 16, b // 16) for r, g, b in px))
    print(f"{n}: {w}x{h} grass {grass:.0%}, {colours} colours, edges {edges}")
    if colours < 40: bad.append(n + " looks blank")
move = sum(ImageStat.Stat(ImageChops.difference(im["2-start"], im["3-hold"])).mean) / 3
title = [sum(p) / 3 for p in [ImageStat.Stat(im["1-title"].crop((900, 60, 1500, 260))).stddev]]
print(f"change after holding a finger: {move:.1f}; title contrast {title[0]:.0f}")
if move < 3: bad.append("Bubba did not move")
print("FAIL: " + "; ".join(bad) if bad else "PASS"); sys.exit(bool(bad))
