"""בדיקת שלושת דפי הקופות: כל הלשוניות, שגיאות, טקסט חופף וחיפושים. הרצה: python3 tests/funds_test.py (שרת על 8811)"""
import sys
from playwright.sync_api import sync_playwright

FUNDS = ['maccabi', 'meuhedet', 'leumit']
MAP = ['towns', 'insights', 'centers', 'urgent', 'services', 'waits', 'sources']
SALE = ['why', 'town', 'targets', 'msgs', 'elig', 'calc', 'talk', 'objections', 'howto', 'fair']
bad = 0
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h in ((390, 844), (1280, 900)):
        tabsets = {}
        for f in FUNDS:
            pg = b.new_page(viewport={'width': w, 'height': h})
            errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            pg.goto(f'http://localhost:8811/apps/{f}/index.html'); pg.wait_for_timeout(500)
            tabsets[f] = pg.evaluate("[...document.querySelectorAll('nav a')].map(a=>a.textContent.replace(/מכבי|מאוחדת|לאומית/,'X'))")
            for sec, tabs in (('map', MAP), ('sale', SALE)):
                for t in tabs:
                    pg.evaluate(f"location.hash='#{sec}-{t}'"); pg.wait_for_timeout(120)
                    empty = pg.evaluate("document.getElementById('view').innerText.trim().length")
                    over = pg.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
                    if empty < 40 or over:
                        print('בעיה', w, f, sec, t, 'len', empty, 'overflow', over); bad += 1
                    if w == 390: pg.screenshot(path=f'/tmp/fk_{f}_{sec}_{t}.png', full_page=True)
            # חיפושים
            pg.evaluate("location.hash='#map-towns'"); pg.wait_for_timeout(100)
            pg.click('#t-q'); pg.keyboard.type('הרצ'); pg.wait_for_timeout(150); n = pg.locator('.combo-list li[data-i]').count()
            pg.locator('.combo-list li[data-i]').first.click(); pg.wait_for_timeout(150); det = pg.locator('#t-detail .town').count()
            pg.evaluate("location.hash='#sale-town'"); pg.wait_for_timeout(100)
            pg.click('#tw'); pg.keyboard.type('טייב'); pg.wait_for_timeout(150); pg.keyboard.press('Enter'); pg.wait_for_timeout(150)
            det = det and pg.locator('#tw-out .saybox li').count()
            pg.evaluate("location.hash='#map-services'"); pg.wait_for_timeout(100)
            pg.fill('#s-q', 'נתניה'); pg.wait_for_timeout(150); s = pg.locator('#s-body tr').count()
            pg.goto(f'http://localhost:8811/apps/{f}/index.html#mechira'); pg.wait_for_timeout(300)
            mech = pg.evaluate("document.querySelector('.subtabs a[aria-current]')?.textContent")
            print(w, f, 'towns(הרצ)', n, 'detail', det, 'services(נתניה)', s, '#mechira→', mech, 'errors', errs[:3])
            if errs or not n or not det or not s or mech != 'למה לעבור': bad += 1
            pg.close()
        same = len({tuple(v) for v in tabsets.values()}) == 1
        print(w, 'אותן לשוניות בשלוש הקופות:', same)
        if not same: bad += 1; print(tabsets)
    b.close()
print('OK' if not bad else f'{bad} בעיות'); sys.exit(1 if bad else 0)
