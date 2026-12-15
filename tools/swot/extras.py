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
UNMAPPED_DENTAL = ('מאוחדת', 'לאומית')     # מרפאות השיניים שלהן עוד לא מופו


def item(t, s, w, tag, h=None):
    """נקודת SWOT."""
    p = {'t': t, 's': s, 'w': w, 'tag': tag}
    if h: p['h'] = h
    return p


# ---------- 1. שיניים ----------

def dental_counts(d):
    """{יישוב: {'כללית': n, 'מכבי': n}} – מרפאות שיניים לפי יישוב."""
    T = geo.TownIndex([t['n'] for t in d['TOWNS']])
    out = collections.defaultdict(lambda: {'כללית': 0, 'מכבי': 0})
    for u in d['CLALIT']['u']:
        if u[2] == 111 or 'סמייל' in u[1]:
            t = T(u[3])
            if t: out[t]['כללית'] += 1
    for s in d['מכבי']['services']:
        if s['c'] == 'מרפאות שיניים':
            t = T(s['t'])
            if t: out[t]['מכבי'] += 1
    return out


def dental_item(town, dc):
    """חוזקה: יש כללית סמייל ביישוב ולמכבי אין מרפאת שיניים בו."""
    c = dc.get(town)
    if not c or not c['כללית'] or c['מכבי']: return None
    return item(f'רפואת שיניים: כללית סמייל ביישוב ({c["כללית"]}); למכבי אין מרפאת שיניים ביישוב',
                'כללית קרובה אליי + ספר השירות של מכבי', 2, 'dental', 'כללית סמייל ביישוב')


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


# ---------- הכול יחד ----------

def context(market):
    """הקשר לחישוב: ספירות שיניים, נתח שוק, ידע מקומי."""
    return {'dental': dental_counts(factors.load()), 'market': market, 'local': local_knowledge()}


def add_all(o, ex, is_town=False):
    """מוסיף למרפאה או ליישוב את שלושת סוגי הנקודות."""
    town = o['town']
    for p in (dental_item(town, ex['dental']), mushlam_item(town, ex['market'])):
        if p: o['S'].append(p)
    if not is_town: add_local(o, ex['local'])
