from __future__ import annotations

import os
from collections import deque

from PIL import Image


def rgb_hex(rgb: tuple[int, int, int]) -> str:
    return "#%02x%02x%02x" % rgb


def extract_blocks(path: str, max_w: int = 220, colors: int = 10, min_area: int = 180) -> list[dict]:
    img0 = Image.open(path).convert("RGB")
    w0, h0 = img0.size

    scale = min(1.0, max_w / w0)
    w = int(w0 * scale)
    h = int(h0 * scale)
    img = img0.resize((w, h))

    pal = img.convert("P", palette=Image.Palette.ADAPTIVE, colors=colors)
    pal_rgb = pal.convert("RGB")

    px = pal_rgb.load()
    visited = [[False] * w for _ in range(h)]

    blocks: list[dict] = []

    for y in range(h):
        for x in range(w):
            if visited[y][x]:
                continue

            color = px[x, y]
            # Flood fill
            q = deque([(x, y)])
            visited[y][x] = True

            area = 0
            minx = maxx = x
            miny = maxy = y

            while q:
                cx, cy = q.popleft()
                area += 1
                if cx < minx:
                    minx = cx
                if cx > maxx:
                    maxx = cx
                if cy < miny:
                    miny = cy
                if cy > maxy:
                    maxy = cy

                for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                    if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx] and px[nx, ny] == color:
                        visited[ny][nx] = True
                        q.append((nx, ny))

            if area < min_area:
                continue

            blocks.append(
                {
                    "color": rgb_hex(color),
                    "area": area,
                    "bbox": (minx, miny, maxx + 1, maxy + 1),
                    "bbox_pct": (
                        round(minx / w, 4),
                        round(miny / h, 4),
                        round((maxx + 1) / w, 4),
                        round((maxy + 1) / h, 4),
                    ),
                }
            )

    # Sort top-to-bottom then left-to-right
    blocks.sort(key=lambda b: (b["bbox_pct"][1], b["bbox_pct"][0], -b["area"]))
    return blocks


def main() -> None:
    base = os.path.dirname(__file__)
    for name in ["A.png", "B.png", "C.png"]:
        path = os.path.join(base, name)
        img = Image.open(path)
        blocks = extract_blocks(path)
        print("\n" + "=" * 48)
        print(f"{name} size={img.size} blocks={len(blocks)}")
        for i, b in enumerate(blocks[:30], start=1):
            x0, y0, x1, y1 = b["bbox_pct"]
            print(
                f"{i:02d} {b['color']} area={b['area']:<6d} bbox%=(x:{x0}-{x1}, y:{y0}-{y1})"
            )
        if len(blocks) > 30:
            print(f"... {len(blocks) - 30} more")


if __name__ == "__main__":
    main()
