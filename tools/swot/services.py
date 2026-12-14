"""השוואת שירותי רפואה מהותיים: מה יש במרפאה, מה יש לכללית בסביבה ומה יש למתחרות בסביבה.
מזה נגזרות שתי נקודות SWOT: שירותים שחסרים לנו ויש למתחרים קרוב (חולשה),
ושירותים שיש לנו ואין לאף קופה אחרת באזור (חוזקה)."""
import re
import geo

R_AREA = 5.0      # רדיוס "האזור" בק"מ
HERE_KM = 0.2     # יחידת כללית בטווח הזה נחשבת "באותה מרפאה" (מכון באותו בניין)
CLOSER_KM = 3.0   # מתחרה קרוב יותר מהחלופה של כללית בלפחות כך = חולשה
# במרכזי בריאות הילד והאישה משווים רק את התחומים הרלוונטיים להם
FOCUS = {501: {'kids', 'tipat', 'dev', 'hear', 'diet', 'mental', 'lab'}, 502: {'women', 'preg', 'us', 'diet', 'mental', 'lab'}}

# טקסונומיה: מפתח, שם לתצוגה, ומילות זיהוי לכל מקור.
#   cs = מפתחות צוות/שירותים בכללית, cc = קטגוריות יחידה בכללית, mac = שירותי מכבי,
#   meu = התמחויות/מכונים במאוחדת, leu = שירותי מרכזי לאומית
TAX = [
    ('kids', 'רפואת ילדים', {'cs': ['=ילדים'], 'cc': [501], 'mac': ['=רפואת ילדים'], 'meu': ['=ילדים'], 'leu': ['מרכז בריאות הילד']}),
    ('women', 'רפואת נשים', {'cs': ['=נשים', 'נשים -'], 'cc': [502], 'mac': ['=נשים - גינקולוגיה'], 'meu': ['=נשים'], 'leu': ['מרכז בריאות האשה']}),
    ('preg', 'מעקב הריון', {'cs': ['מעקב הריון', 'הריון בליווי'], 'mac': ['ליווי הריון'], 'meu': ['ליווי הריון'], 'leu': ['מעקב הריון']}),
    ('tipat', 'טיפת חלב', {'cs': ['טיפת חלב'], 'cc': [916], 'mac': ['טיפת חלב'], 'meu': ['טיפת חלב'], 'leu': ['תחנה לבריאות המשפחה']}),
    ('lab', 'לקיחת דם', {'cs': ['=שירותי מעבדה'], 'cc': [9], 'mac': ['=שירותי מעבדה'], 'meu': ['@lab'], 'leu': ['מעבדה', 'דיגום']}),
    ('ortho', 'אורתופדיה', {'cs': ['=אורתופדיה', 'אורתופדיה/'], 'mac': ['=כירורגיה אורתופדית'], 'meu': ['=אורתו'], 'name': ['אורתופדיה']}),
    ('derm', 'עור', {'cs': ['=עור'], 'mac': ['=עור ומין'], 'meu': ['=עור'], 'name': ['עור']}),
    ('eyes', 'עיניים', {'cs': ['=עיניים'], 'mac': ['=עיניים'], 'meu': ['עיניים'], 'name': ['עיניים']}),
    ('ent', 'אף אוזן גרון', {'cs': ['=אף אוזן גרון'], 'mac': ['=אף אוזן וגרון'], 'meu': ['=אא"ג'], 'name': ['אף אוזן גרון']}),
    ('cardio', 'קרדיולוגיה', {'cs': ['=קרדיולוגיה'], 'cc': [205], 'mac': ['=קרדיולוגיה', 'לב (קרדיולוגיה)'], 'meu': ['=קרדיו', 'מכון לב'], 'name': ['קרדיולוגיה', 'מכון הלב']}),
    ('endo', 'אנדוקרינולוגיה וסוכרת', {'cs': ['=אנדוקרינולוגיה', '=סוכרת'], 'mac': ['=אנדוקרינולוגיה', 'סוכרת'], 'meu': ['=אנדו', '=סוכרת', 'מרפאת סוכרת'], 'leu': ['מרפאת סוכרת'], 'name': ['סוכרת', 'אנדוקרינולוגיה']}),
    ('neuro', 'נוירולוגיה', {'cs': ['=נוירולוגיה'], 'mac': ['=נוירולוגיה'], 'meu': ['=נוירו'], 'name': ['נוירולוגיה']}),
    ('surg', 'כירורגיה', {'cs': ['=כירורגיה'], 'mac': ['=כירורגיה כללית'], 'meu': ['=כירורגיה'], 'name': ['כירורגיה']}),
    ('uro', 'אורולוגיה', {'cs': ['=אורולוגיה'], 'mac': ['=אורולוגיה'], 'meu': ['=אורולוגיה'], 'name': ['אורולוגיה']}),
    ('gastro', 'גסטרו', {'cs': ['=גסטרואנטרולוגיה'], 'mac': ['=גסטרואנטרולוגיה'], 'meu': ['=גסטרו', 'מכוני גסטרו'], 'name': ['גסטרו', 'גאסטרו', 'גסטרואנטו']}),
    ('mental', 'בריאות הנפש', {'cs': ['פסיכיאטריה', 'פסיכולוגיה', 'ייעוץ בריאות הנפש'], 'cc': [503], 'mac': ['פסיכיאטריה', 'בריאות הנפש', 'טיפול פסיכולוגי'], 'meu': ['פסיכיאטריה', 'בריאות הנפש', 'פסיכולוג'], 'leu': ['בריאות הנפש']}),
    ('diet', 'דיאטנית', {'cs': ['תזונה קלינית'], 'mac': ['תזונה'], 'meu': ['דיאטה'], 'leu': []}),
    ('physio', 'פיזיותרפיה', {'cs': ['פיזיותרפיה'], 'cc': [203], 'mac': ['=פיזיותרפיה'], 'meu': ['פיזיותרפיה'], 'leu': ['פיזיותרפיה']}),
    ('dev', 'התפתחות הילד', {'cs': ['התפתחות הילד', 'ריפוי בדיבור ילדים', 'ריפוי בעיסוק ילדים'], 'cc': [212], 'mac': ['התפתחות הילד', 'טיפול בדיבור'], 'meu': ['התפתחות הילד', 'התפת.הילד', 'קלינאות תקשורת', 'מכוני דיבור'], 'leu': ['התפתחות הילד']}),
    ('xray', 'רנטגן', {'cs': ['צילום רנטגן'], 'cc': [202], 'mac': ['=רנטגן'], 'meu': ['מכון רנטגן'], 'leu': ['רנטגן']}),
    ('us', 'אולטרסאונד', {'cs': ['אולטרסאונד'], 'cc': [202], 'name': ['אולטר'], 'mac': ['אולטרסאונד'], 'meu': ['אולטראסאונד', 'אולטרסאונד'], 'leu': ['אולטרסאונד']}),
    ('hear', 'שמיעה', {'cc': [208], 'mac': ['=שמיעה', 'שמיעה ודיבור'], 'meu': ['מכוני שמיעה', 'דיבור/שמיעה']}),
]
LABEL = {k: lbl for k, lbl, _ in TAX}
ORDER = {k: i for i, (k, _, _) in enumerate(TAX)}

