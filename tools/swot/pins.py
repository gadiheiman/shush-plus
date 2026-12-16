"""סיכות מדויקות של מרכזי המתחרים מגוגל מפות (ממשק חינמי, 16.12.2026).
משמשות לחישוב מרחקים ולבדיקת חנייה במקום מיקום ברמת רחוב או יישוב."""
import json, os, re

PTS = '/home/claude/swot/gm_points_16_12.json'      # מזהה מרכז -> [lat, lon]
PLACES = '/home/claude/swot/parking_places.json'      # מזהה מרכז -> קופה, שם, יישוב
SP = '/home/claude/shush-plus/apps'
DIRS = {'מכבי': 'maccabi', 'מאוחדת': 'meuhedet', 'לאומית': 'leumit'}


def norm(s):
    """נרמול שם או כתובת להשוואה: בלי רווחים, גרשיים ומקפים."""
    return re.sub(r'[\s"\'׳״\-–,.()]', '', s or '')


def _map_centers():
    """רשימת המרכזים של כל קופה מקובץ המיפוי (הסדר זהה למזהים mcN/meN/leN)."""
    out = {}
    for f, d in DIRS.items():
        s = open(f'{SP}/{d}/data/map.js', encoding='utf8').read()
        out[f] = json.loads(s[s.index('{'):s.rindex('}') + 1])['centers']
    return out


def _index():
    """מפתחות חיפוש: (קופה, שם) ו-(קופה, כתובת, יישוב) -> סיכה."""
    if not os.path.exists(PTS): return {}, {}
    pts = json.load(open(PTS, encoding='utf8'))
    places = {p[0]: p for p in json.load(open(PLACES, encoding='utf8'))}
    centers = _map_centers()
    by_name, by_addr = {}, {}
    for pid, ll in pts.items():
        p = places.get(pid)
        if not p: continue
        f = p[1]
        c = centers[f][int(re.sub(r'\D', '', pid))]
        by_name[(f, norm(c['n']))] = ll
        if c.get('a'): by_addr[(f, norm(c['a']), c['t'])] = ll
    return by_name, by_addr


BY_NAME, BY_ADDR = _index()


def find(f, name, addr, town):
    """הסיכה של מרכז, אם נמצאה. התאמה לפי שם, ואם אין – לפי כתובת ויישוב."""
    return BY_NAME.get((f, norm(name))) or BY_ADDR.get((f, norm(addr), town))
