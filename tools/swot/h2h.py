"""h2h.py – "ראש בראש": לכל יישוב ולכל קופה מתחרה – איפה כללית מנצחת, מה המתחרה יגיד ומה לענות,
טבלת השוואה קצרה ומשפט פתיחה לשיחה. הכול מחושב מנתונים שכבר קיימים ב-SWOT (בלי טקסט חדש שאינו מנתון)."""
import re, json
import factors, topics, extras

RIVALS = ('מכבי', 'מאוחדת', 'לאומית')
TOPIC_KEYS = ('lab', 'pharm', 'inst', 'mental', 'img')
UNIT = {'lab': 'נקודות לבדיקות דם', 'pharm': 'בתי מרקחת', 'inst': 'מכונים מיוחדים', 'mental': 'מרפאות בריאות הנפש', 'img': 'שירותי דימות'}
SVC_RX = re.compile(r'([^,:;()]+?) \((מכבי|מאוחדת|לאומית)(?:, ([\d.]+) ק"מ| ב([^;)]+))(?:; אצלנו ([\d.]+) ק"מ, ([^)]+))?\)')


def win(h, n, t, w, say=None):
    """שורת "אנחנו מנצחים": כותרת, מספר קצר, פירוט, משקל למיון וניסוח לשיחה (say)."""
    return {'h': h, 'n': n, 't': t, 'w': w, 'say': say}


def claim(h, t, ans=None, src=None):
    """טענה של המתחרה: הטענה, הפירוט, והתשובה – רק אם יש לה נתון."""
    return {'h': h, 't': t, 'a': ans, 's': src}


# ---------- נושאי ההשוואה (מעבדה, בתי מרקחת, מכונים, נפש, דימות) ----------

def topic_rows(counts, r):
    """ניצחונות וטענות מול מתחרה אחת לפי ספירת הנקודות ביישוב."""
    W, C = [], []
    i = 1 + RIVALS.index(r)
    for k in TOPIC_KEYS:
        if k not in counts: continue
        cl, rv = counts[k][0], counts[k][i]
        if cl > 0 and (rv == 0 or cl >= 2 * rv):
            n = f'{cl} מול {rv}' if rv else f'רק לנו ({cl})'
            W.append(win(f'{factors.LABEL[k]}', n, f'{UNIT[k]} ביישוב: לכללית {cl}, ל{r} {rv or "אין"}', 3 if rv == 0 else 2,
                     f'יש לנו {cl} {UNIT[k]} ביישוב מול {rv} ב{r}' if rv else f'יש לנו {cl} {UNIT[k]} ביישוב, ול{r} אין'))
        elif rv > 0 and (cl == 0 or rv >= 2 * cl):
            C.append(claim(f'"יש לנו יותר {UNIT[k]} ביישוב"', f'{UNIT[k]} ביישוב: ל{r} {rv}, לכללית {cl or "אין"}'))
    return W, C


# ---------- ביטוח משלים ----------

def mushlam_rows(r):
    """ניצחון ברובד העליון (כללית זולה מכולן); טענה אם הרובד הבסיסי של המתחרה זול יותר."""
    top, b = extras.FAMILY4['top'], extras.FAMILY4['basic']
    W, C = [], []
    d = round(top[r] - top['כללית'])
    W.append(win('ביטוח משלים זול יותר', f'{top["כללית"]} ₪ מול {top[r]}',
                 f'{extras.TOP_NAME["כללית"]} {top["כללית"]} ₪ לחודש למשפחה של 4, מול {top[r]} ב{extras.TOP_NAME[r]} (כ-{d} ₪ פחות בחודש)', 3))
    if b[r] < b['כללית']:
        C.append(claim(f'"{extras.BASIC_NAME[r]} זול יותר"', f'ברובד הבסיסי: {b[r]} ₪ ב{extras.BASIC_NAME[r]}, מול {b["כללית"]} ב{extras.BASIC_NAME["כללית"]}',
                       f'ברובד העליון כללית הזולה מכולן: {top["כללית"]} ₪ ב{extras.TOP_NAME["כללית"]}, מול {top[r]} ב{extras.TOP_NAME[r]}', extras.SHABAN))
    return W, C, d