def _hit(text, pats):
    """התאמה: '=x' = שוויון מלא, אחרת מחרוזת חלקית."""
    t = (text or '').strip()
    return any((t == p[1:]) if p.startswith('=') else (p in t) for p in pats)

def keys_for(texts, src):
    """מפתחות הטקסונומיה שמופיעים ברשימת טקסטים של מקור מסוים."""
    return {k for k, _, m in TAX if m.get(src) and any(_hit(x, m[src]) for x in texts)}

# ---------- כללית ----------

def clalit_keys(u, staff, services):
    """השירותים של יחידת כללית אחת: צוות, שירותים, סוג היחידה ושם היחידה (מרכזי מומחים)."""
    ks = keys_for(list(staff) + list(services), 'cs')
    ks |= {k for k, _, m in TAX if u['cat'] in m.get('cc', [])}
    if u['cat'] in (104, 207, 301, 35):   # מרפאה יועצת / יחידה במרפאה: התחום מופיע בשם
        ks |= {k for k, _, m in TAX if any(n in (u['name'] or '') for n in m.get('name', []))}
    if 'women' in ks: ks.add('preg')   # רופא/ת נשים בכללית עושה גם מעקב הריון
    return ks

# ---------- מתחרות ----------

def _meu_tokens(st):
    """התמחויות ומכונים של מאוחדת ביישוב, בלי מספרים וסוגריים."""
    toks = [re.sub(r'[\d()+]', '', t).strip() for t in (st.get('ds') or '').split(',')]
    toks += [t.split('#')[0].strip() for t in (st.get('id') or '').split(',')]
    if st.get('nu'): toks += [re.sub(r'\s*\d.*$', '', t).strip() for t in str(st['nu'][1]).split('/')]
    return [t for t in toks if t]

