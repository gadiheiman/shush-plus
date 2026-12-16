"""נושאי ההשוואה של גדי (14.12.2026) כחוזקות וחולשות ב-SWOT:
בתי מרקחת, בדיקות דם, חנייה מסודרת, מכונים מיוחדים, בריאות הנפש, שירותי דימות ובחירת ספקים חיצוניים.

כלל ההשוואה (לבקשת גדי): מול כל קופה בנפרד.
  לכללית יש ביישוב ולקופה אין            → חוזקה ("למכבי אין")
  לקופה יש ביישוב ולכללית אין            → חולשה
  לשתיהן יש, ולאחת פי 2 ויותר מהשנייה  → חוזקה או חולשה בהתאם
חנייה: חניון ציבורי מסומן ב-OpenStreetMap עד 150 מ' מהמרפאה, מול המרכזים של הקופות האחרות ביישוב.
הספירות מגיעות מ-factors.py.
"""
import json
import factors

FUNDS = factors.FUNDS
RIVALS = FUNDS[1:]
COUNT_TOPICS = ('pharm', 'lab', 'inst', 'mental', 'img')
NEAR_M, FAR_M = 150, 300
SRC_FUNDS = 'אתרי הקופות (מיפוי 10-13.12.2026)'
SRC_OSM = 'OpenStreetMap: חניונים מסומנים (14.12.2026)'
SRC_ACC = 'כללית קרובה אליי: נגישות'


def item(text, src, weight=1):
    """נקודה אחת ב-SWOT, עם תגית 'topics'."""
    return {'t': text, 's': src, 'w': weight, 'tag': 'topics'}


def join_funds(fs):
    """"למכבי", "למכבי ולאומית", "למכבי, מאוחדת ולאומית" """
    fs = list(fs)
    return 'ל' + fs[0] if len(fs) == 1 else 'ל' + ', '.join(fs[:-1]) + ' ול' + fs[-1]


# ---------- ספירות: מול כל קופה ----------

def count_items(counts):
    """counts = {נושא: [כללית, מכבי, מאוחדת, לאומית]} ביישוב → (חוזקות, חולשות). שורה אחת לכל נושא."""
    S, W = [], []
    for k in COUNT_TOPICS:
        cl, rv = counts[k][0], dict(zip(RIVALS, counts[k][1:]))
        lbl = factors.LABEL[k]
        if cl > 0:
            none = [f for f, n in rv.items() if n == 0]
            few = [f for f, n in rv.items() if 0 < n and cl >= 2 * n]
            more = [f for f, n in rv.items() if n >= 2 * cl]
            parts = []
            if few: parts.append(join_list([f'ל{f} {rv[f]}' for f in few]))
            if none: parts.append(f'{join_funds(none)} אין')
            if parts: S.append(item(f'{lbl}: לכללית {cl} ביישוב; ' + '; '.join(parts), SRC_FUNDS, 2 if len(none) == 3 else 1))
            if more: W.append(item(f'{lbl}: לכללית רק {cl} ביישוב; ' + join_list([f'ל{f} {rv[f]}' for f in sorted(more, key=lambda f: -rv[f])]), SRC_FUNDS, 1))
        else:
            have = sorted(((f, n) for f, n in rv.items() if n > 0), key=lambda x: -x[1])
            if have: W.append(item(f'{lbl}: לכללית אין ביישוב; ' + join_list([f'ל{f} {n}' for f, n in have]), SRC_FUNDS, 2))
    return S, W


def join_list(xs):
    """"א", "א וב", "א, ב וג" """
    return xs[0] if len(xs) == 1 else ', '.join(xs[:-1]) + ' ו' + xs[-1]


# ---------- חנייה ----------

def parking_status(row):
    """'yes' = חניון עד 150 מ', 'no' = אין עד 300 מ', 'mid' = ביניים, None = אין מיקום מדויק."""
    if not row: return None
    if row[1] > 0: return 'yes'
    return 'no' if row[0] > FAR_M else 'mid'


def parking_by_place(places, osm):
    """{מזהה: {'f','town','name','st','m','acc'}} לכל מרפאה של כללית ומרכז של מתחרה."""
    out = {}
    for pid, f, name, town, p, prec, acc in places:
        row = osm.get(pid)
        out[pid] = {'f': f, 'town': town, 'name': name, 'st': parking_status(row), 'm': row[0] if row else None, 'acc': bool(acc)}
    return out


def town_has_map_coverage(town, park):
    """במפה יש חניונים ליד לפחות מקום אחד ביישוב (אחרת זה חוסר נתונים, לא חולשה)."""
    return any(v['town'] == town and v['st'] in ('yes', 'mid') for v in park.values())


