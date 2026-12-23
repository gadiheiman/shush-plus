"""headlines.py – כותרת קצרה לכל נקודה, כמו בדף ה-SWOT של תל מונד (15.12.2026).

לכל נקודה שני שדות חדשים:
  h – כותרת של 2–4 מילים ("פריסת שעות רחבה", "מאזן שלילי")
  n – מספר קצר לצידה ("36 ש' מול 12 במכבי", "−26 בשנה")
הטקסט המלא (t), השורה "מול המתחרים" (y) והמקור (s) נשארים, ונפתחים בלחיצה.
כל כותרת נגזרת מהטקסט עצמו – לא נוסף תוכן חדש.
"""
import re

RIVALS = ('מכבי', 'מאוחדת', 'לאומית')


def num(rx, t, g=1):
    """המספר הראשון שמתאים לביטוי, או ''."""
    m = re.search(rx, t)
    return m.group(g) if m else ''


def first_clause(t, words=4):
    """עד הנקודתיים, ולכל היותר כמה מילים – לנקודות בלי כלל מיוחד."""
    head = re.split(r'[:;(]', t)[0].strip()
    w = head.split()
    return ' '.join(w[:words]) + ('…' if len(w) > words else '')


def signed(x):
    """+16 / −26 עם מינוס אמיתי."""
    return x.replace('-', '−') if x.startswith('-') else (x if x.startswith('+') else '+' + x)


# ---------- כלל לכל סוג נקודה: (כותרת, מספר) ----------

def h_hours(t):
    if t.startswith('פריסת שעות'):
        me, rv = num(r'(\d+) שעות בשבוע', t), re.search(r'מול (\d+) ב(\S+)', t)
        return 'פריסת שעות רחבה', f"{me} ש' מול {rv.group(1)} ב{rv.group(2)}" if rv else f"{me} ש' בשבוע"
    if 'שבת' in t: return 'פתוחה בשבת', ''
    if 'סגורה ביום שישי' in t: return 'סגורה בשישי', ''
    if 'שישי' in t: return 'פתוחה בשישי', ''
    if 'אין שעות ערב' in t: return 'אין שעות ערב', 'נסגרת ' + num(r'עד (\d{1,2}:\d{2})', t)
    if 'ערבים' in t: return 'פתוחה בערבים', f"{num(r'ב-(\d)', t)} ערבים, עד {num(r'עד (\d{1,2}:\d{2})', t)}"
    if t.startswith('רק'): return 'שעות פתיחה מצומצמות', f"{num(r'([\d.]+) שעות', t).rstrip('0').rstrip('.')} ש' בשבוע"
    if 'במאגר' in t: return 'שעות לא מפורסמות', ''
    return 'שעות פתיחה רבות', f"{num(r'([\d.]+) שעות', t).rstrip('0').rstrip('.')} ש' בשבוע"


def h_survey(t, side):
    if t.startswith('נמוכה בסקר'):
        dim = num(r'ב: ([^()]+?) \(', t)
        return f'נמוכה בסקר: {dim}', num(r'\(([\d.]+),', t)
    if t.startswith('ממוצע'):
        return 'שביעות רצון ביישוב', num(r': ([\d.]+)', t)
    score = num(r': ([\d.]+)', t)
    return ('שביעות רצון גבוהה', f'{score}, מעל היעד') if side == 'S' else ('סקר מתחת ליעד', f'{score} מול 86')


def h_topics(t, side):
    label = t.split(':')[0]
    if label.startswith('אין חניון') or 'חניון' in label:
        return ('חניון קרוב', num(r'(\d+ מ\')', t)) if side == 'S' else ('אין חניון קרוב', '')
    if label.startswith('חניה נגישה'): return 'חניה נגישה', ''
    if label == 'בחירת ספקים':
        return ('14 בתי חולים של כללית', '') if side == 'S' else ('בחירת בית חולים מוגבלת', 'טופס 17')
    mine = num(r'לכללית (?:רק )?(\d+|אין)', t).replace('אין', '0')
    rest = t.split(';', 1)[1] if ';' in t else ''
    nums = re.findall(r'ל(\S+?) (\d+)', rest)
    none = re.search(r'ל(\S+?)(?: ו\S+)? אין', rest)
    if side == 'S':
        if nums: return f'{label}: יותר מ{nums[0][0]}', f'{mine} מול {nums[0][1]} ב{nums[0][0]}'
        if none: return f'{label}: ' + rest.strip(), f'{mine} מול 0'
        return label, mine
    if nums: return f'{label}: פחות מ{nums[0][0]}', f'{mine} מול {nums[0][1]} ב{nums[0][0]}'
    return f'{label}: פחות מהמתחרות', ''