# ---------- שיניים ----------

def dental_rows(town, dental, r):
    """כללית סמייל ביישוב מול מרפאות השיניים של המתחרה."""
    c = dental.get(town)
    if not c: return [], []
    cl, rv = c['כללית'], c[r]
    if cl and not rv:
        return [win('רפואת שיניים', 'רק לנו', f'כללית סמייל ביישוב ({cl}); ל{r} אין מרפאת שיניים ביישוב', 2, f'יש לנו מרפאת שיניים ביישוב, ול{r} אין')], []
    if rv and not cl:
        cnt = '' if r == 'לאומית' else f' ({rv})'
        return [], [claim('"יש לנו מרפאת שיניים ביישוב"', f'ל{r} מרפאת שיניים ביישוב{cnt}; לכללית סמייל אין ביישוב')]
    return [], []


# ---------- בחירת ספקים ----------

def choice_rows(r):
    """מכבי: אסותא מול 14 בתי החולים של כללית. מאוחדת ולאומית: אין להן בתי חולים משלהן."""
    W = []
    if r != 'מכבי':
        W.append(win('בתי חולים משלנו', '14', factors.CHOICE_SW['S'].replace('בחירת ספקים: ', ''), 1))
    strip = lambda x: x.replace('בחירת ספקים: ', '')
    C = [claim(f'"ב{r} בוחרים בית חולים בלי טופס 17"', strip(factors.CHOICE_SW['W'][r]), strip(factors.CHOICE_SW['S']), factors.SRC_CHOICE['bizH'][0])]
    return W, C


# ---------- שירותים שהמתחרה נותנת קרוב יותר (מהשוואת השירותים במרפאות היישוב) ----------

def svc_claims(town, clinics, r):
    """מאחד את שורות "אצל המתחרה" של מרפאות היישוב: לכל שירות – המרחק אצל המתחרה והחלופה הקרובה בכללית."""
    best = {}
    for c in clinics:
        if c['town'] != town: continue
        for p in c['W']:
            if p.get('tag') != 'svcmap': continue
            missing = 'אין לכללית את השירות בטווח 5 ק"מ' in p['t']
            for name, f, km, where, our_km, our_name in SVC_RX.findall(p['t']):
                if f != r: continue
                name = name.strip()
                rv = float(km) if km else None
                prev = best.get(name)
                if prev and (prev['rv'] or 99) <= (rv or 99): continue
                best[name] = {'rv': rv, 'where': where.strip(), 'our': (float(our_km), our_name.strip()) if our_km else None, 'missing': missing}
    out = []
    for name, x in sorted(best.items(), key=lambda kv: (not kv[1]['missing'], kv[1]['rv'] or 99))[:4]:
        loc = f'{x["rv"]} ק"מ מאחת המרפאות שלנו' if x['rv'] is not None else f'ב{x["where"]}'
        ans = (f'בכללית: {x["our"][1]}, {x["our"][0]} ק"מ' if x['our'] else None)
        if not ans and x['missing']: ans = None
        out.append(claim(f'"{name} אצלנו קרוב"', f'{name} ב{r}: {loc}' + ('; לכללית אין בטווח 5 ק"מ' if x['missing'] else ''), ans))
    return out


# ---------- תורים (מכבי מפרסמת זמני המתנה) ----------

def wait_rows(town_obj, r):
    """ניצחון מתוך הזדמנות "מחכים הרבה" אצל המתחרה ביישוב."""
    W = []
    for p in town_obj.get('O', []):
        if p.get('tag') == 'wait' and f'ב{r}' in p['t']:
            first = re.search(r':\s*([^,]+?) (\d+) יום', p['t'])
            n = f'{first.group(1)} {first.group(2)} יום' if first else ''
            W.append(win(f'תורים ארוכים ב{r}', n, p['t'], 2, f'ב{r} ביישוב מחכים ל{first.group(1)} {first.group(2)} יום' if first else None))
    return W


# ---------- חנייה ----------

