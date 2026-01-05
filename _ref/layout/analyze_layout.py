from __future__ import annotations

import os
from dataclasses import dataclass

from PIL import Image


@dataclass
class Boundaries:
    xs: list[int]
    ys: list[int]


def row_means(img_l: Image.Image) -> list[float]:
    w, h = img_l.size
    px = list(img_l.getdata())
    means: list[float] = []
    for y in range(h):
        start = y * w
        row = px[start : start + w]
        means.append(sum(row) / w)
    return means


def col_means(img_l: Image.Image) -> list[float]:
    w, h = img_l.size
    px = list(img_l.getdata())
    means: list[float] = []
    for x in range(w):
        s = 0
        for y in range(h):
            s += px[y * w + x]
        means.append(s / h)
    return means


def top_edges(means: list[float], count: int = 12, min_gap: int = 12) -> list[int]:
    # Find indices with biggest adjacent mean change.
    diffs = [(i, abs(means[i] - means[i - 1])) for i in range(1, len(means))]
    diffs.sort(key=lambda t: t[1], reverse=True)

    picks: list[int] = []
    for i, d in diffs:
        if d < 2:  # ignore tiny changes
            break
        if all(abs(i - p) >= min_gap for p in picks):
            picks.append(i)
        if len(picks) >= count:
            break

    return sorted(picks)


def analyze(path: str) -> Boundaries:
    img = Image.open(path).convert("L")
    rm = row_means(img)
    cm = col_means(img)

    ys = top_edges(rm, count=14, min_gap=max(10, img.size[1] // 80))
    xs = top_edges(cm, count=14, min_gap=max(10, img.size[0] // 80))

    return Boundaries(xs=xs, ys=ys)


def main() -> None:
    base = os.path.dirname(__file__)
    for name in ["A.png", "B.png", "C.png"]:
        path = os.path.join(base, name)
        img = Image.open(path)
        b = analyze(path)
        print("\n" + "=" * 48)
        print(f"{name} size={img.size}")
        print("y boundaries:", b.ys)
        print("x boundaries:", b.xs)


if __name__ == "__main__":
    main()
