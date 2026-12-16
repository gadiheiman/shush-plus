"""why.py – לכל חוזקה וחולשה: שורה קצרה "מול המתחרים" שנשענת רק על נתונים (בקשת גדי, 14.12.2026).

כלל: אין משפטים כלליים. כל שורה בנויה מנתון אמיתי על המתחרה ליד המרפאה או ביישוב:
  - המרכז הקרוב של כל קופה והמרחק ממנו (מיפוי הקופות, שדה near / nearAll במרפאה)
  - שעות הפתיחה שהמתחרה מפרסם (שלוש הקופות; במאוחדת חלק מהמרכזים בלי שעות באתר)
  - ספירות לפי נושא ביישוב (factors.town_table)
  - נתח שוק ומי הרוויחה 2023–2025 (ביטוח לאומי)
  - זמני המתנה בחציון במכבי ביישוב (ספר השירות של מכבי)
  - מידרג 2026 (דירוג הקופות)
אם אין נתון – אין שורה. השורה נשמרת בשדה 'y'.
"""
import re
import factors

RIVALS = ('מכבי', 'מאוחדת', 'לאומית')
DAYS = 'אבגדהוש'
MIDRAG = 'מידרג 2026: כללית רביעית מבין ארבע הקופות בציון הכללי (3.72) ובזמינות רופא משפחה (3.20)'
MAX_KM = 8          # מעבר לזה המרכז לא נחשב "קרוב"
LOCAL_KM = 3        # השוואת שעות: רק מול מרכזים מקומיים (ביישוב או עד 3 ק"מ)


# ---------- עזרי עיצוב ----------

def dist(km):
    """מרחק קריא: מטרים עד 1 ק"מ, אחרת ק"מ."""
    return f"{int(round(km * 1000, -1))} מ'" if km < 1 else f'{km:.1f} ק"מ'


def join(xs):
    """מחבר חלקים בנקודה-פסיק."""
    return '; '.join(x for x in xs if x)


# ---------- שעות פתיחה ----------

def parse_hours(text):
    """'א' 08:00-13:00, 16:00-19:00 | ...' → {יום: [(פתיחה, סגירה) בדקות]}."""
    out = {}
    for part in (text or '').split('|'):
        part = part.strip()
        if not part or 'סגור' in part: continue
        days = day_range(part)
        if not days: continue
        m = lambda s: int(s.split(':')[0]) * 60 + int(s.split(':')[1])
        for a, b in re.findall(r'(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})', part):
            for d in days: out.setdefault(d, []).append((m(a), m(b)))
    return out


def day_range(part):
    """תחילת המקטע: "א'" → [0]; "א'-ה'" → [0..4] (כך לאומית כותבת שעות)."""
    mt = re.match(r"([אבגדהוש])'?\s*-\s*([אבגדהוש])'", part)
    if mt: return list(range(DAYS.find(mt.group(1)), DAYS.find(mt.group(2)) + 1))
    d = DAYS.find(part[0])
    return [d] if d >= 0 else []


def hours_facts(text):
    """ערבים (סגירה מ-18:00 בימים א'-ה'), השעה המאוחרת, שישי, שבת ושעות שבועיות."""
    h = parse_hours(text)
    if not h: return None
    late = max((b for d, r in h.items() if d < 5 for _, b in r), default=0)
    eve = sum(1 for d, r in h.items() if d < 5 and any(b >= 1080 for _, b in r))
    fri = h.get(5)
    weekly = sum(b - a for r in h.values() for a, b in r) / 60
    fmt = lambda m: f'{m // 60:02d}:{m % 60:02d}'
    return {'late': fmt(late) if late else None, 'eve': eve, 'weekly': round(weekly),
            'fri': f'{fmt(fri[0][0])}-{fmt(fri[-1][1])}' if fri else None, 'sat': 6 in h}


def rival_centers_hours(d):
    """{(קופה, שם, יישוב): שעות} למרכזים של שלוש הקופות."""
    out = {}
    for c in d['מכבי']['centers']: out[('מכבי', c['n'], c['t'])] = c.get('h')
    for c in d['לאומית']['centers']: out[('לאומית', c['n'], c['t'])] = c.get('h')
    for c in d['מאוחדת']['centers']: out[('מאוחדת', c['n'], c['t'])] = c.get('h')
    return out


def hours_line(f, x, H, facet):
    """שורת שעות למרכז מתחרה אחד, לפי ההיבט שבנקודה (ערב / שישי / שבת / שבועי)."""
    base = f'{f}, {x["name"]} ({dist(x["km"])})'
    fx = hours_facts(H.get((f, x['name'], x['town'])))
    if not fx: return f'{base}: שעות לא מפורסמות באתר'
    if facet == 'fri': return f'{base}: שישי {fx["fri"] or "סגור"}'
    if facet == 'sat': return f'{base}: שבת {"פתוח" if fx["sat"] else "סגור"}'
    if facet == 'weekly': return f'{base}: {fx["weekly"]} שעות בשבוע'
    if fx['eve']: return f'{base}: {fx["eve"]} ערבים בשבוע, עד {fx["late"]}'
    return f'{base}: בלי ערבים, עד {fx["late"]}'