def parking_rows(town, park, r):
    """ניצחון: ליד מרפאה שלנו יש חניון ולאף מרכז של המתחרה ביישוב אין עד 300 מ'. טענה: ההפך."""
    rv = [v for v in park.values() if v['town'] == town and v['f'] == r and v['st']]
    cl = [v for v in park.values() if v['town'] == town and v['f'] == 'כללית' and v['st']]
    if not rv or not cl: return [], []
    cl_yes, rv_yes = sum(v['st'] == 'yes' for v in cl), sum(v['st'] in ('yes', 'mid') for v in rv)
    if cl_yes and not rv_yes:
        return [win('חנייה', f'{cl_yes} מרפאות עם חניון', f'ליד {cl_yes} ממרפאות כללית ביישוב יש חניון ציבורי עד 150 מ\'; ליד מרכזי {r} ביישוב אין עד 300 מ\'', 2, f'ליד המרפאות שלנו יש חניון, וליד {r} ביישוב אין')], []
    if not any(v['st'] in ('yes', 'mid') for v in cl) and any(v['st'] == 'yes' for v in rv):
        return [], [claim('"אצלנו יש איפה לחנות"', f'ליד מרכז של {r} ביישוב יש חניון ציבורי; ליד מרפאות כללית אין עד 300 מ\'')]
    return [], []


# ---------- טבלה ומשפט פתיחה ----------

def table(t, dental, r, counts=None):
    """השוואה מהירה ביישוב: כללית מול המתחרה."""
    i = 1 + RIVALS.index(r)
    rows = []
    for lbl, *v in (t.get('cmp') or []):
        if lbl == 'מעבדה': continue        # מוחלף בספירת נקודות בדיקות הדם (אותו מדד כמו בניצחונות)
        rows.append([lbl, v[0], v[i]])
    lab = (counts or {}).get('lab')
    if lab: rows.append(['נקודות לבדיקות דם', lab[0], lab[i]])
    if t.get('market'): rows.insert(0, ['נתח שוק', f'{t["market"][1]}%', f'{t["market"][1 + i]}%'])
    dc = dental.get(t['town'])
    if dc: rows.append(['מרפאות שיניים', dc['כללית'], ('יש' if dc[r] else 'אין') if r == 'לאומית' else dc[r]])
    top = extras.FAMILY4['top']
    rows.append(['משלים, משפחה של 4', top['כללית'], top[r]])
    return rows


def opening(wins, r, diff):
    """משפט פתיחה משני הניצחונות החזקים: המשלים, ועוד ניצחון אחד בנושא אחר."""
    parts = [f'משפחה של 4 משלמת אצלנו כ-{diff} ₪ פחות בחודש על הביטוח המשלים']
    other = next((w for w in wins if w.get('say')), None)
    if other: parts.append(other['say'])
    return ', ו'.join(parts) + '.'


def build(towns_out, clinics, dental, tab):
    """{יישוב: {מתחרה: {...}}} לכל היישובים ב-SWOT."""
    pts, places = factors.collect(factors.load())
    park = topics.parking_by_place(places, json.load(open('/home/claude/swot/parking_osm.json')))
    out = {}
    for t in towns_out:
        town, counts = t['town'], tab.get(t['town'], {})
        share = t.get('market')
        res = {}
        for r in RIVALS:
            W, C, diff = mushlam_rows(r)
            for fn in (lambda: topic_rows(counts, r), lambda: dental_rows(town, dental, r), lambda: parking_rows(town, park, r), lambda: choice_rows(r)):
                w, c = fn(); W += w; C += c
            W += wait_rows(t, r)
            C += svc_claims(town, clinics, r)
            W.sort(key=lambda x: -x['w'])
            people = round(share[0] * share[1 + 1 + RIVALS.index(r)] / 100) if share else None
            res[r] = {'share': share[1 + 1 + RIVALS.index(r)] if share else None, 'people': people,
                      'open': opening(W, r, diff), 'win': W[:6], 'claims': C[:5], 'table': table(t, dental, r, counts)}
        out[town] = res
    return out