def h_svcmap(t, side):
    svc = re.sub(r'\s*\(.*', '', t.split(':', 1)[1]).strip().rstrip('.')
    svc = svc.split('.')[0]
    many = [x.strip() for x in svc.split(',')]
    if side == 'S':
        if len(many) > 2: return f'{len(many)} שירותים רק לנו באזור', ', '.join(many[:2]) + '…'
        return f'{svc}: רק לנו באזור', 'אין לאף קופה עד 5 ק"מ'
    m = re.search(r'\((\S+), ([\d.]+ ק"מ)', t)
    return f'{svc} אצל המתחרה', f'{m.group(1)} {m.group(2)}' if m else ''


def h_reasons(t):
    parts = re.findall(r'([^:,]+?) \((\d+)\)', t.split(':', 1)[1])
    return ('עוזבים בגלל ' + parts[0][0].strip(), ', '.join(f'{a.strip().split("/")[0]} {b}' for a, b in parts[:2])) if parts else ('סיבות עזיבה', '')


def h_gap(t):
    if t.startswith('רק לכללית'): return 'רק לנו מרפאה ביישוב', ''
    if 'שבת' in t: return 'פתוחה בשבת', ''
    m = re.match(r'אין (מוקד|בית מרקחת|מעבדה)', t)
    if m: return f'אין {m.group(1)} כללית ביישוב'.replace('כללית כללית', 'כללית'), 'יש למתחרה'
    return first_clause(t, 5), ''


def h_balance(t, s):
    """מאזן מרפאה, או ברמת היישוב: המובילה, החלשה, וסך כל המרפאות (בלי סימני פלוס/מינוס)."""
    if 'המובילה' in t: return 'המרפאה המובילה במאזן', num(r': (.+?) \(', t)
    if 'החלשה' in t: return 'המרפאה החלשה במאזן', num(r': (.+?) \(', t)
    if 'כל מרפאות' in t:
        v = num(r': ([+\-]?\d+)', t)
        return ('מאזן היישוב חיובי', f'{v.lstrip("+")} יותר הצטרפו') if not v.startswith('-') else ('מאזן היישוב שלילי', f'{v[1:]} יותר עזבו')
    return RULES['balance_clinic'](t, s)


def h_web(t):
    if 'ותיקים' in t: return 'הרבה אזרחים ותיקים', num(r'^([\d.]+%)', t)
    if 'מדיקל סנטר' in t: return 'כללית מחזקת את הרצליה מדיקל', ''
    if 'מבטחת' in t: return f'{t.split()[0]} חזקה ביישוב', num(r'([\d.]+%)', t)
    units = num(r'([\d,]+) דירות', t) or num(r'([\d,]+) אלף דירות', t)
    if 'דירות' in t and units: return 'בנייה חדשה ביישוב', f'{units} דירות'
    if 'תעסוקה' in t: return 'אזור תעסוקה חדש', ''
    return first_clause(t), ''


def h_comp(t, side):
    if side == 'S': return 'אין מתחרה קרובה', num(r'של (.+?) בטווח', t) + ': מעל 5 ק"מ'
    if side == 'T':
        f = t.split()[0]
        return f'{f} ממש ליד', num(r'כ-(\d+) מטר', t) + " מ'"
    return 'מרפאת המתחרה רחוקה', num(r'מרפאת (.+?) הקרובה', t) + ': 3 ק"מ ויותר'


def h_count(t, side):
    if side == 'S': return 'יותר מרפאות ביישוב', f"{num(r'לכללית (\d+)', t)} מול {num(r'מול (\d+) של', t)} במכבי"
    return 'יותר מרכזים למתחרות', f"{num(r'יחד (\d+)', t)} מול {num(r'לכללית (\d+)', t)}"


