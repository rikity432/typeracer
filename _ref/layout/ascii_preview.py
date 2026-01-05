from __future__ import annotations

import os

try:
    from PIL import Image  # type: ignore
except Exception as exc:  # pragma: no cover
    raise SystemExit(
        "This script needs Pillow. Install with: pip install pillow"
    ) from exc


def to_ascii(path: str, out_w: int = 100) -> tuple[tuple[int, int], str]:
    img = Image.open(path).convert("L")
    w, h = img.size

    # Character cells are taller than wide; adjust.
    aspect = h / w
    out_h = int(out_w * aspect * 0.45)

    img2 = img.resize((out_w, max(1, out_h)))
    px = img2.getdata()

    chars = " .:-=+*#%@"

    lines: list[str] = []
    row: list[str] = []
    for i, v in enumerate(px):
        row.append(chars[int(v / 255 * (len(chars) - 1))])
        if (i + 1) % out_w == 0:
            lines.append("".join(row))
            row = []

    return (w, h), "\n".join(lines)


def main() -> None:
    base = os.path.dirname(__file__)
    for name in ["A.png", "B.png", "C.png"]:
        path = os.path.join(base, name)
        size, art = to_ascii(path, out_w=100)
        print("\n" + "=" * 40)
        print(f"{name} size={size}")
        print("=" * 40)
        print(art)


if __name__ == "__main__":
    main()