def hours_facet(t):
    """איזה היבט של השעות הנקודה מציינת."""
    if 'שבת' in t: return 'sat'
    if 'שישי' in t: return 'fri'
    if 'שעות פתיחה בשבוע' in t or 'שעות בשבוע' in t: return 'weekly'
    return 'eve'


def near_centers(c, km=MAX_KM):
    """המרכז הקרוב של כל מתחרה (עד km)."""
    return [(f, x) for f in RIVALS for x in [(c.get('near') or {}).get(f)] if x and (x['km'] <= km or x['town'] == c['town'])]


def clinic_hours_why(c, t, H):
    """שעות המרכזים הקרובים של המתחרים, באותו היבט. אין מרכז עד 3 ק"מ – המרכזים הקרובים עד 8 ק"מ."""
    facet = hours_facet(t)
    rows = [hours_line(f, x, H, facet) for f, x in near_centers(c, LOCAL_KM)]
    if not rows:
        far = [hours_line(f, x, H, facet) for f, x in near_centers(c)]
        return ('אין מרכז מתחרה עד 3 ק"מ; הקרובים: ' + join(far)) if far else ''
    if facet == 'fri' and rows and all('שישי סגור' in r or 'לא מפורסמות' in r for r in rows) and 'סגורה' in t:
        return 'גם המרכזים הקרובים סגורים בשישי: ' + join(rows)
    return join(rows)


# ---------- נקודות קרובות לפי סוג ----------

def nearest_kind(c, kinds):
    """לכל מתחרה – הנקודה הקרובה מהסוג המבוקש (מתוך nearAll)."""
    out = []
    for f in RIVALS:
        xs = [x for x in (c.get('nearAll') or {}).get(f, []) if x['kind'] in kinds and x['km'] <= MAX_KM]
        if xs:
            x = min(xs, key=lambda v: v['km'])
            out.append(f'{f}: {x["name"]} ({dist(x["km"])})')
        else:
            out.append(f'{f}: אין עד {MAX_KM} ק"מ')
    return join(out)


def maccabi_docs(c, kinds):
    """רופאים עצמאיים של מכבי ליד המרפאה: כמה בכתובת הקרובה."""
    xs = [x for x in (c.get('nearAll') or {}).get('מכבי', []) if x['kind'] in kinds and x['km'] <= MAX_KM]
    if not xs: return ''
    x = min(xs, key=lambda v: v['km'])
    m = re.search(r'ועוד (\d+)', x['name'])
    n = int(m.group(1)) + 2 if m else (2 if ',' in x['name'] else 1)
    return f'מכבי: {n} רופאים עצמאיים ב{x["addr"] or x["town"]} ({dist(x["km"])})'


def centers_line(c, skip=()):
    """המרכזים הקרובים של המתחרות, עם מרחק."""
    return join(f'{f}: {x["name"]} ({dist(x["km"])})' for f, x in near_centers(c) if f not in skip)


# ---------- נתוני יישוב ----------

def town_counts(tab, town, key):
    """'נקודות דיגום ביישוב: כללית 7, מכבי 3, ...'"""
    n = (tab or {}).get(town, {}).get(key)
    if not n: return ''
    return f'{factors.LABEL[key]} ביישוב: ' + ', '.join(f'{f} {v}' for f, v in zip(factors.FUNDS, n))


def market_line(cx, town):
    """נתח השוק ביישוב ומי הרוויחה 2023–2025."""
    m, sw = cx['market'].get(town), cx['switch'].get(town)
    if not m: return ''
    s = f'נתח שוק ביישוב: כללית {m[1]}%, ' + ', '.join(f'{f} {v}%' for f, v in zip(RIVALS, m[2:5]) if v is not None)
    if sw and len(sw) > 3 and sw[3]: s += f'; 2023–2025 הרוויחה {sw[3]}'
    return s


def waits_line(cx, town):
    """זמני המתנה במכבי ביישוב: רופא משפחה וההמתנות הארוכות."""
    ws = cx['mac_wait'].get(town) or []
    if not ws: return ''
    fam = [w for w in ws if w[0].startswith('משפחה')]
    top = [w for w in ws if not w[0].startswith('משפחה')][:2]
    parts = ([f'רופא משפחה {int(fam[0][1])} ימים'] if fam else []) + [f'{s} {int(d)} ימים' for s, d in top]
    return 'במכבי ביישוב (חציון ימים לתור): ' + ', '.join(parts)


# ---------- ההסבר לנקודה ----------

GAP_KINDS = {'מוקד': {'מוקד רפואה דחופה'}, 'בית מרקחת': {'בית מרקחת'}, 'מעבדה': {'מעבדה'}}