RULES = {
    'hours': lambda t, s: h_hours(t),
    'survey': h_survey,
    'topics': h_topics,
    'svcmap': h_svcmap,
    'reasons': lambda t, s: h_reasons(t),
    'web': lambda t, s: h_web(t),
    'comp': h_comp,
    'count': h_count,
    # יישוב: המרפאה המובילה/החלשה ומאזן כל המרפאות
    'balance': lambda t, s: h_balance(t, s),
    # בלי סימני פלוס/מינוס (נקראים הפוך בעברית): במקום זה כמה הצטרפו וכמה עזבו
    'balance_clinic': lambda t, s: ('מאזן חיובי' if s == 'S' else 'מאזן שלילי',
                             f"{num(r'(\d+) הצטרפו', t)} הצטרפו, {num(r'(\d+) עזבו', t)} עזבו" if 'הצטרפו' in t else num(r': ([+\-]?\d+)', t).lstrip('+-')),
    'trend': lambda t, s: ('מגמה משתפרת' if s == 'S' else 'מגמה מידרדרת', ('עלה' if s == 'S' else 'ירד') + ' ב-' + num(r'ב-([\d.]+)', t) + ' מול המחצית הראשונה של השנה'),
    'churn': lambda t, s: ('עזיבה נמוכה', num(r'([\d.]+%)', t)),
    'joiners': lambda t, s: ('עמידה ביעד המצטרפים', num(r'\((\d+%)\)', t)),
    'share': lambda t, s: ('רוב התושבים בכללית', num(r'([\d.]+%)', t)) if s == 'S' else (f'קהל יעד: מבוטחי {t.split()[0]}', num(r'([\d.]+%)', t)),
    'switch': lambda t, s: ('נתח שוק עולה' if s == 'S' else 'נתח שוק יורד', num(r'([\d.]+%) ב-2023', t) + ' ← ' + num(r'([\d.]+%) ב-1\.11', t)),
    'pharm': lambda t, s: ('בית מרקחת צמוד', '') if s == 'S' else ('בית מרקחת רחוק', num(r'([\d.]+ ק"מ)', t)),
    'svc': lambda t, s: ('לקיחת דם במרפאה', '') if s == 'S' else ('אין לקיחת דם במרפאה', num(r'במרחק ([\d.]+ ק"מ)', t)),
    'urgent': lambda t, s: ('מוקד דחוף קרוב', num(r'\(([\d.]+ ק"מ)\)', t)) if s == 'S' and 'קרוב' in t else
              (('המוקד היחיד ביישוב', '') if s == 'S' else ('מוקד מתחרה ביישוב', num(r'של (\S+)', t))),
    'gap': lambda t, s: h_gap(t),
    'staff': lambda t, s: (('רפואה יועצת במרפאה', num(r'(\d+ תחומים)', t)) if 'יועצת' in t else
                           ('רפואת ילדים במרפאה', '') if 'ילדים' in t else
                           ('רפואת נשים במרפאה', '') if 'נשים' in t else
                           ('רופא משפחה יחיד', '') if 'אחד/ת' in t else
                           ('צוות רופאי משפחה רחב', num(r'^(\d+) רופאי', t) + ' רופאים')),
    'wait': lambda t, s: ('תורים ארוכים במכבי', re.sub(r'^.*?: ', '', t).split(',')[0]),
    'olim': lambda t, s: ('הרבה עולים חדשים', num(r'^([\d.]+%)', t)),
    'cluster': lambda t, s: ('אשכול חברתי-כלכלי נמוך', num(r'(\d+ מתוך 10)', t)),
    'sib': lambda t, s: ('מרפאת כללית צמודה', ''),
    'join': lambda t, s: ('סיבת הצטרפות: ' + num(r': ([^(]+?) \(', t), ''),
    'data': lambda t, s: ('חסרים נתוני מדידה', ''),
    'mushlam': lambda t, s: (None, num(r'(\d+\.\d+) ₪', t) + ' ₪ מול ' + num(r'מול (\d+\.\d+)', t)),
    'dental': lambda t, s: (None, ''),
    'local': lambda t, s: (None, ''),
}


def headline(p, side):
    """(כותרת, מספר) לנקודה; כותרת שכבר קיימת (h) נשמרת."""
    rule = RULES.get(p.get('tag'))
    try:
        h, n = rule(p['t'], side) if rule else (first_clause(p['t']), '')
    except Exception:
        h, n = first_clause(p['t']), ''
    return p.get('h') or h or first_clause(p['t']), (n or '').strip(' :')


def annotate(o):
    """מוסיף h ו-n לכל נקודה, וממיין כל רביע לפי חשיבות (w) – החשובות קודם."""
    for side in 'SWOT':
        for p in o.get(side, []):
            p['h'], n = headline(p, side)
            if n and not n.startswith(('מול', '← ')) and n not in ('″', "מ'", ' בשנה'): p['n'] = n
            elif 'n' in p: del p['n']
        o[side] = sorted(o.get(side, []), key=lambda p: -p.get('w', 1))
