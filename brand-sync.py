#!/usr/bin/env python3
"""ينسخ ملفات الهوية من brand/ إلى الموقع والتطبيق. شغّله بعد أي تغيير في الشعار."""
import re
import shutil
from pathlib import Path

root = Path(__file__).parent
brand, web, mobile = root / "brand", root / "web", root / "mobile"


def clean_svg(name: str) -> str:
    return re.sub(r"<metadata>.*?</metadata>", "", (brand / name).read_text(), flags=re.S).strip()


for name in ("mark.svg", "logo-horizontal.svg", "logo-horizontal-white.svg"):
    (web / "public" / name).write_text(clean_svg(name))
(web / "src/app/icon.svg").write_text(clean_svg("favicon.svg"))
shutil.copy(brand / "og.png", web / "src/app/opengraph-image.png")
shutil.copy(brand / "app-icon.png", web / "public/app-icon.png")

watermark = clean_svg("logo-horizontal-white.svg").replace("<g ", '<g opacity="0.82" ', 1)
(web / "src/server/watermark.ts").write_text(
    f"/** مولّد من brand/logo-horizontal-white.svg عبر brand-sync.py */\nexport const WATERMARK_SVG = `{watermark}`;\n"
)

images = mobile / "assets/images"
images.mkdir(parents=True, exist_ok=True)
for name in ("app-icon.png", "adaptive-foreground.png", "monochrome.png", "splash.png"):
    shutil.copy(brand / name, images / name)
for path in (brand / "app-icon").glob("*.png"):
    shutil.copy(path, images / path.name)
logos = "\n".join(
    f"export const {const} = `{clean_svg(name)}`;"
    for const, name in (("LOGO", "logo-horizontal.svg"), ("LOGO_WHITE", "logo-horizontal-white.svg"), ("MARK", "mark.svg"))
)
(mobile / "src/lib").mkdir(parents=True, exist_ok=True)
(mobile / "src/lib/logos.ts").write_text(f"/** مولّد من brand/ عبر brand-sync.py */\n{logos}\n")
print("تمت مزامنة الهوية")