def competitor_service_points(L, T, mac, meu, leu, comp, locate):
    """נקודות שירות של המתחרות: (מפתח, קופה, נקודה, יישוב, דיוק).
    מכבי – לפי כתובת כל שירות; מאוחדת – ההתמחויות ביישוב משויכות למרפאות מאוחדת ביישוב;
    לאומית – שירותי כל מרכז במיקום המרכז."""
    out = []
    for x in mac['services']:
        t = T(x['city']) if isinstance(x['city'], str) else None
        if not t: continue
        ks = keys_for([x['service'] or ''], 'mac')
        if not ks: continue
        p = locate(t, x['address'] or '', x['name'])
        if p:
            for k in ks: out.append((k, 'מכבי', p[0], t, p[1]))
    by_town = {}
    for c in comp:
        by_town.setdefault((c['f'], c['town']), []).append(c)
    for st in meu['s']:
        t = st['n']
        toks = _meu_tokens(st)
        ks = keys_for(toks, 'meu')
        clinics = [c for c in by_town.get(('מאוחדת', t), []) if c['kind'] == 'מרפאה']
        if st.get('lb'): ks.add('lab')
        if any(c['kind'] == 'טיפת חלב' for c in by_town.get(('מאוחדת', t), [])): ks.add('tipat')
        if not ks: continue
        anchors = clinics or by_town.get(('מאוחדת', t), [])
        if not anchors:
            c = L.G['center'].get(t)
            anchors = [{'p': c, 'prec': 'town'}] if c else []
        for k in ks:
            if k == 'tipat':
                src = [c for c in by_town.get(('מאוחדת', t), []) if c['kind'] == 'טיפת חלב']
            elif k == 'lab':
                src = [c for c in by_town.get(('מאוחדת', t), []) if c['kind'] == 'מעבדה'] or anchors
            else:
                src = anchors
            for a in src: out.append((k, 'מאוחדת', a['p'], t, a['prec']))
    centers = {c['name']: c for c in comp if c['f'] == 'לאומית' and c['kind'] == 'מרכז'}
    for c in leu['centers']:
        pt = centers.get(c['n'])
        if not pt: continue
        for k in keys_for(c.get('s') or [], 'leu'):
            out.append((k, 'לאומית', pt['p'], pt['town'], pt['prec']))
    return out

# ---------- השוואה למרפאה ----------

def compare(rec, units_keys, comp_svc, huge):
    """מחזיר {'here', 'unique', 'missing'} למרפאה אחת.
    missing: שירותים שאין במרפאה, שמתחרה מציעה בטווח 5 ק"מ, וכללית לא מציעה קרוב יותר (פחות 1 ק"מ)."""
    p = rec['p']
    here, alt = set(), {}
    for u, ks, up in units_keys:
        d = geo.km(p, up)
        if d <= HERE_KM: here |= ks
        for k in ks:
            if k not in alt or d < alt[k][0]: alt[k] = (round(d, 1), u['name'])
    best = {}
    for k, f, cp, town, prec in comp_svc:
        if prec == 'town' and town in huge: continue      # מיקום משוער בעיר גדולה – לא מודדים מרחק
        d = geo.km(p, cp)
        if d > R_AREA: continue
        b = best.setdefault(k, {})
        if f not in b or d < b[f][0]: b[f] = (round(d, 1), town, prec)
    unique = sorted((k for k in here if k not in best), key=ORDER.get)
    missing = []
    focus = FOCUS.get(rec['cat'])
    for k in sorted(best, key=ORDER.get):
        if k in here or (focus and k not in focus): continue
        f, (d, town, prec) = min(best[k].items(), key=lambda x: x[1][0])
        a = alt.get(k)
        if a and a[0] <= R_AREA and a[0] < d + CLOSER_KM: continue   # לכללית יש חלופה באזור, לא רחוקה בהרבה
        missing.append({'none': not a or a[0] > R_AREA, 'k': k, 'label': LABEL[k], 'funds': sorted(best[k]), 'f': f, 'km': d, 'town': town,
                        'approx': prec == 'town', 'alt': list(a) if a and a[0] <= 15 else None})
    return {'here': sorted(here, key=ORDER.get), 'unique': unique, 'missing': missing}
