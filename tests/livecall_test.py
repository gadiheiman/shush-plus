"""בדיקת "קוקפיט שיחה": יישוב וקופה, טיעונים מנצחים, לוח התשובות (לחיצה ומקשים), כרטיס נתונים,
קישורים בלשונית חדשה, התנגדות שנפתחת במסך ההתנגדויות, סיכום למבוטח ושיחה חדשה.
הרצה מתיקיית המאגר (שרת על 8811): python3 tests/livecall_test.py
יוצא עם קוד 1 אם נמצאה בעיה. צילומי מסך נשמרים ב-/tmp/livecall-*.png"""
import os, sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8811/#call'
bad = []


def ok(cond, msg):
    if not cond: bad.append(msg)


def tile(pg, name):
    pg.click(f'.ck-tile:has-text("{name}")'); pg.wait_for_timeout(120)


def run(pg, w, mobile):
    pg.goto(URL); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(600)
    # יישוב: הקלדה + בחירה מההשלמה
    pg.fill('#ck-town', 'חריש'); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
    ok('בחריש' in pg.inner_text('.ck-wins-t'), f'{w}: כותרת הטיעונים לא עברה לחריש')
    ok(pg.locator('.ck-win').count() == 3, f'{w}: אין שלושה טיעונים')
    ok('שלום' in pg.inner_text('.ck-say'), f'{w}: הטלפרומפטר לא מתחיל בפתיחה')
    pg.screenshot(path=f'/tmp/livecall-{w}-0.png')
    # טיעון מנצח -> טלפרומפטר + "נאמר"
    pg.click('.ck-win >> nth=0'); pg.wait_for_timeout(120)
    ok(pg.locator('.ck-win.said').count() == 1, f'{w}: הטיעון לא סומן "נאמר"')
    # כאב: ערב ושבת -> מוקד הדס
    tile(pg, 'ערב ושבת')
    ok('הדס' in pg.inner_text('.ck-say') and 'הדס' in pg.inner_text('.ck-fact'), f'{w}: ערב ושבת לא מציג את המוקד בחריש')
    links = pg.eval_on_selector_all('.ck-link', "els=>els.map(a=>a.target)")
    ok(links and all(t == '_blank' for t in links), f'{w}: קישור שלא נפתח בלשונית חדשה')
    # מקשים במחשב: 2 = תורים
    if not mobile:
        pg.locator('.ck-say').click(); pg.keyboard.press('2'); pg.wait_for_timeout(120)
        ok('ימים' in pg.inner_text('.ck-say'), f'{w}: מקש 2 לא הציג תורים')
    else:
        tile(pg, 'תורים ארוכים')
    pg.screenshot(path=f'/tmp/livecall-{w}-1.png')
    # התנגדות -> קישור שפותח אותה בלשונית חדשה
    tile(pg, 'אני מרוצה')
    ok(len(pg.inner_text('.ck-say')) > 40, f'{w}: אין תשובה להתנגדות')
    with pg.context.expect_page() as newp:
        pg.click('.ck-fact .ck-link')
    np = newp.value; np.wait_for_timeout(700)
    ok(np.locator('details.obj[open]').count() >= 1, f'{w}: הלשונית החדשה לא פתחה את ההתנגדות')
    np.close()
    # שביל: חזרה לנקודה קודמת
    pg.click('.ck-crumb button:has-text("ערב ושבת")'); pg.wait_for_timeout(120)
    ok('הדס' in pg.inner_text('.ck-say'), f'{w}: לחיצה על השביל לא החזירה')
    # סיכום
    tile(pg, 'סגירה')
    pg.click('.ck-sum-btn'); pg.wait_for_timeout(120)
    msg = pg.inner_text('.ck-msg pre')
    ok('מוקד רפואה דחופה' in msg and 'btl.gov.il' in msg, f'{w}: הסיכום חסר: {msg[:80]}')
    # קופה אחרת משנה טיעונים
    pg.click('.ck-seg button:has-text("מאוחדת")'); pg.wait_for_timeout(250)
    ok('מול מאוחדת' in pg.inner_text('.ck-wins-t'), f'{w}: החלפת קופה לא עדכנה')
    # שיחה חדשה
    pg.click('.ck-new'); pg.wait_for_timeout(200)
    ok(pg.locator('.ck-crumb button').count() == 0 and pg.locator('.ck-win.said').count() == 0, f'{w}: שיחה חדשה לא איפסה')
    ok(not pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1"), f'{w}: גלילה הצידה')
    pg.screenshot(path=f'/tmp/livecall-{w}-2.png', full_page=True)


def main():
    with sync_playwright() as p:
        chrome = '/usr/bin/google-chrome'
        b = p.chromium.launch(executable_path=chrome, args=['--no-sandbox']) if os.path.exists(chrome) else p.chromium.launch()
        for w, hgt, mobile in ((390, 844, True), (1366, 900, False)):
            ctx = b.new_context(viewport={'width': w, 'height': hgt}, is_mobile=mobile, has_touch=mobile)
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
            run(pg, w, mobile)
            if errs: bad.append(f'{w}: שגיאות {errs[:3]}')
            ctx.close()
        b.close()
    print('\n'.join(bad) if bad else 'OK')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
