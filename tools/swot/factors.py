"""נושאי ההשוואה שגדי ביקש לבדוק בכל הקופות (14.12.2026):
בתי מרקחת, בדיקות דם, חנייה מסודרת, מכונים מיוחדים, בריאות הנפש, שירותי דימות, ובחירת ספקים חיצוניים.

המודול סופר לכל יישוב ולכל קופה (כללית, מכבי, מאוחדת, לאומית) את נקודות השירות בכל נושא,
ומחשב מיקום לכל מרפאה ומרכז כדי לבדוק חנייה (OpenStreetMap, ראו parking.py).
כל ספירה היא של נקודות שירות שונות (כתובת אחת = נקודה אחת), לפי אתרי הקופות.
"""
import json, re, subprocess, collections
import geo

SP = '/home/claude/shush-plus'
FUNDS = ('כללית', 'מכבי', 'מאוחדת', 'לאומית')
PREFIX = {'מכבי': 'mc', 'מאוחדת': 'me', 'לאומית': 'le'}
FUND_DIR = {'מכבי': 'maccabi', 'מאוחדת': 'meuhedet', 'לאומית': 'leumit'}

# הנושאים, לפי הסדר שבו יוצגו
TOPICS = [('pharm', 'בתי מרקחת'), ('lab', 'בדיקות דם'), ('parking', 'חנייה ליד המרפאה'), ('inst', 'מכונים מיוחדים'),
          ('mental', 'בריאות הנפש'), ('img', 'שירותי דימות'), ('choice', 'בחירת ספקים חיצוניים')]
LABEL = dict(TOPICS)

# זיהוי לפי טקסט (שם השירות, סוג, קטגוריה) אצל המתחרות
RX = {
    'lab': re.compile(r'שירותי מעבדה|מעבדה|דיגום'),
    'img': re.compile(r'רנטגן|אולטר|\bUS\b|ממוגר|\bCT\b|C\.T|MRI|M\.R\.I|צפיפות עצם|דימות|הדמיה|אבחון טיפול שד'),
    'mental': re.compile(r'נפש|פסיכ|התמכרו|הפרעות אכילה'),
    'inst': re.compile(r'פיזיותרפיה|ריפוי בעיסוק|שמיעה|התפתחות הילד|התפת\.הילד|דיאליזה|EMG|E\.M\.G|EEG|E\.E\.G|מכוני? לב|אבחון/טיפול לב|'
                       r'לב \(קרדיולוגיה\)|גסטרו|בדיקת שינה|תפקודי ריאה|בריכה טיפולית|קלינאות תקשורת|ריפוי בדיבור|מכון'),
}

# כללית: לפי קטגוריית היחידה ושירותים (קודים מ-nearme.clalit.co.il)
CL_CAT = {'pharm': {401}, 'lab': {9}, 'img': {202}, 'mental': {503}, 'inst': {203, 204, 205, 207, 208, 209, 212}}
CL_SVC = {'lab': {515}, 'img': {524}, 'mental': {71, 1765}}
ACC_PARKING = 5      # "חניה נגישה" ברשימת הנגישות של כללית
PRIMARY = {101, 102, 103}


def node_globals(files, names):
    """מריץ קובצי JS ומחזיר את המשתנים הגלובליים המבוקשים."""
    req = ';'.join(f'require("{f}")' for f in files)
    expr = '{' + ','.join(f'{n}:window.{n}' for n in names) + '}'
    out = subprocess.check_output(['node', '-e', f'global.window=global;{req};process.stdout.write(JSON.stringify({expr}))'])
    return json.loads(out)


def load():
    """כל הנתונים הדרושים: יחידות כללית, יישובים, גיאוגרפיה, ונתוני שלוש המתחרות."""
    d = node_globals([f'{SP}/data/{n}.js' for n in ('clalit', 'geo', 'towns')], ['CLALIT', 'GEO', 'TOWNS'])
    for f, dr in FUND_DIR.items():
        d[f] = node_globals([f'{SP}/apps/{dr}/data/map.js'], ['FUND_MAP'])['FUND_MAP']
    # לאומית: בדיקות הדם נעשות בתוך המרכזים, ומופיעות רק ברשימת השירותים של כל מרכז
    d['LEU_CENTERS'] = node_globals([f'{SP}/apps/leumit/raw/centers.js'], ['LEUMIT'])['LEUMIT']['centers']
    return d


