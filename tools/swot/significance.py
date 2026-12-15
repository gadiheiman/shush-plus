"""significance.py – חוזקה רק אם כללית בלעדית או עדיפה משמעותית על המתחרים (בקשת גדי, 14.12.2026).
"אם יש את זה לכולם (כמו יום שישי) – זה לא חוזקה."
אותו היגיון בחולשות שמבוססות השוואה: אם המתחרה הקרובה לא עדיפה – זו לא חולשה מולה.

מה נבדק מול מה (המרכזים הקרובים של המתחרות, עד 8 ק"מ, ושעותיהם המפורסמות):
  שעות     – שישי/שבת: חוזקה רק אם אף מרכז קרוב של מתחרה לא פתוח; ערבים: רק אם פתוחה עד מאוחר יותר מכולם
  בית מרקחת – חוזקה רק אם לאף מתחרה אין בית מרקחת עד 1 ק"מ מהמרפאה
  מוקד      – חוזקה רק אם המוקד של כללית קרוב יותר מהמוקד הקרוב של כל מתחרה
  צוות      – ילדים/נשים/יועצים/ריבוי רופאים: רק אם לאף מתחרה אין נקודה מתאימה עד 1 ק"מ
  לקיחת דם  – רק אם לכללית ביישוב פי 2 ויותר נקודות דיגום מכל מתחרה
  שירותים במקום (אקג, ביקור בית...) – יורד: אין נתון שהם בלעדיים
  חניון     – רק אם ליד מרכז של מתחרה ביישוב אין חניון; חניה נגישה – יורד (אין נתון על המתחרות)
  יישוב: ערבים – רק אם חלק המרפאות הפתוחות בערב גבוה מזה של כל מתחרה ביישוב
נקודות ביצוע פנימיות (סקר, מאזן, נתח שוק) נשארות – הן לא "שירות שיש לכולם".
"""
import re
import why

RIVALS = why.RIVALS
NEAR_KM = 1.0


def mins(s):
    """'21:30' → דקות."""
    h, m = s.split(':'); return int(h) * 60 + int(m)


def rival_hours(c, H):
    """עובדות השעות של המרכזים הקרובים של המתחרות שמפרסמות שעות."""
    out = []
    for f, x in why.near_centers(c, why.LOCAL_KM):
        if f == 'מאוחדת': continue
        fx = why.hours_facts(H.get((f, x['name'], x['town'])))
        if fx: out.append(fx)
    return out


def hours_ok(p, side, c, H):
    """האם נקודת שעות היא באמת יתרון/פער מול המרכזים הקרובים."""
    rv = rival_hours(c, H)
    me = why.hours_facts(c.get('hours'))
    if not rv or not me: return side == 'W'          # בלי נתון על המתחרות: חוזקה יורדת, חולשה פנימית נשארת
    t, facet = p['t'], why.hours_facet(p['t'])
    if facet == 'fri':
        any_open = any(x['fri'] for x in rv)
        return (not any_open) if side == 'S' else any_open
    if facet == 'sat':
        any_open = any(x['sat'] for x in rv)
        return (not any_open) if side == 'S' else any_open
    if facet == 'weekly':
        top = max(x['weekly'] for x in rv)
        return me['weekly'] > top if side == 'S' else me['weekly'] < top
    late = max((mins(x['late']) for x in rv if x['late']), default=0)
    my = mins(me['late']) if me['late'] else 0
    return my > late if side == 'S' else my < late


def none_near(c, kinds, km=NEAR_KM):
    """לאף מתחרה אין נקודה מהסוג הזה עד km מהמרפאה."""
    return not any(x['kind'] in kinds and x['km'] <= km
                   for f in RIVALS for x in (c.get('nearAll') or {}).get(f, []))


def any_near(c, kinds, km=NEAR_KM):
    """לפחות למתחרה אחת יש נקודה מהסוג הזה עד km."""
    return not none_near(c, kinds, km)


def urgent_ok(p, c):
    """המוקד של כללית קרוב יותר מהמוקד הקרוב של כל מתחרה."""
    m = re.search(r'\(([\d.]+) ק"מ', p['t'])
    if not m: return False
    mine = float(m.group(1))
    rv = [x['km'] for f in RIVALS for x in (c.get('nearAll') or {}).get(f, []) if x['kind'] == 'מוקד רפואה דחופה']
    return all(mine < k for k in rv)


