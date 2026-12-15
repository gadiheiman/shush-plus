"""בדיקת שו״ש פלוס: כל המסכים והלשוניות, ניווט, פס עליון, בלי שגיאות ובלי גלילה הצידה.
הרצה מתיקיית המאגר (שרת על 8811): python3 tests/shushplus_test.py
יוצא עם קוד 1 אם נמצאה בעיה."""
import sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8811/'
# 8 המסכים הראשיים, ולכל מסך מאוחד – הלשוניות שלו
SCREENS = {
    'clinic': [], 'town': [], 'calc': [], 'train': [],
    'talk': ['call', 'home'],
    'handle': ['objections', 'retain'],
    'whyswitch': ['why', 'switch'],
    'funds': ['compare', 'buzz', 'news'],
}
NAV = ['clinic', 'retain', 'calc', 'talk', 'town', 'objections', 'whyswitch', 'calc', 'train', 'funds']   # המחשבון מופיע בשני פרקים
TABBAR = ['clinic', 'retain', 'talk', 'objections']
bad = []


def check_view(pg, w, hash_, want_tabs, active):
    """בודק מסך אחד: יש תוכן, אין גלילה הצידה, והלשונית הנכונה מסומנת"""
    pg.evaluate(f"location.hash='#{hash_}'")
    pg.wait_for_timeout(250)
    txt = pg.evaluate("document.getElementById('view').innerText.trim().length")
    over = pg.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
    tabs = pg.eval_on_selector_all('.vg-tab', "els=>els.map(a=>a.getAttribute('href').slice(1))")
    sel = pg.eval_on_selector_all('.vg-tab[aria-selected=\"true\"]', "els=>els.map(a=>a.getAttribute('href').slice(1))")
    if txt < 80: bad.append(f'{w} #{hash_}: מסך כמעט ריק ({txt})')
    if over: bad.append(f'{w} #{hash_}: גלילה הצידה')
    if tabs != want_tabs: bad.append(f'{w} #{hash_}: לשוניות {tabs} במקום {want_tabs}')
    if want_tabs and sel != [active]: bad.append(f'{w} #{hash_}: מסומנת {sel} במקום {active}')


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']) if __import__('os').path.exists('/usr/bin/google-chrome') else p.chromium.launch()
        for w, h, mobile in ((390, 844, True), (1366, 900, False)):
            pg = b.new_page(viewport={'width': w, 'height': h}, is_mobile=mobile, has_touch=mobile)
            errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)[:120]))
            pg.on('console', lambda m: errs.append(m.text[:120]) if m.type == 'error' else None)
            pg.goto(URL); pg.wait_for_timeout(1200)
            # פס עליון משותף
            if not pg.locator('.shushbar a.sb-all').count(): bad.append(f'{w}: אין פס עליון')
            # כל המסכים והלשוניות, כולל כתובות ישנות שנפתחות בלשונית הנכונה
            for screen, tabs in SCREENS.items():
                check_view(pg, w, screen, tabs, tabs[0] if tabs else None)
                for t in tabs:
                    check_view(pg, w, t, tabs, t)
            # התפריט והסרגל התחתון מצביעים רק על מסכים קיימים
            nav = pg.eval_on_selector_all('#side-nav a.nav-link', "els=>els.map(a=>a.dataset.nav)")
            if nav != NAV: bad.append(f'{w}: תפריט {nav}')
            if mobile:
                tb = pg.eval_on_selector_all('.tabbar a.tab', "els=>els.map(a=>a.dataset.nav)")
                if tb != TABBAR: bad.append(f'{w}: סרגל תחתון {tb}')
            # סימון בתפריט: כתובת של לשונית מסמנת גם את המסך המאוחד
            pg.evaluate("location.hash='#call'"); pg.wait_for_timeout(200)
            cur = pg.eval_on_selector_all('#side-nav [aria-current=\"page\"]', "els=>els.map(a=>a.dataset.nav)")
            if 'talk' not in cur: bad.append(f'{w}: #call לא מסמן את "שיחה" בתפריט ({cur})')
            if errs: bad.append(f'{w}: שגיאות {errs[:3]}')
            pg.close()
        b.close()
    print('\n'.join(bad) if bad else 'OK')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
