#!/usr/bin/env python3
"""
sync_joiners_github.py – מעתיק את נתוני המצטרפים (השורה const JOINERS) מדפי הארטיפקט
אל העותקים בגיטהאב: apps/clinics-<אזור>/index.html.

למה: המשימה היומית "רענון נתוני מצטרפים בדשבורדים" מעדכנת את ארבעת הארטיפקטים.
גדי קבע שכל עדכון עולה גם לגיטהאב וגם לארטיפקט, והדפים חייבים להיות זהים.

מה משתנה: רק שורת JOINERS. כל השאר בעותק של גיטהאב (noindex, פס שו״ש, ערכת צבעים) נשאר.
בדיקות בטיחות (כישלון = לא נכתב כלום, יציאה 1):
  * שורת JOINERS קיימת פעם אחת בדיוק בכל קובץ;
  * רשימת המרפאות (CLINICS) זהה בין הארטיפקט לגיטהאב;
  * התאריך בארטיפקט לא ישן יותר מזה שבגיטהאב;
  * בקובץ החדש השתנתה שורה אחת בלבד.

שימוש (מתוך שורש המאגר):
  python3 tools/sync_joiners_github.py mahoz=<קובץ ארטיפקט> sharon=<...> shomron=<...> hefer=<...>
יציאה: 0 = עודכן לפחות קובץ אחד (שורת SYNCED מפרטת) | 3 = הכול כבר מעודכן | 1 = שגיאה.
"""
import datetime, re, sys

AREAS = ('mahoz', 'sharon', 'shomron', 'hefer', 'arab')   # arab = ניתוח מרפאות – החברה הערבית (20.12.2026)
LINE = re.compile(r'^const JOINERS = [^\n]*;$', re.M)
CLINICS = re.compile(r'const CLINICS = (\[.*?\]);\n', re.S)
ASOF = re.compile(r'"asof": "(\d{2})\.(\d{2})\.(\d{2})"')


def die(msg):
    """עצירה עם הודעת שגיאה, בלי לכתוב כלום"""
    print('sync_joiners_github: ' + msg, file=sys.stderr)
    sys.exit(1)


def one_line(html, label):
    """מחזיר את שורת JOINERS היחידה בקובץ"""
    found = LINE.findall(html)
    if len(found) != 1:
        die(f'{label}: שורת JOINERS חסרה או כפולה ({len(found)})')
    return found[0]


def asof(line, label):
    """תאריך הנתונים מתוך שורת JOINERS"""
    m = ASOF.search(line)
    if not m:
        die(f'{label}: אין תאריך asof בשורת JOINERS')
    d, mo, y = (int(x) for x in m.groups())
    return datetime.date(2000 + y, mo, d)


def clinics(html, label):
    """רשימת המרפאות כטקסט, להשוואה"""
    m = CLINICS.search(html)
    if not m:
        die(f'{label}: CLINICS לא נמצא')
    return m.group(1)


def plan(area, art_path):
    """בודק אזור אחד ומחזיר (נתיב, תוכן חדש) או None אם כבר מעודכן"""
    repo_path = f'apps/clinics-{area}/index.html'
    art = open(art_path, encoding='utf-8').read()
    rep = open(repo_path, encoding='utf-8').read()
    la, lr = one_line(art, f'{area} (ארטיפקט)'), one_line(rep, f'{area} (גיטהאב)')
    if clinics(art, area) != clinics(rep, area):
        die(f'{area}: רשימת המרפאות שונה בין הארטיפקט לגיטהאב – צריך בנייה מחדש, לא סנכרון')
    da, dr = asof(la, area), asof(lr, area)
    if da < dr:
        die(f'{area}: בארטיפקט ({da}) נתונים ישנים מאלה שבגיטהאב ({dr})')
    if la == lr:
        return None
    new = rep.replace(lr, la, 1)
    a, b = rep.split('\n'), new.split('\n')
    if len(a) != len(b) or sum(x != y for x, y in zip(a, b)) != 1:
        die(f'{area}: השתנה יותר משורה אחת')
    return repo_path, new, da


def main():
    pairs = dict(arg.split('=', 1) for arg in sys.argv[1:])
    if not pairs or set(pairs) - set(AREAS):
        die('שימוש: mahoz=<קובץ> sharon=<קובץ> shomron=<קובץ> hefer=<קובץ> arab=<קובץ>')
    todo = [p for p in (plan(a, pairs[a]) for a in AREAS if a in pairs) if p]
    if not todo:
        print('אין חדש: גיטהאב כבר זהה לארטיפקטים')
        sys.exit(3)
    for path, content, _ in todo:  # כותבים רק אחרי שכל הבדיקות עברו
        open(path, 'w', encoding='utf-8').write(content)
    print('SYNCED: ' + ', '.join(f'{p} ({d:%d.%m.%y})' for p, _, d in todo))


main()