def lab_ok(c, tab):
    """לכללית ביישוב פי 2 ויותר נקודות דיגום מכל מתחרה."""
    n = (tab or {}).get(c['town'], {}).get('lab')
    if not n or not n[0]: return False
    return all(n[0] >= 2 * v for v in n[1:])


STAFF_KINDS = {
    'ילדים': {'רופא/ת ילדים עצמאי/ת', 'רופאים עצמאיים', 'מרכז רפואי', 'מרכז', 'מרפאה'},
    'נשים': {'רופא/ת נשים עצמאי/ת', 'רופאים עצמאיים', 'מרכז רפואי', 'מרכז'},
}
CENTERS = {'מרכז רפואי', 'מרכז', 'מרפאה', 'רופאים עצמאיים', 'רופא/ת משפחה עצמאי/ת'}


def clinic_keep(p, side, c, cx):
    """האם להשאיר נקודה של מרפאה."""
    tag, t = p.get('tag'), p['t']
    if tag == 'hours': return hours_ok(p, side, c, cx['H'])
    if side == 'W':
        if tag == 'pharm': return any_near(c, {'בית מרקחת'}, 2)
        return True
    if tag == 'pharm': return none_near(c, {'בית מרקחת'})
    if tag == 'urgent': return urgent_ok(p, c)
    if tag == 'svc': return 'דם' in t and lab_ok(c, cx['tab'])
    if tag == 'staff':
        for k, kinds in STAFF_KINDS.items():
            if k in t: return none_near(c, kinds)
        return none_near(c, CENTERS)
    if tag == 'topics':
        if t.startswith('חניה נגישה'): return False
        if t.startswith('חניון'): return 'אין חניון' in t        # רק אם ליד מרכז של מתחרה אין חניון
    return True


def town_keep(p, side, o, cx):
    """האם להשאיר נקודה של יישוב."""
    if p.get('tag') != 'hours': return True
    m = re.search(r'(\d+) מתוך (\d+)', p['t'])
    if not m: return side == 'W'
    mine = int(m.group(1)) / int(m.group(2))
    rv = []
    for f in ('מכבי', 'לאומית'):
        fx = [why.hours_facts(h) for (ff, n, tt), h in cx['H'].items() if ff == f and tt == o['town']]
        fx = [x for x in fx if x]
        if fx: rv.append(sum(1 for x in fx if x['eve']) / len(fx))
    if not rv: return False
    return mine > max(rv) if side == 'S' else True


def filter_points(obj, cx, is_town=False):
    """מסנן חוזקות (וחולשות השוואתיות) לא משמעותיות; מחזיר כמה ירדו מכל צד."""
    keep = town_keep if is_town else clinic_keep
    dropped = {}
    for side in ('S', 'W'):
        before = len(obj.get(side, []))
        obj[side] = [p for p in obj.get(side, []) if keep(p, side, obj, cx)]
        dropped[side] = before - len(obj[side])
    return dropped


def relative_hours_item(c, H):
    """חוזקה יחסית (כמו בדף של תל מונד: "פריסת שעות גבוהה"): המרפאה פתוחה לפחות פי 1.5 שעות בשבוע
    מכל מרכז מקומי של מתחרה שמפרסם שעות. מחזיר נקודה או None."""
    me = why.hours_facts(c.get('hours'))
    rv = [(f, x, why.hours_facts(H.get((f, x['name'], x['town'])))) for f, x in why.near_centers(c, why.LOCAL_KM) if f != 'מאוחדת']
    rv = [r for r in rv if r[2]]
    if not me or not rv or me['weekly'] < 1.5 * max(r[2]['weekly'] for r in rv): return None
    vs = ', '.join(f'{r[2]["weekly"]} ב{r[0]} {r[1]["name"]} ({why.dist(r[1]["km"])}{", בלי ערבים" if not r[2]["eve"] else ""})' for r in rv)
    return {'t': f'פריסת שעות רחבה: {me["weekly"]} שעות בשבוע, מול {vs}', 's': 'כללית קרובה אליי + אתרי הקופות', 'w': 3, 'tag': 'hours'}


def add_relative_hours(c, H):
    """מוסיף את החוזקה היחסית בראש החוזקות, ומוריד נקודות שעות אחרות שהיא כבר מכסה."""
    p = relative_hours_item(c, H)
    if not p: return
    c['S'] = [p] + [q for q in c['S'] if q.get('tag') != 'hours' or why.hours_facet(q['t']) not in ('weekly', 'eve')]
