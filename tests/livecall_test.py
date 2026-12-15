"""בדיקת "שיחה חיה": מעבר בכל הצעדים, פיצול לפי תשובות, החלפת יישוב וקופה, קישורים בלשונית חדשה.
הרצה מתיקיית המאגר (שרת על 8811): python3 tests/livecall_test.py
יוצא עם קוד 1 אם נמצאה בעיה. צילומי מסך נשמרים ב-/tmp/livecall-*.png"""
import os, sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8811/#call'
bad = []


def ok(cond, msg):
    if not cond: bad.append(msg)


def run(pg, w):
    pg.goto(URL); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(600)
    # יישוב וקופה
    pg.fill('#lc-town', 'חריש'); pg.keyboard.press('Escape'); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
    ok('כללית בחריש' in pg.inner_text('.lc-town'), f'{w}: כרטיס היישוב לא התעדכן לחריש')
    pg.screenshot(path=f'/tmp/livecall-{w}-0.png', full_page=False)
    # פתיחה -> גילוי
    ok(pg.locator('.lc-step h2').first.inner_text().startswith('1'), f'{w}: לא מתחילים בפתיחה')
    pg.click('.lc-ans:has-text("יש לו שתי דקות")'); pg.wait_for_timeout(150)
    ok('גילוי' in pg.inner_text('.lc-step-t'), f'{w}: לא עברנו לגילוי')
    # כאב: ערב ושבת -> מה יש אצלנו עם מוקד בחריש
    pg.click('.lc-ans:has-text("ערב ושבת")'); pg.wait_for_timeout(150)
    say = pg.inner_text('.lc-say')
    ok('מוקד' in say and 'חריש' in say, f'{w}: משפט הערב לא מותאם לחריש: {say[:80]}')
    links = pg.eval_on_selector_all('.lc-link', "els=>els.map(a=>[a.getAttribute('href'),a.target])")
    ok(links and all(t == '_blank' for _, t in links), f'{w}: קישור שלא נפתח בלשונית חדשה {links}')
    ok('ערב ושבת' in pg.inner_text('.lc-got'), f'{w}: "מה עלה בשיחה" לא התעדכן')
    ok('מוקד רפואה דחופה' in pg.inner_text('.lc-msg pre'), f'{w}: ההודעה לא כוללת את המוקד')
    pg.screenshot(path=f'/tmp/livecall-{w}-1.png', full_page=False)
    # עוד נושא: מחיר -> קישור למחשבון
    pg.click('button:has-text("עלה עוד נושא")'); pg.click('.lc-ans:has-text("מחיר")'); pg.wait_for_timeout(150)
    ok(pg.locator('.lc-link[href="#calc"]').count() == 1, f'{w}: אין קישור למחשבון בכאב מחיר')
    # התנגדות
    pg.click('button:has-text("עלה עוד נושא")'); pg.click('.lc-ans:has-text("אני מרוצה")'); pg.wait_for_timeout(150)
    ok('התנגדות' in pg.inner_text('.lc-step-t') and len(pg.inner_text('.lc-say')) > 40, f'{w}: התנגדות בלי תשובה')
    # הקישור להתנגדות שומר את ההתנגדות למסך ההתנגדויות (בלשונית החדשה)
    with pg.context.expect_page() as newp:
        pg.click('.lc-link[href="#objections"]')
    np = newp.value; np.wait_for_timeout(700)
    ok(np.locator('details.obj[open]').count() >= 1, f'{w}: הלשונית החדשה לא פתחה את ההתנגדות')
    np.close()
    # סגירה וסיום
    pg.click('button:has-text("לסגירה")'); pg.wait_for_timeout(150)
    ok('סגירה' in pg.inner_text('.lc-step-t') and pg.locator('.lc-link[href="#switch"]').count() == 1, f'{w}: סגירה בלי קישור לאיך עוברים')
    pg.click('.lc-ans:has-text("קבענו מועד")'); pg.wait_for_timeout(150)
    ok('סיום' in pg.inner_text('.lc-step-t'), f'{w}: לא הגענו לסיום')
    # החלפת קופה משנה את ההשוואה
    pg.click('.chip:has-text("מאוחדת")'); pg.wait_for_timeout(250)
    ok('מול מאוחדת' in pg.inner_text('.lc-town'), f'{w}: החלפת קופה לא עדכנה את הכרטיס')
    # שיחה חדשה מאפסת
    pg.click('.lc-status button:has-text("שיחה חדשה")'); pg.wait_for_timeout(200)
    ok(pg.locator('.lc-got .pill').count() == 0 and pg.inner_text('.lc-step-t').startswith('1'), f'{w}: שיחה חדשה לא איפסה')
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
            run(pg, w)
            if errs: bad.append(f'{w}: שגיאות {errs[:3]}')
            ctx.close()
        b.close()
    print('\n'.join(bad) if bad else 'OK')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
