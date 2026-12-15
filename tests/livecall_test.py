"""בדיקת "תסריט שיחה" זורם: פתיחה עם נתון מהיישוב, קישורים קבועים (מחשבון שב״ן, יתרונות היישוב),
ענפים שנפתחים במקום, גילוי עם כמה כאבים, התאמה עם נתונים, "מה עוצר" עם שאלה בחזרה,
התנגדות שנפתחת במסך ההתנגדויות, סיכום למבוטח, החלפת קופה ושיחה חדשה.
הרצה מתיקיית המאגר (שרת על 8811): python3 tests/livecall_test.py
יוצא עם קוד 1 אם נמצאה בעיה. צילומי מסך נשמרים ב-/tmp/livecall-*.png"""
import os, sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8811/#call'
bad = []


def ok(cond, msg):
    if not cond: bad.append(msg)


def opt(pg, sec, name):
    pg.locator(f'#fs-s{sec} .fs-opts button', has_text=name).first.click(); pg.wait_for_timeout(150)


def run(pg, w):
    pg.goto(URL); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(600)
    pg.fill('#fs-town', 'חריש'); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
    head = pg.inner_text('.fs-head')
    ok('כללית בחריש מול מכבי' in head, f'{w}: אין יתרונות כללית בחריש בראש')
    tools = pg.eval_on_selector_all('.fs-tool', "els=>els.map(a=>[a.getAttribute('href'),a.target,a.innerText])")
    ok(any(t[0] == '#calc' for t in tools) and any(t[0] == '#town' and 'חריש' in t[2] for t in tools), f'{w}: חסרים קישורי מחשבון/יתרונות יישוב {tools}')
    ok(all(t[1] == '_blank' for t in tools), f'{w}: כלי שלא נפתח בלשונית חדשה')
    s0 = pg.inner_text('#fs-s0 .fs-say')
    ok('חריש' in s0 and pg.locator('#fs-s0 .fs-d').count() >= 1 and len(s0) < 170, f'{w}: משפט הפתיחה לא פשוט/לא מבוסס יישוב: {s0}')
    pg.screenshot(path=f'/tmp/livecall-{w}-0.png')
    # ענף "לא עכשיו" נפתח במקום, ואז "כן"
    opt(pg, 0, 'לא עכשיו'); ok(pg.locator('#fs-s0 .fs-branch').count() == 1, f'{w}: ענף "לא עכשיו" לא נפתח')
    opt(pg, 0, 'כן, דבר'); ok(pg.locator('#fs-s0 .fs-branch').count() == 0 and 'dim' not in pg.get_attribute('#fs-s1', 'class'), f'{w}: "כן" לא פתח את הגילוי')
    # גילוי: שני כאבים -> שני משפטי התאמה עם נתונים וקישורים
    opt(pg, 1, 'ערב ושבת'); opt(pg, 1, 'מחיר הביטוח')
    fits = pg.locator('#fs-s2 .fs-fit')
    ok(fits.count() == 2, f'{w}: מספר משפטי התאמה {fits.count()}')
    ok('הדס' in pg.inner_text('#fs-s2'), f'{w}: ערב ושבת בלי המוקד בחריש')
    ok(pg.locator('#fs-s2 .fs-link[href="#calc"]').count() == 1, f'{w}: אין קישור למחשבון בכאב מחיר')
    pg.screenshot(path=f'/tmp/livecall-{w}-1.png')
    # מה עוצר: הרופא שלי -> שאלה בחזרה + תשובה + קישור שפותח את ההתנגדות
    opt(pg, 3, 'הרופא שלי')
    ok('שאלה בחזרה' in pg.inner_text('#fs-s3 .fs-branch'), f'{w}: אין שאלה בחזרה בהתנגדות')
    with pg.context.expect_page() as newp:
        pg.click('#fs-s3 .fs-branch .fs-link[href="#objections"]')
    np = newp.value; np.wait_for_timeout(700)
    ok(np.locator('details.obj[open]').count() >= 1, f'{w}: הלשונית החדשה לא פתחה את ההתנגדות')
    np.close()
    opt(pg, 3, 'כלום, בוא נעשה')
    ok('dim' not in pg.get_attribute('#fs-s4', 'class'), f'{w}: הסגירה לא נפתחה')
    pg.click('#fs-s4 button:has-text("סיכום למבוטח")'); pg.wait_for_timeout(150)
    msg = pg.inner_text('.fs-msg pre')
    ok('מוקד רפואה דחופה' in msg and 'btl.gov.il' in msg and '{{' not in msg, f'{w}: הסיכום חסר: {msg[:80]}')
    # קופה אחרת משנה את הפתיחה והיתרונות
    pg.click('.fs-seg button:has-text("מאוחדת")'); pg.wait_for_timeout(250)
    ok('מול מאוחדת' in pg.inner_text('.fs-head'), f'{w}: החלפת קופה לא עדכנה')
    pg.click('.fs-new'); pg.wait_for_timeout(200)
    ok(pg.locator('.fs-opts button.on').count() == 0, f'{w}: שיחה חדשה לא איפסה')
    ok(not pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1"), f'{w}: גלילה הצידה')
    ok('{{' not in pg.inner_text('#view'), f'{w}: סימוני הבלטה גלויים')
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