def rivals_in_town(town, park, st):
    """מרכזי המתחרות ביישוב במצב חנייה מסוים, מהקרוב לחניון."""
    rows = [v for v in park.values() if v['town'] == town and v['f'] != 'כללית' and v['st'] == st]
    return sorted(rows, key=lambda v: v['m'])


def clinic_parking_items(code, town, park):
    """חנייה ליד מרפאת כללית, מול מרכזי הקופות האחרות ביישוב."""
    me = park.get(f'c{code}')
    if not me: return [], []
    S, W = [], []
    if me['st'] == 'yes':
        # קופה נחשבת "בלי חניון" רק אם לאף אחד מהמרכזים שלה ביישוב אין חניון קרוב (yes/mid)
        has = {v['f'] for v in park.values() if v['town'] == town and v['st'] in ('yes', 'mid')}
        bad = sorted({v['f'] for v in rivals_in_town(town, park, 'no')} - has)
        txt = f'חניון ציבורי {me["m"]} מ\' מהמרפאה'
        if bad: txt += f'; ליד המרכז של {"ו".join(bad) if len(bad) < 3 else ", ".join(bad)} ביישוב אין חניון עד {FAR_M} מ\''
        S.append(item(txt, SRC_OSM, 2 if bad else 1))
    if me['acc']:
        S.append(item('חניה נגישה במרפאה', SRC_ACC, 1))
    if me['st'] == 'no' and town_has_map_coverage(town, park):
        good = rivals_in_town(town, park, 'yes')
        txt = f'אין חניון ציבורי מסומן עד {FAR_M} מ\' מהמרפאה'
        if good: txt += f'; ליד {good[0]["name"]} ({good[0]["f"]}) יש חניון {good[0]["m"]} מ\''
        W.append(item(txt, SRC_OSM, 2 if good else 1))
    return S, W


# ---------- בחירת ספקים חיצוניים (נתון ברמת הקופה) ----------

def choice_items(counts, share=None):
    """חוזקה: הרשת של כללית. חולשה: מגבלות הבחירה בכללית, מול היתרון של הקופה המתחרה הגדולה ביישוב
    (לפי נתח השוק של ביטוח לאומי; אם אין – לפי סך נקודות השירות)."""
    if share and any(share):
        main = RIVALS[max(range(3), key=lambda i: share[i] or 0)]
    else:
        pres = {f: sum(counts[k][1 + i] for k in COUNT_TOPICS) for i, f in enumerate(RIVALS)}
        main = max(pres, key=pres.get) if any(pres.values()) else None
    S = [item(factors.CHOICE_SW['S'], factors.SRC_CHOICE['bizH'][0], 1)]
    W = [item(factors.CHOICE_SW['W'][main], factors.SRC_CHOICE[factors.CHOICE_SW['src'][main]][0], 1)] if main else []
    return S, W


def add_items(target, S, W, cap):
    """מוסיף עד cap נקודות מכל סוג (החשובות קודם), וממיין מחדש לפי משקל."""
    S.sort(key=lambda x: -x['w']); W.sort(key=lambda x: -x['w'])
    target['S'] += S[:cap]; target['W'] += W[:cap]
    for k in ('S', 'W'): target[k].sort(key=lambda x: -x['w'])


def build(clinics, towns_out, market=None):
    """מוסיף את הנקודות לכל מרפאה ולכל יישוב. מחזיר סיכום מחוזי (לדוח ולמסמך בפרויקט)."""
    d = factors.load()
    pts, places = factors.collect(d)
    osm = json.load(open('/home/claude/swot/parking_osm.json'))
    park = parking_by_place(places, osm)
    tab = factors.town_table(pts, [t['n'] for t in d['TOWNS']])
    for c in clinics:
        counts = tab.get(c['town'])
        if not counts: continue
        S, W = count_items(counts)
        pS, pW = clinic_parking_items(c['code'], c['town'], park)
        add_items(c, pS + S, pW + W, cap=3)
        m = (market or {}).get(c['town'])
        cS, cW = choice_items(counts, m[2:5] if m else None)
        add_items(c, cS, cW, cap=1)
    for t in towns_out:
        counts = tab.get(t['town'])
        if not counts: continue
        S, W = count_items(counts)
        add_items(t, S, W, cap=5)
        m = t.get('market')
        cS, cW = choice_items(counts, m[2:5] if m else None)
        add_items(t, cS, cW, cap=1)
    tot = {k: [sum(tab[x][k][i] for x in tab) for i in range(4)] for k in COUNT_TOPICS}
    pk = {f: [sum(v['st'] == 'yes' for v in park.values() if v['f'] == f and v['st']),
              sum(1 for v in park.values() if v['f'] == f and v['st'])] for f in FUNDS}
    return {'tot': tot, 'parking': pk, 'tab': tab}
