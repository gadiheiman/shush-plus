"""בדיקת דפי "ניתוח מרפאות": שכל תוספות שו״ש נמצאות (אחרי בנייה מחדש הן נמחקות בקלות),
ושהדף נטען בלי שגיאות עם הפס העליון וצבעי הלוגו.
הרצה מתיקיית המאגר (שרת על 8811): python3 tests/clinics_test.py"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
AREAS = ['mahoz', 'sharon', 'shomron', 'hefer', 'arab']
MUST = ['name="robots"', 'shushbar.js', 'clinics-theme.css', 'family=Heebo']
bad = []


def static_checks(area):
    """בדיקת הקובץ עצמו: התוספות קיימות, אין קישורי claude.ai, והקבצים הנלווים במקום"""
    folder = ROOT / 'apps' / f'clinics-{area}'
    t = (folder / 'index.html').read_text(encoding='utf-8')
    for m in MUST:
        if m not in t: bad.append(f'{area}: חסר {m} – להריץ tools/clinics_postbuild.py')
    if 'claude.ai/artifact/' in t: bad.append(f'{area}: נשארו קישורי claude.ai')
    for f in ('shushbar.js', 'clinics-theme.css'):
        if not (folder / f).exists(): bad.append(f'{area}: חסר הקובץ {f}')


def browser_checks(pg, area):
    """בדיקה בדפדפן: אין שגיאות, יש פס עליון, הצבע הראשי הוא כחול הלוגו"""
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:100]))
    pg.goto(f'http://localhost:8811/apps/clinics-{area}/'); pg.wait_for_timeout(1500)
    if not pg.locator('.shushbar a.sb-all').count(): bad.append(f'{area}: אין פס עליון')
    pri = pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--pri').trim().toUpperCase()")
    if pri not in ('#0B6FC0', '#5AA8F0'): bad.append(f'{area}: הצבע הראשי {pri} ולא כחול הלוגו')
    if errs: bad.append(f'{area}: שגיאות {errs[:2]}')


def main():
    for a in AREAS:
        static_checks(a)
    with sync_playwright() as p:
        b = p.chromium.launch()
        for a in AREAS:
            pg = b.new_page(viewport={'width': 390, 'height': 844})
            browser_checks(pg, a)
            pg.close()
        b.close()
    print('\n'.join(bad) if bad else 'OK')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
