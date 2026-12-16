"""הרכבת רשומה לכל מרפאה בהיקף (ראשוניות, כפריות, משולבות, מרכזי בריאות הילד והאישה) מכל המקורות."""
import geocode, pins
import json, collections
import sources, geo, services

SCOPE_CATS = {101: 'מרפאה כפרית', 102: 'מרפאה ראשונית', 103: 'מרפאה משולבת', 501: 'מרכז בריאות הילד', 502: 'מרכז בריאות האישה'}
DAYS = 'אבגדהוש'

def hours_summary(h):
    """סיכום שעות: ימי פתיחה, ערבים (אחרי 18:00), שישי, שבת ושעות שבועיות."""
    h = h or []
    eve = [d[0] for d in h if d[0] < 5 and any(x >= 1080 for x in d[2::2])]
    weekly = sum(sum(d[i + 1] - d[i] for i in range(1, len(d) - 1, 2)) for d in h) / 60
    late = max((x for d in h if d[0] < 5 for x in d[2::2]), default=0)
    early = min((d[1] for d in h if len(d) > 1), default=None)
    fmt = lambda m: f'{m // 60:02d}:{m % 60:02d}'
    text = ' | '.join(f"{DAYS[d[0]]}' " + ', '.join(f'{fmt(d[i])}-{fmt(d[i + 1])}' for i in range(1, len(d) - 1, 2)) for d in h)
    return {'days': len(h), 'eve': len(eve), 'fri': any(d[0] == 5 for d in h), 'sat': any(d[0] == 6 for d in h),
            'weekly': round(weekly, 1), 'late': fmt(late) if late else None, 'early': fmt(early) if early else None, 'text': text}

# סוגי נקודות של המתחרות. threat=True: מרכז/מרפאה של הקופה (ראשונית או יועצת) – רק אלה נחשבים איום
MAC_DOCS = {'משפחה, פנימית וכללית': 'רופא/ת משפחה עצמאי/ת', 'רפואת ילדים': 'רופא/ת ילדים עצמאי/ת', 'נשים - גינקולוגיה': 'רופא/ת נשים עצמאי/ת'}

def _pt(L, f, kind, threat, name, town, addr, extra=None):
    """נקודת מתחרה אחת, עם מיקום ודיוק המיקום."""
    pin = pins.find(f, name, addr, town)        # סיכה מדויקת מגוגל מפות קודמת לכל השאר
    if pin: return {'f': f, 'kind': kind, 'threat': threat, 'name': name, 'town': town, 'addr': addr, 'p': pin, 'prec': 'geo', **(extra or {})}
    loc = L.locate(town, addr)
    if not loc: return None
    # בדיקת שפיות: נקודה רחוקה מדי ממרכז היישוב כנראה שויכה לרחוב באותו שם במקום אחר – חוזרים למרכז היישוב
    c = L.G['center'].get(town)
    if c and loc[1] != 'town' and geo.km(loc[0], c) > (6 if town in BIG else 2.5):
        loc = (c, 'town')
    # מקום בלי כתובת מדויקת: נקודת ציון מ-OpenStreetMap (מטמון), אם נמצאה ליד היישוב
    if loc[1] == 'town':
        g = geocode.lookup(name, addr, town)
        if g: loc = ([g[0], g[1]], 'geo')
        elif c: NEED.append((name, addr, town, c, 6 if town in BIG else 3))
    return {'f': f, 'kind': kind, 'threat': threat, 'name': name, 'town': town, 'addr': addr, 'p': loc[0], 'prec': loc[1], **(extra or {})}

def _loc(L, town, addr, name):
    """מיקום שירות של מתחרה (בלי לרשום לבקשות איתור): כתובת, נקודת ציון מהמטמון, או מרכז היישוב."""
    loc = L.locate(town, addr)
    if not loc: return None
    c = L.G['center'].get(town)
    if c and loc[1] != 'town' and geo.km(loc[0], c) > (6 if town in BIG else 2.5): loc = (c, 'town')
    if loc[1] == 'town':
        g = geocode.lookup(name, addr, town)
        if g: loc = ([g[0], g[1]], 'geo')
    return loc