def topics_of_text(text, cat):
    """הנושאים שרשומת שירות של מתחרה שייכת אליהם."""
    if 'בתי מרקחת' in cat: return {'pharm'}
    ks = set()
    if cat == 'מעבדות': ks.add('lab')                      # מאוחדת: רשימת מעבדות
    for k, rx in RX.items():
        if k == 'lab' and cat != 'מעבדות' and 'שירותי מעבדה' not in text: continue   # "מעבדות, מכונים ומטפלים" של מכבי אינו מעבדה
        if k == 'mental' or 'רופאים' not in cat:   # רופא בודד נספר רק בבריאות הנפש (פסיכיאטר)
            if rx.search(text): ks.add(k)
    if 'img' in ks: ks.discard('inst')      # מכון דימות נספר בדימות ולא פעמיים
    return ks


def weight(s):
    """כמה נקודות שירות שורה אחת מייצגת. במאוחדת שורה אחת מסכמת יישוב:
    בתי מרקחת "מאוחדת פארם: 1 · בהסדר: 3" = 4, מכונים "מכון בהסדר · 2" = 2."""
    x = s.get('x') or ''
    if s['c'] == 'בתי מרקחת':
        nums = [int(n) for n in re.findall(r':\s*(\d+)', x)]
        if nums: return max(sum(nums), 1)
    m = re.search(r'·\s*(\d+)\s*$', x)
    return int(m.group(1)) if m and s['c'] == 'מכונים ומטפלים' else 1


def clalit_topics(u):
    """הנושאים של יחידת כללית לפי קטגוריה ושירותים."""
    cat, svc = u[2], set(u[9] or [])
    ks = {k for k, cats in CL_CAT.items() if cat in cats}
    ks |= {k for k, codes in CL_SVC.items() if svc & codes}
    return ks


def collect(d):
    """{(יישוב, נושא, קופה): קבוצת נקודות} + רשימת מרפאות ומרכזים לבדיקת חנייה."""
    T = geo.TownIndex([t['n'] for t in d['TOWNS']])
    L = geo.Locator(d['GEO'])
    pts = collections.defaultdict(set)
    places = []          # מרפאות ומרכזים: [מזהה, קופה, שם, יישוב, נקודה, דיוק, חניה נגישה]
    for u in d['CLALIT']['u']:
        t = T(u[3])
        if not t: continue
        for k in clalit_topics(u): pts[(t, k, 'כללית')].add(u[4] or u[1])
        if u[2] in PRIMARY:
            places.append([f'c{u[0]}', 'כללית', u[1], t, [u[5], u[6]], 'exact', ACC_PARKING in (u[10] or [])])
    for f in FUND_DIR:
        M = d[f]
        for s in M['services']:
            t = T(s['t'])
            if not t: continue
            key = s.get('a') or s['n']            # כתובת אחת = נקודה אחת (כמה שירותים באותו מרכז נספרים פעם אחת)
            for k in topics_of_text(f"{s['n']} {s.get('x') or ''}", s['c']):
                for j in range(weight(s)): pts[(t, k, f)].add(f'{key}|{j}')
        if f == 'לאומית':
            for c in d['LEU_CENTERS']:
                t = T(c['c'])
                if t and any(re.search(r'מעבד|דיגום|בדיקות דם', x) for x in c.get('s') or []):
                    pts[(t, 'lab', f)].add(c.get('a') or c['n'])
        for i, c in enumerate(M['centers']):
            t = T(c['t'])
            if not t: continue
            loc = L.locate(t, c.get('a') or '')
            if loc: places.append([f'{PREFIX[f]}{i}', f, c['n'], t, loc[0], loc[1], None])
    return pts, places


def town_table(pts, towns):
    """לכל יישוב: {נושא: [כללית, מכבי, מאוחדת, לאומית]} מספר נקודות שירות."""
    out = {}
    for t in towns:
        out[t] = {k: [len(pts.get((t, k, f), ())) for f in FUNDS] for k, _ in TOPICS if k not in ('parking', 'choice')}
    return out


if __name__ == '__main__':
    d = load()
    pts, places = collect(d)
    towns = [t['n'] for t in d['TOWNS']]
    tab = town_table(pts, towns)
    tot = {k: [sum(tab[t][k][i] for t in towns) for i in range(4)] for k in tab[towns[0]]}
    print('סה"כ במחוז (כללית, מכבי, מאוחדת, לאומית):'); [print(' ', LABEL[k], v) for k, v in tot.items()]
    prec = collections.Counter((p[1], p[5]) for p in places)
    print('מרפאות ומרכזים לבדיקת חנייה:', len(places), dict(prec))
    json.dump(places, open('/home/claude/swot/parking_places.json', 'w'), ensure_ascii=False)


