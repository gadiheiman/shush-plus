"""בדיקת "ארבע הקופות" ומחשבון שב"ן: מספרים מ-fundsMap, חלון מיקומים בלחיצה, שורות נכונות, מקורות במחשבון.
הרצה מתיקיית המאגר (שרת על 8811): python3 tests/compare_test.py"""
import os, sys
from playwright.sync_api import sync_playwright
bad = []
def ok(c, m):
    if not c: bad.append(m)
with sync_playwright() as p:
    chrome = '/usr/bin/google-chrome'
    b = p.chromium.launch(executable_path=chrome, args=['--no-sandbox']) if os.path.exists(chrome) else p.chromium.launch()
    for w, mob in ((390, True), (1366, False)):
        pg = b.new_context(viewport={'width': w, 'height': 900}, is_mobile=mob, has_touch=mob).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:150]))
        pg.goto('http://localhost:8811/#compare'); pg.evaluate("localStorage.setItem('clalit-kit-v1', JSON.stringify({town:'חדרה'}))"); pg.reload(); pg.wait_for_timeout(700)
        rows = pg.eval_on_selector_all('.fx-table tbody th', "els=>els.map(e=>e.innerText)")
        ok(not any('רופאים' in r or 'ערב' in r or 'שבת' in r for r in rows), f'{w}: נשארו שורות רופאים/ערב/שבת {rows}')
        ok(any('בריאות הילד' in r for r in rows) and any('בריאות האישה' in r for r in rows), f'{w}: חסרות שורות בריאות הילד/האישה')
        ph = pg.locator('.fx-table tbody tr', has_text='בתי מרקחת').locator('td').first.inner_text()
        ok(ph.startswith('8'), f'{w}: בתי מרקחת של כללית בחדרה צריכים להיות 8 (בלי סופר-פארם): {ph}')
        pg.locator('.fx-table tbody tr', has_text='בתי מרקחת').locator('td .fx-num').first.click(); pg.wait_for_timeout(200)
        m = pg.inner_text('.modal')
        ok('גבעת אולגה' in m and 'סופר פארם' in m and 'בהסדר' in m, f'{w}: חלון בתי המרקחת לא מפרט: {m[:120]}')
        pg.keyboard.press('Escape')
        ok(not pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1"), f'{w}: גלילה הצידה במסך ארבע הקופות')
        pg.screenshot(path=f'/tmp/compare-{w}.png', full_page=False)
        pg.goto('http://localhost:8811/#calc'); pg.wait_for_timeout(500)
        t = pg.inner_text('#view')
        ok('דצמבר 2026' in t and pg.locator('.calc-src a.src').count() == 4, f'{w}: במחשבון אין עדכניות/4 קישורי מקור')
        if errs: bad.append(f'{w}: שגיאות {errs[:3]}')
    b.close()
print('\n'.join(bad) if bad else 'OK'); sys.exit(1 if bad else 0)