def competitor_points(L, T, mac, meu, leu):
    """כל נקודות השירות של המתחרות שיש להן כתובת: מכבי – מרכזים, רופאים עצמאיים, מוקדים ובתי מרקחת;
    מאוחדת – מרפאות, טיפות חלב, מעבדות ובתי מרקחת; לאומית – מרכזים, מוקדים ובתי מרקחת."""
    pts = []
    docs = {}
    for x in mac['services']:
        t = T(x['city']) if isinstance(x['city'], str) else None
        if not t: continue
        ch, sv = x['chapter'], x['service']
        if ch == 'מרכזים רפואיים': pts.append(_pt(L, 'מכבי', 'מרכז רפואי', True, x['name'], t, x['address']))
        elif ch == 'מוקדי רפואה דחופה': pts.append(_pt(L, 'מכבי', 'מוקד רפואה דחופה', False, x['name'], t, x['address']))
        elif ch == 'בתי מרקחת': pts.append(_pt(L, 'מכבי', 'בית מרקחת', False, x['name'], t, x['address']))
        elif ch == 'רופאים' and sv in MAC_DOCS:
            # רופאים עצמאיים באותה כתובת = מרפאה אחת עם כמה תחומים
            k = (t, x['address']); d = docs.setdefault(k, {'names': [], 'kinds': set()})
            d['names'].append(x['name']); d['kinds'].add(MAC_DOCS[sv])
    for (t, addr), d in docs.items():
        kind = 'רופאים עצמאיים' if len(d['kinds']) > 1 or len(d['names']) > 1 else next(iter(d['kinds']))
        label = ', '.join(sorted(d['names'])[:2]) + (f" ועוד {len(d['names']) - 2}" if len(d['names']) > 2 else '')
        pts.append(_pt(L, 'מכבי', kind, False, label, t, addr, {'specs': sorted(d['kinds'])}))
    for st in meu['s']:
        t = st['n']
        for c in st.get('cl', []):
            tipa = 'טיפת חלב' in c[0]
            pts.append(_pt(L, 'מאוחדת', 'טיפת חלב' if tipa else 'מרפאה', not tipa, c[0], t, c[1]))
        seen = set()
        for lb in st.get('lb', []):
            if lb[1] in seen: continue
            seen.add(lb[1]); pts.append(_pt(L, 'מאוחדת', 'מעבדה', False, 'מעבדה – ' + lb[1], t, lb[1]))
        ph = st.get('ph')
        if ph and len(ph) > 2 and ph[2]:
            for street in str(ph[2]).split(';'):
                pts.append(_pt(L, 'מאוחדת', 'בית מרקחת', False, 'בית מרקחת – ' + street.strip(), t, street.strip()))
    for c in leu['centers']:
        t = T(c['c'])
        if t: pts.append(_pt(L, 'לאומית', 'מרכז', True, c['n'], t, c['a'].split(' (')[0], {'h': c.get('h')}))
    for c in leu['urgent']:
        t = T(c['c'])
        if t: pts.append(_pt(L, 'לאומית', 'מוקד רפואה דחופה', False, c['n'], t, c['a']))
    for ph in leu['pharmacies']:
        t = T(ph[0])
        if t: pts.append(_pt(L, 'לאומית', 'בית מרקחת', False, ph[1], t, ''))
    return [p for p in pts if p]

NEED = []
LAST_COMP = []   # נקודות המתחרים מההרצה האחרונה (לשימוש המעבר השני)
CENTERS = {}    # נקודות שעדיין לא נשאלו ב-Nominatim
BIG = set()   # ערים גדולות (20 אלף תושבים ומעלה) – בהן מיקום לפי מרכז העיר לא מספיק מדויק

HUGE = set()  # ערים של 50 אלף תושבים ומעלה – שם נקודה בלי מיקום לא מקבלת מרחק משוער

def located(x):
    """האם אפשר לחשב מרחק: בית/רחוב/נקודת ציון מ-OSM, או מרכז היישוב כשהיישוב קטן מ-50 אלף (מסומן כמשוער)."""
    return x['prec'] != 'town' or x['town'] not in HUGE

def slim(x):
    """השדות שעוברים לאפליקציה."""
    return {'kind': x['kind'], 'name': x['name'], 'addr': x['addr'], 'town': x['town'], 'km': x['km'], 'prec': x['prec'] if x['prec'] != 'town' else 'village', 'threat': x['threat']}

def nearest(p, pts, k=3, pred=lambda x: True):
    """k הנקודות הקרובות ביותר, עם מרחק."""
    return sorted(({**x, 'km': round(geo.km(p, x['p']), 2)} for x in pts if pred(x)), key=lambda x: x['km'])[:k]