# ---------- בחירת ספקים חיצוניים: נתון ברמת הקופה (לא ביישוב) ----------
# כל שורה: (קופה, חוזקה, חולשה, מקור). נבדק ב-14.12.2026.
SRC_CHOICE = {
    'biz': ('ביזפורטל – ניתוח פרטי דרך הקופה, השוואת ארבע הקופות (17.8.2026)', 'https://www.bizportal.co.il/guides/news/article/20039151'),
    'bizH': ('ביזפורטל – כללית 2026: 14 בתי חולים בבעלות הקופה', 'https://www.bizportal.co.il/guides/news/article/20039142'),
    'mac': ('מכבי – ניתוח עם אפשרות לבחור את המנתח (עודכן 14.4.2026)', 'https://www.maccabi4u.co.il/eligibilites/4210/'),
    'macW': ('מכבי – ניתוח בלי בחירת מנתח: מחוץ להסכם אם זמן ההמתנה חורג (29.7.2026)', 'https://www.maccabi4u.co.il/eligibilites/4203/'),
    'kz': ('כל-זכות – הסדרי הבחירה של קופות החולים', 'https://www.kolzchut.org.il/he/%D7%94%D7%A1%D7%93%D7%A8%D7%99_%D7%94%D7%91%D7%97%D7%99%D7%A8%D7%94_%D7%A9%D7%9C_%D7%A7%D7%95%D7%A4%D7%95%D7%AA_%D7%94%D7%97%D7%95%D7%9C%D7%99%D7%9D'),
    'f17': ('ביזפורטל – טופס 17 שקוף: כל המוסדות שאפשר לבחור מהם מופיעים בטופס', 'https://www.bizportal.co.il/guides/news/article/20051096'),
}
CHOICE = [
    ('כללית', 'רשת של 14 בתי חולים בבעלות הקופה (באזור: מאיר והשרון). ההפניה, הבדיקה והניתוח נשארים באותה מערכת ובאותו תיק רפואי. במושלם: בחירת מנתח מרשימת ההסדר.',
     'בבית חולים חיצוני צריך טופס 17, והאפשרויות תלויות בהסדרי הבחירה ובשיוך הגיאוגרפי לפי היישוב של המרפאה. מנתח מחוץ לרשימה: תשלום מלא מראש והחזר חלקי לפי התקנון.', ['bizH', 'biz']),
    ('מכבי', 'רשת אסותא (בבעלות מכבי), כולל מרכז רפואי ברעננה ומכוני דימות. בחירת מנתח מרשימת ההסדר בזהב ובשלי.',
     'מחוץ להסכם רק אם אין תור בזמן ההמתנה שנקבע. בחירה מחוץ לרשימה: החזר לפי תעריף התקנון, לעיתים חלקי.', ['mac', 'macW', 'biz']),
    ('מאוחדת', 'אין בתי חולים בבעלות הקופה, כך שכל מכון ובית חולים הוא ספק בהסדר, עם רשימת מנתחים בתקנון.',
     'תלות במכונים שחתמו הסדר באזור: אם אין מכון בעיר, הבדיקה כוללת נסיעה.', ['biz']),
    ('לאומית', 'אין בתי חולים בבעלות הקופה. בחירה מפורשת בין ניתוח במסלול הציבורי לניתוח דרך השב"ן, ופרסום זמני המתנה לניתוחים.',
     'בחירת מנתח רק מרשימת ההסדר. מחוץ לרשימה: תשלום מלא מראש והחזר לפי תעריף התקנון.', ['biz']),
]
CHOICE_NOTE = ('בכל הקופות טופס 17 מציג עכשיו את כל המוסדות שאפשר לבחור מהם (טופס 17 שקוף). '
               'אונקולוגיה, טיפולי פוריות ואשפוז פסיכיאטרי מוחרגים מהסדרי הבחירה: אפשר לקבל טופס 17 לכל בית חולים ציבורי כללי.', ['f17', 'kz'])

# ניסוח החוזקה והחולשה של כללית בבחירת ספקים, מול הקופה שהכי נוכחת ביישוב
CHOICE_SW = {
    'S': 'בחירת ספקים: לכללית 14 בתי חולים משלה (באזור: מאיר והשרון), והכול באותו תיק רפואי; למאוחדת וללאומית אין בתי חולים משלהן',
    'W': {
        'מכבי': 'בחירת ספקים: בכללית בית חולים חיצוני דורש טופס 17 לפי השיוך הגיאוגרפי; במכבי יש רשת אסותא, כולל מרכז רפואי ברעננה ומכוני דימות',
        'מאוחדת': 'בחירת ספקים: בכללית בית חולים חיצוני דורש טופס 17 לפי השיוך הגיאוגרפי; במאוחדת כל המכונים ובתי החולים בהסדר, והבחירה מתוך הרשימה',
        'לאומית': 'בחירת ספקים: בכללית בית חולים חיצוני דורש טופס 17 לפי השיוך הגיאוגרפי; לאומית מציעה בחירה מפורשת בין ניתוח ציבורי לשב"ן ומפרסמת זמני המתנה',
    },
    'src': {'מכבי': 'mac', 'מאוחדת': 'biz', 'לאומית': 'biz'},
}