def explain_clinic(p, side, c, cx):
    """ההסבר לנקודה של מרפאה; '' אם אין נתון."""
    tag, t, town = p.get('tag'), p['t'], c['town']
    if tag == 'hours': return '' if t.startswith('פריסת שעות') else clinic_hours_why(c, t, cx['H'])
    if tag == 'pharm': return nearest_kind(c, {'בית מרקחת'})
    if tag == 'urgent': return nearest_kind(c, {'מוקד רפואה דחופה'})
    if tag == 'svc' and 'דם' in t: return town_counts(cx['tab'], town, 'lab')
    if tag == 'staff':
        if 'ילדים' in t: return nearest_kind(c, {'רופא/ת ילדים עצמאי/ת', 'רופאים עצמאיים', 'מרפאה', 'מרכז', 'מרכז רפואי'})
        if 'נשים' in t: return nearest_kind(c, {'רופא/ת נשים עצמאי/ת', 'רופאים עצמאיים'})
        if 'משפחה' in t or 'אחד/ת' in t:
            docs = maccabi_docs(c, {'רופאים עצמאיים', 'רופא/ת משפחה עצמאי/ת'})
            return join([docs, centers_line(c, skip={'מכבי'} if docs else set())])
        return centers_line(c)
    if tag == 'gap' and 'שבת' in t:
        return clinic_hours_why(c, 'שבת', cx['H'])
    if tag == 'gap':
        for k, kinds in GAP_KINDS.items():
            if k in t: return nearest_kind(c, kinds)
        return centers_line(c) if 'מרפאה' in t else ''
    if tag == 'comp': return centers_line(c)
    if tag == 'survey': return MIDRAG
    if tag == 'reasons':
        return (waits_line(cx, town) if 'תורים' in t else '') or market_line(cx, town) or centers_line(c)
    if tag in ('balance', 'trend', 'churn', 'share', 'switch'): return market_line(cx, town) or centers_line(c)
    return ''


def explain_town(p, side, o, cx):
    """ההסבר לנקודה של יישוב; '' אם אין נתון."""
    tag, t, town = p.get('tag'), p['t'], o['town']
    if tag == 'hours': return town_rival_hours(town, cx['H'])
    if tag == 'svc' and 'דם' in t: return town_counts(cx['tab'], town, 'lab')
    if tag == 'survey': return MIDRAG
    if tag == 'reasons': return waits_line(cx, town) if 'תורים' in t else market_line(cx, town)
    if tag in ('balance', 'trend', 'share', 'switch'): return market_line(cx, town)
    if tag in ('gap', 'count', 'urgent'): return cmp_line(o, t)
    return ''


CMP_KEY = {'מוקד': 'מוקד דחוף', 'מרפאות': 'מרפאות/מרכזים', 'בית מרקחת': 'בתי מרקחת', 'מעבדה': 'מעבדה'}


def cmp_line(o, t):
    """שורת ההשוואה ביישוב (מספר נקודות לכל קופה) לפי מה שהנקודה מציינת."""
    rows = {r[0]: r[1:] for r in (o.get('cmp') or [])}
    for k, key in CMP_KEY.items():
        if k in t and key in rows:
            return f'{key} ביישוב: ' + ', '.join(f'{f} {v}' for f, v in zip(('כללית',) + RIVALS, rows[key]) if v is not None)
    return ''


def town_rival_hours(town, H):
    """מרכזי מכבי ולאומית ביישוב: כמה פתוחים בערב ועד מתי."""
    out = []
    for f in RIVALS:
        fx = [hours_facts(h) for (ff, n, tt), h in H.items() if ff == f and tt == town]
        fx = [x for x in fx if x]
        if not fx: continue
        ev = [x for x in fx if x['eve']]
        late = max((x['late'] for x in fx if x['late']), default=None)
        out.append(f'{f}: {len(ev)} מתוך {len(fx)} מרכזים פתוחים בערב, המאוחר עד {late}')
    return join(out)


def annotate(obj, cx, is_town=False):
    """מוסיף 'y' לכל חוזקה וחולשה; מוחק 'y' ישן אם אין נתון."""
    fn = explain_town if is_town else explain_clinic
    for side in ('S', 'W'):
        for p in obj.get(side, []):
            p.pop('y', None)
            y = fn(p, side, obj, cx)
            if y: p['y'] = y


def context(tctx, tab):
    """הקשר להסברים: שעות המתחרים, ספירות, שוק, מעברים, המתנות."""
    d = factors.load()
    return {'H': rival_centers_hours(d), 'tab': tab, 'market': tctx['market'],
            'switch': tctx['switch'], 'mac_wait': tctx['mac_wait']}


def drop_weak_rate_items(obj):
    """לבקשת גדי: שיעור העזיבה והמצטרפים לקפיטציה לא נרשמים כחולשה."""
    obj['W'] = [p for p in obj.get('W', []) if p.get('tag') not in ('churn', 'joiners')]
