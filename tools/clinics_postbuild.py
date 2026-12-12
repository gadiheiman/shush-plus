"""clinics_postbuild.py – מחיל מחדש את תוספות שו״ש על דפי "ניתוח מרפאות" אחרי בנייה מחדש.

הדפים נבנים בצ'אט "סטטוס מאזן" (build_all.py / build_region.py), ובנייה מחדש מוחקת את מה שנוסף כאן.
הסקריפט מחזיר בבת אחת את כל מה שצריך, ואפשר להריץ אותו שוב ושוב בלי נזק (לא מכפיל שורות):
  1. noindex – שהדפים לא יופיעו בגוגל
  2. קישורי claude.ai → כתובות GitHub (tools/sync_links.py)
  3. הפס העליון המשותף (shushbar.js) עם שם הדף
  4. Heebo וצבעי לוגו שו״ש (clinics-theme.css)
  5. העתקת shushbar.js ו-clinics-theme.css מ-shared/ לתיקיית כל דף

הרצה מתיקיית המאגר:
  python3 tools/clinics_postbuild.py                  – כל 4 הדפים במאגר
  python3 tools/clinics_postbuild.py <קובץ> <אזור>    – דף שנבנה מחדש (mahoz/sharon/shomron/hefer), מועתק למקומו
אחרי הריצה: python3 tests/clinics_test.py, ואז לפרסם גם ל-GitHub וגם לארטיפקט (אותו קובץ בדיוק)."""
import re
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from sync_links import fix as fix_links  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SHARED = ROOT / 'shared'
# אזור → שם הדף בפס העליון
APPS = {
    'mahoz': 'ניתוח מרפאות – מחוז שו״ש',
    'sharon': 'ניתוח מרפאות – מנהלת שרון',
    'shomron': 'ניתוח מרפאות – מנהלת שומרון',
    'hefer': 'ניתוח מרפאות – מנהלת חפר',
}
NOINDEX = '<meta name="robots" content="noindex, nofollow">'
HEEBO = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700;800&display=swap">'
THEME = '<link rel="stylesheet" href="clinics-theme.css">'


def bar_tag(name):
    """תגית הפס העליון לדף"""
    return f'<script src="shushbar.js" data-app="{name}" data-hide="#shush-brand"></script>'


def add_noindex(t):
    """מוסיף noindex אחרי <head> הראשון, אם חסר"""
    if 'name="robots"' in t:
        return t
    return re.sub(r'<head>', '<head>' + NOINDEX, t, count=1, flags=re.I)


def add_tail(t, line):
    """מוסיף שורה בסוף הקובץ, אם היא עוד לא קיימת"""
    return t if line in t else t.rstrip('\n') + '\n' + line


def process(html, area):
    """מחיל את כל התוספות על טקסט הדף; מחזיר (טקסט חדש, קישורים לא מוכרים)"""
    t = add_noindex(html)
    t, unknown = fix_links(t)
    t = add_tail(t, bar_tag(APPS[area]))
    t = add_tail(t, HEEBO + THEME)
    return t, unknown


def copy_assets(folder):
    """מעתיק את הפס העליון ואת גשר העיצוב לתיקיית הדף"""
    shutil.copy(SHARED / 'shushbar.js', folder / 'shushbar.js')
    shutil.copy(SHARED / 'clinics-theme.css', folder / 'clinics-theme.css')


def run(area, src=None):
    """מעבד דף אחד ושומר אותו ב-apps/clinics-<אזור>/index.html"""
    folder = ROOT / 'apps' / f'clinics-{area}'
    folder.mkdir(parents=True, exist_ok=True)
    html = Path(src or folder / 'index.html').read_text(encoding='utf-8')
    out, unknown = process(html, area)
    (folder / 'index.html').write_text(out, encoding='utf-8')
    copy_assets(folder)
    print(f'{area}: {"עודכן" if out != html else "כבר תקין"}' + (f' | קישורים לא מוכרים: {sorted(unknown)}' if unknown else ''))


def main():
    if len(sys.argv) == 3:
        if sys.argv[2] not in APPS:
            sys.exit('אזור לא מוכר: ' + sys.argv[2] + ' (mahoz/sharon/shomron/hefer)')
        run(sys.argv[2], sys.argv[1])
    else:
        for area in APPS:
            run(area)


if __name__ == '__main__':
    main()