def build():
    S, D = sources.shush(), sources.dashboard()
    mac, meu, leu = sources.competitors()
    towns183 = [r['name'] for r in leu['localities']]
    T, L = geo.TownIndex(towns183), geo.Locator(S['GEO'])
    C = S['CLALIT']; F = ['code', 'name', 'cat', 'town', 'addr', 'lat', 'lon', 'phone', 'hours', 'svc', 'acc']
    units = [dict(zip(F, u)) for u in C['u']]
    for u in units:
        u['dtown'] = T(u['town'])
        if u['code'] in sources.HOURS_PATCH: u['hours'] = sources.HOURS_PATCH[u['code']]
    BIG.update(t for t, v in ((T(k) or k, v) for k, v in D['BTL_FUNDS'].items()) if v[0] >= 20000)
    HUGE.update(t for t, v in ((T(k) or k, v) for k, v in D['BTL_FUNDS'].items()) if v[0] >= 50000)
    comp = competitor_points(L, T, mac, meu, leu)
    LAST_COMP[:] = comp; CENTERS.update(S['GEO']['center'])
    dash_by_dd = {}
    for c in D['CLINICS']:
        pg = D['CLALIT_PAGES'].get(str(c['code']))
        if pg and pg.get('dd'): dash_by_dd[int(pg['dd'])] = c
    svc_names = {int(k): v for k, v in (C['svc'].items() if isinstance(C['svc'], dict) else C['svc'])}
    sel = [u for u in units if u['cat'] in SCOPE_CATS and u['dtown']]
    clalit_pts = [u for u in units if u['dtown'] and u['lat']]
    # השוואת שירותים: מה יש בכל יחידת כללית ומה יש למתחרות בכל מקום
    units_keys = [(x, services.clalit_keys(x, S['CLALIT_STAFF'].get(str(x['code'])) or {}, S['CLINIC_SERVICES'].get(str(x['code'])) or []), [x['lat'], x['lon']]) for x in clalit_pts]
    units_keys = [t for t in units_keys if t[1]]
    comp_svc = services.competitor_service_points(L, T, mac, meu, leu, comp, lambda t, a, n: _loc(L, t, a, n))
    out = []
    for u in sel:
        p = [u['lat'], u['lon']]
        d = dash_by_dd.get(u['code'])
        rec = {'code': u['code'], 'name': u['name'], 'type': SCOPE_CATS[u['cat']], 'cat': u['cat'], 'town': u['dtown'], 'addr': u['addr'], 'phone': u['phone'], 'p': p,
               'hours': hours_summary(u['hours']), 'svc': [svc_names.get(s, s) for s in (u['svc'] or [])], 'acc': u['acc'],
               'staff': S['CLALIT_STAFF'].get(str(u['code'])) or {}, 'services': S['CLINIC_SERVICES'].get(str(u['code'])) or [],
               'doctors': S['CLALIT_DOCTORS'].get(str(u['code'])) or [], 'survey': S['CLALIT_SURVEY']['scores'].get(str(u['code'])),
               'dash': None}
        if d:
            px = D['PXC']['byCode'].get(str(d['code']))
            rec['dash'] = {k: d.get(k) for k in ('code', 'name', 'region', 'manager', 'sector', 'insured', 'target_joined', 'latest_balance', 'net_balance', 'periods', 'leaving_reasons', 'leaving_sub', 'join_n', 'join_doc', 'join_reasons', 'join_ages', '_churnRate', '_targetPct', '_trendDelta', '_attentionRank', '_leadingRank', '_rankOverall', '_pxPercentile')}
            rec['dash']['px'] = px
            rec['dash']['joiners'] = D['JOINERS']['byCode'].get(str(d['code']))
            rec['dash']['target27'] = D['TARGETS_2027']['byCode'].get(str(d['code']))
        # סביבה: כללית ומתחרות
        same = lambda x: x['code'] != u['code']
        rec['near'] = {
            'clalit_primary': [(x['name'], round(geo.km(p, [x['lat'], x['lon']]), 2)) for x in sorted((x for x in clalit_pts if x['cat'] in (101, 102, 103) and same(x)), key=lambda x: geo.km(p, [x['lat'], x['lon']]))[:2]],
            'clalit_pharm': min((round(geo.km(p, [x['lat'], x['lon']]), 2) for x in clalit_pts if x['cat'] == 401), default=None),
            'clalit_urgent': min(((round(geo.km(p, [x['lat'], x['lon']]), 1), x['name']) for x in clalit_pts if x['cat'] == 303), default=None),
            'clalit_lab': min((round(geo.km(p, [x['lat'], x['lon']]), 2) for x in clalit_pts if x['cat'] == 9), default=None),
        }
        for f in ('מכבי', 'מאוחדת', 'לאומית'):
            ok = lambda x, f=f: x['f'] == f and located(x)
            nn = nearest(p, comp, 2, lambda x, ok=ok: ok(x) and x['threat'])
            rec['near'][f] = [slim(x) for x in nn]
            # הקרובה ביותר מכל סוג שירות (מרכז, רופא עצמאי, טיפת חלב, מוקד, בית מרקחת...)
            kinds = {}
            for x in nearest(p, comp, 400, ok):
                kinds.setdefault(x['kind'], x)
            rec['near'][f + '_all'] = sorted((slim(x) for x in kinds.values()), key=lambda x: x['km'])
            rec['near'][f + '_town'] = [{'name': x['name'], 'addr': x['addr'], 'kind': x['kind']} for x in comp if x['f'] == f and not located(x) and x['town'] == u['dtown']]
            rec['near'][f + '_1km'] = sum(1 for x in comp if ok(x) and x['threat'] and geo.km(p, x['p']) <= 1)
        rec['svcmap'] = services.compare(rec, units_keys, comp_svc, HUGE)
        out.append(rec)
    return out, comp

if __name__ == '__main__':
    out, comp = build()
    json.dump(out, open('/home/claude/swot/clinics.json', 'w', encoding='utf8'), ensure_ascii=False)
    print(len(out), 'מרפאות;', collections.Counter(r['type'] for r in out), 'עם דשבורד:', sum(1 for r in out if r['dash']), 'עם סקר:', sum(1 for r in out if r['survey']))
    print('נקודות מתחרים', collections.Counter(x['f'] + ':' + x['prec'] for x in comp))
    nod = [r['name'] for r in out if not r['dash'] and r['cat'] in (101, 102, 103)]
    print('ראשוניות בלי דשבורד', len(nod), nod[:40])
