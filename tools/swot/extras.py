"""extras.py – נקודות נוספות בעקבות דף ה-SWOT של תל מונד (15.12.2026):
  1. כללית סמייל מול מרפאות השיניים של המתחרות ביישוב
  2. ביטוח משלים: מחיר כללית מול המתחרות (טבלת שב"ן 12/2026, משפחה של 4)
  3. ידע מקומי שהצוות מוסיף (data/local_knowledge.json)
כל נקודה עומדת בכלל של גדי: חוזקה רק אם כללית בלעדית או זולה/עדיפה מול מתחרה בשמה.
"""
import collections, json, os
import factors, geo

HERE = os.path.dirname(os.path.abspath(__file__))
SHABAN = 'טבלת תעריפי שב"ן 12/2026'
# משפחה של 4 (זוג בני 40 ושני ילדים) – data/pricing.js, family4
FAMILY4 = {'top': {'כללית': 279.62, 'מכבי': 327.58, 'לאומית': 328.02, 'מאוחדת': 363.54},
           'basic': {'כללית': 148.82, 'מכבי': 158.96, 'מאוחדת': 182.04, 'לאומית': 79.88}}
TOP_NAME = {'כללית': 'מושלם פלטינום', 'מכבי': 'מכבי שלי', 'לאומית': 'לאומית זהב', 'מאוחדת': 'מאוחדת שיא'}
BASIC_NAME = {'כללית': 'מושלם זהב', 'מכבי': 'מכבי זהב', 'מאוחדת': 'מאוחדת עדיף', 'לאומית': 'לאומית כסף'}


def item(t, s, w, tag, h=None):
    """נקודת SWOT."""
    p = {'t': t, 's': s, 'w': w, 'tag': tag}
    if h: p['h'] = h
    return p


# ---------- 1. שיניים ----------

def dental_counts(d):
    """{יישוב: {'כללית': n, 'מכבי': n, 'מאוחדת': n, 'לאומית': 0/1}} – מרפאות שיניים לפי יישוב.
    כללית ומכבי: ספר השירות. מאוחדת: איתור השירותים (15.12.2026). לאומית: רשימת היישובים
    שיש בהם מרפאה בהסדר (15.12.2026) – ידוע רק אם יש או אין, לא כמה."""
    T = geo.TownIndex([t['n'] for t in d['TOWNS']])
    out = collections.defaultdict(lambda: {'כללית': 0, 'מכבי': 0, 'מאוחדת': 0, 'לאומית': 0})
    for u in d['CLALIT']['u']:
        if u[2] == 111 or 'סמייל' in u[1]:
            t = T(u[3])
            if t: out[t]['כללית'] += 1
    for s in d['מכבי']['services']:
        if s['c'] == 'מרפאות שיניים':
            t = T(s['t'])
            if t: out[t]['מכבי'] += 1
    meu = json.load(open(os.path.join(HERE, 'data', 'meuhedet_dental_towns.json')))['towns']
    for name, n in meu.items():
        t = T(name)
        if t: out[t]['מאוחדת'] += n
    leu = json.load(open(os.path.join(HERE, 'data', 'leumit_dental_towns.json')))['towns']
    for name in leu:
        t = T(name.replace('`', "'").replace('פרדס חנה-כרכ', 'פרדס חנה-כרכור').replace("ג'סאר", "ג'סר"))
        if t: out[t]['לאומית'] = 1
    return out


RIVALS = ('מכבי', 'מאוחדת', 'לאומית')


def dental_item(town, dc):
    """חוזקה: יש כללית סמייל ביישוב, ולפחות למתחרה אחת אין מרפאת שיניים בו (נרשם בשמה)."""
    c = dc.get(town)
    if not c or not c['כללית']: return None
    none = [f for f in RIVALS if not c[f]]
    if not none: return None
    who = ', '.join(none[:-1]) + (' ו' if len(none) > 1 else '') + none[-1]
    t = f'רפואת שיניים: כללית סמייל ביישוב ({c["כללית"]}); ל{who} אין מרפאת שיניים ביישוב'
    h = 'כללית סמייל ביישוב' if len(none) < 3 else 'רק לנו מרפאת שיניים'
    return item(t, 'כללית קרובה אליי + אתרי מכבי, מאוחדת ולאומית', 2 + (len(none) == 3), 'dental', h)


