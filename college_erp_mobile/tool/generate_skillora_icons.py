from collections import deque
from pathlib import Path
import re

from PIL import Image, ImageFilter


ROOT = Path(__file__).resolve().parents[1]
SOURCE_LOGO = ROOT / "logo.png"
ICON_DIR = ROOT / "assets" / "branding"
NAVY_BG = (6, 27, 74)  # #061B4A


def load_transparent_badge() -> Image.Image:
    """Load logo.png and remove the outer black corner background via edge flood-fill."""
    src = Image.open(SOURCE_LOGO).convert("RGBA")
    w, h = src.size
    px = src.load()

    visited = bytearray(w * h)
    mask = Image.new("L", (w, h), 255)
    mpx = mask.load()

    queue: deque[tuple[int, int]] = deque()
    for sx, sy in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)):
        idx = sy * w + sx
        if not visited[idx]:
            visited[idx] = 1
            queue.append((sx, sy))

    def is_outer_black(r: int, g: int, b: int) -> bool:
        return r < 24 and g < 24 and b < 24

    while queue:
        x, y = queue.popleft()
        r, g, b, _ = px[x, y]
        if not is_outer_black(r, g, b):
            continue
        mpx[x, y] = 0
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                nidx = ny * w + nx
                if not visited[nidx]:
                    visited[nidx] = 1
                    queue.append((nx, ny))

    # Slight anti-aliased edge smoothing on the corner alpha mask.
    mask = mask.filter(ImageFilter.GaussianBlur(0.8))
    src.putalpha(mask)
    return src


def make_square_icon(badge: Image.Image, size: int = 1024, padding_ratio: float = 0.04) -> Image.Image:
    """Place the transparent-corner badge on the official Skillora navy background."""
    canvas = Image.new("RGB", (size, size), NAVY_BG)
    inner = round(size * (1.0 - 2 * padding_ratio))
    resized = badge.resize((inner, inner), Image.Resampling.LANCZOS)
    offset = (size - inner) // 2
    canvas.paste(resized, (offset, offset), resized)
    return canvas


def make_adaptive_foreground(badge: Image.Image, size: int = 432) -> Image.Image:
    """Create Android adaptive-icon foreground with safe-zone padding (~66% center)."""
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    inner = round(size * 0.68)
    resized = badge.resize((inner, inner), Image.Resampling.LANCZOS)
    offset = (size - inner) // 2
    canvas.paste(resized, (offset, offset), resized)
    return canvas


def save_all() -> None:
    if not SOURCE_LOGO.exists():
        raise FileNotFoundError(f"Missing official logo at {SOURCE_LOGO}")

    badge = load_transparent_badge()
    ICON_DIR.mkdir(parents=True, exist_ok=True)

    # In-app transparent-corner official logo & square app icon.
    badge.resize((1024, 1024), Image.Resampling.LANCZOS).save(
        ICON_DIR / "skillora_brand_logo.png", optimize=True
    )
    app_icon = make_square_icon(badge, size=1024, padding_ratio=0.04)
    app_icon.save(ICON_DIR / "skillora_app_icon.png", optimize=True)

    # Android legacy mipmap icons.
    android_sizes = {
        "mipmap-mdpi": 48,
        "mipmap-hdpi": 72,
        "mipmap-xhdpi": 96,
        "mipmap-xxhdpi": 144,
        "mipmap-xxxhdpi": 192,
    }
    for folder, pixels in android_sizes.items():
        path = ROOT / "android" / "app" / "src" / "main" / "res" / folder / "ic_launcher.png"
        app_icon.resize((pixels, pixels), Image.Resampling.LANCZOS).save(path, optimize=True)

    # Android adaptive icon foreground + splash logo.
    drawable_nodpi = ROOT / "android" / "app" / "src" / "main" / "res" / "drawable-nodpi"
    drawable_nodpi.mkdir(parents=True, exist_ok=True)
    make_adaptive_foreground(badge, size=432).save(
        drawable_nodpi / "ic_skillora_launcher_foreground.png", optimize=True
    )
    badge.resize((512, 512), Image.Resampling.LANCZOS).save(
        drawable_nodpi / "splash_logo.png", optimize=True
    )

    old_xml = ROOT / "android" / "app" / "src" / "main" / "res" / "drawable" / "ic_skillora_launcher_foreground.xml"
    if old_xml.exists():
        old_xml.unlink()

    # iOS AppIcon set (opaque RGB required by iOS).
    ios = ROOT / "ios" / "Runner" / "Assets.xcassets" / "AppIcon.appiconset"
    for path in ios.glob("Icon-App-*.png"):
        match = re.search(r"Icon-App-(\d+(?:\.\d+)?)x\d+@(\d+)x\.png$", path.name)
        if not match:
            continue
        pixels = round(float(match.group(1)) * int(match.group(2)))
        app_icon.resize((pixels, pixels), Image.Resampling.LANCZOS).save(path, optimize=True)

    # Web icons & favicon.
    web_icons = ROOT / "web" / "icons"
    web_icons.mkdir(parents=True, exist_ok=True)
    app_icon.resize((192, 192), Image.Resampling.LANCZOS).save(web_icons / "Icon-192.png", optimize=True)
    app_icon.resize((512, 512), Image.Resampling.LANCZOS).save(web_icons / "Icon-512.png", optimize=True)
    make_square_icon(badge, size=192, padding_ratio=0.10).save(
        web_icons / "Icon-maskable-192.png", optimize=True
    )
    make_square_icon(badge, size=512, padding_ratio=0.10).save(
        web_icons / "Icon-maskable-512.png", optimize=True
    )
    badge.resize((64, 64), Image.Resampling.LANCZOS).save(ROOT / "web" / "favicon.png", optimize=True)


if __name__ == "__main__":
    save_all()
    print("Generated all official Skillora logo, icon, and splash assets from logo.png")
