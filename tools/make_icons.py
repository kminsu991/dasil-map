# 앱 아이콘(icons/*.png)을 만듭니다. 쓰는 법: python3 tools/make_icons.py  (크롬과 playwright가 있어야 해요)
# 짙은 청록 바탕에 금색 찻잔과 김. 'maskable'은 안드로이드가 동그랗게 잘라도 찻잔이 남도록 여백을 더 둡니다.
import asyncio, pathlib
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
def svg(size, pad):
    s = (1 - pad * 2) / 40  # 찻잔 그림은 가로 40 단위
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 100 100">
<rect width="100" height="100" fill="#213740"/>
<g transform="translate(47 57) scale({s * 100:.4f})">
  <path d="M-8-23c-3 4 3 6 0 10M0-25c-3 4 3 6 0 11M8-23c-3 4 3 6 0 10" fill="none" stroke="#f3f4ef" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>
  <path d="M-15-7H15C15 6 9 12 0 12S-15 6-15-7Z" fill="#e0ab35"/>
  <path d="M14.5-3h3a4.5 4.5 0 0 1 0 9H12" fill="none" stroke="#e0ab35" stroke-width="2.6"/>
  <path d="M-9 15H9" stroke="#e0ab35" stroke-width="3" stroke-linecap="round"/>
</g></svg>'''
JOBS = [("icon-192.png", 192, .12), ("icon-512.png", 512, .12), ("maskable-512.png", 512, .22), ("apple-touch-icon.png", 180, .12), ("favicon-32.png", 32, .06)]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        for name, size, pad in JOBS:
            pg = await b.new_page(viewport={"width": size, "height": size})
            await pg.set_content(f'<html><body style="margin:0">{svg(size, pad)}</body></html>')
            await pg.screenshot(path=str(ROOT / "icons" / name), omit_background=False)
            await pg.close()
        await b.close()
asyncio.run(main())
print("icons", [j[0] for j in JOBS])