# ---------- 2. ביטוח משלים ----------

def main_rival(market, town):
    """המתחרה הגדולה ביישוב לפי נתח שוק (ביטוח לאומי)."""
    m = market.get(town)
    if not m: return None
    shares = {'מכבי': m[2], 'מאוחדת': m[3], 'לאומית': m[4]}
    shares = {k: v for k, v in shares.items() if v is not None}
    return max(shares, key=shares.get) if shares else None


def mushlam_item(town, market):
    """חוזקה: הרובד העליון של כללית זול מכל המתחרות; ברובד הבסיסי – רק אם זול מהמתחרה הגדולה ביישוב."""
    top = FAMILY4['top']
    rv = main_rival(market, town) or 'מכבי'
    t = (f'ביטוח משלים זול יותר: {TOP_NAME["כללית"]} {top["כללית"]} ₪ לחודש למשפחה של 4, '
         f'מול {top[rv]} ב{TOP_NAME[rv]}; הזול מבין ארבע הקופות ברובד העליון')
    b = FAMILY4['basic']
    if b['כללית'] < b[rv]:
        t += f'. גם ברובד הבסיסי: {b["כללית"]} ₪ מול {b[rv]} ב{BASIC_NAME[rv]}'
    return item(t, SHABAN, 2, 'mushlam', f'משלים זול מ{rv}')


# ---------- 3. ידע מקומי ----------

def local_knowledge():
    """{קוד מרפאה: [נקודות]} מתוך data/local_knowledge.json."""
    path = os.path.join(HERE, 'data', 'local_knowledge.json')
    raw = json.load(open(path)) if os.path.exists(path) else {}
    return {k: v for k, v in raw.items() if not k.startswith('_')}


def add_local(c, lk):
    """מוסיף לנקודות המרפאה את הידע המקומי, בראש הרביע."""
    for x in lk.get(str(c['code']), []):
        c[x['side']].insert(0, item(x['t'], 'ידע מקומי: ' + x['src'], 3, 'local', x.get('h') or x['t']))


# ---------- 4. תיקונים מדיווחי השטח ----------

def field_feedback():
    """{מפתח: [תיקונים]} מתוך data/field_feedback.json."""
    path = os.path.join(HERE, 'data', 'field_feedback.json')
    raw = json.load(open(path)) if os.path.exists(path) else {}
    return {k: v for k, v in raw.items() if not k.startswith('_')}


def apply_feedback(o, fb, is_town=False):
    """מוריד או מחליף נקודות לפי הדיווחים; נקודה שהוחלפה מסומנת fb=תאריך (מוצג בדף)."""
    key = f'יישוב {o["town"]}' if is_town else str(o['code'])
    for x in fb.get(key, []):
        side, m = x['side'], x['match']
        hit = [p for p in o[side] if m in p.get('h', '') or m in p['t']]
        for p in hit:
            if x['action'] == 'drop':
                o[side].remove(p)
            else:
                p['t'] = x['t']; p['fb'] = x.get('date') or True
                if x.get('h'): p['h'] = x['h']
                p.pop('y', None)


# ---------- הכול יחד ----------

def context(market):
    """הקשר לחישוב: ספירות שיניים, נתח שוק, ידע מקומי."""
    return {'dental': dental_counts(factors.load()), 'market': market, 'local': local_knowledge(), 'fb': field_feedback()}


def add_all(o, ex, is_town=False):
    """מוסיף למרפאה או ליישוב את שלושת סוגי הנקודות."""
    town = o['town']
    for p in (dental_item(town, ex['dental']), mushlam_item(town, ex['market'])):
        if p: o['S'].append(p)
    if not is_town: add_local(o, ex['local'])
