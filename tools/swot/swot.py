"""מנוע ה-SWOT: הופך את נתוני המרפאה והיישוב לנקודות חוזק, חולשה, הזדמנות ואיום, עם מקור לכל נקודה."""
import json, statistics
import sources, geo, research, services

PERIODS_YEAR = 6          # 6 תקופות דו-חודשיות אחרונות = שנה
METRICS = None            # שמות מדדי סקר יהלום (נטען מהנתונים)
TARGETS = None

def item(text, src, weight=1, tag=None):
    """נקודה אחת ב-SWOT."""
    return {'t': text, 's': src, 'w': weight, 'tag': tag}

def year_sum(arr):
    return sum((arr or [])[-PERIODS_YEAR:])

# ---------- מדדי עזר ----------

def balance_year(d):
    """מצטרפים, עוזבים ומאזן בשנה האחרונה (מתוך תקופות הדשבורד)."""
    per = d['periods'][-PERIODS_YEAR:]
    j = sum(p['joined'] for p in per); l = sum(p['left'] for p in per)
    return j, l, j - l

def top_reasons(dct, n=2, controllable=None):
    """הסיבות המובילות בשנה האחרונה (בלי "כללי" שאינו סיבה)."""
    tot = sorted(((k, year_sum(v)) for k, v in (dct or {}).items() if k not in ('כללי', 'אחר')), key=lambda x: -x[1])
    if controllable: tot = [x for x in tot if controllable.get(x[0]) == 'controllable']
    return [x for x in tot if x[1] > 0][:n]

def survey_metrics(d):
    """ציוני סקר יהלום 2026 לכל מדד מול היעד: [(שם, ציון, יעד, פער)]."""
    px = (d or {}).get('px')
    if not px: return []
    out = []
    for i, m in enumerate(METRICS):
        if px[i] and px[i][0] is not None:
            out.append((m, round(px[i][0], 1), TARGETS[i], round(px[i][0] - TARGETS[i], 1)))
    return out

def staff_summary(staff):
    """ספירת צוות: רופאי משפחה, ילדים, נשים, אחיות, ומספר תחומי היועצים."""
    g = lambda *ks: sum(v for k, v in staff.items() if any(x in k for x in ks))
    fam, kids, women = g('רפואת משפחה'), g('ילדים') - g('ריפוי', 'פסיכולוגיה', 'התפתחות'), g('נשים')
    nurses = g('סיעוד')
    consult = [k for k in staff if not any(x in k for x in ('רפואת משפחה', 'סיעוד', 'מזכיר', 'עבודה סוציאלית', 'רוקח', 'פקיד'))]
    return {'fam': fam, 'kids': max(kids, 0), 'women': women, 'nurses': nurses, 'consult': consult, 'total': sum(staff.values())}

# ---------- נקודות ל-SWOT של מרפאה ----------

def s_survey(rec, out):
    ms = survey_metrics(rec['dash'])
    if not ms: return
    overall = ms[0]
    if overall[3] >= 0:
        out['S'].append(item(f'סקר יהלום 2026: {overall[1]} בכל השאלות, מעל היעד ({overall[2]})', 'סקר יהלום', 3, 'survey'))
    elif overall[3] < -1.5:
        out['W'].append(item(f'סקר יהלום 2026: {overall[1]} בכל השאלות, {abs(overall[3])} נקודות מתחת ליעד ({overall[2]})', 'סקר יהלום', 3, 'survey'))
    else:
        out['W'].append(item(f'סקר יהלום 2026: {overall[1]}, קרוב ליעד ({overall[2]}) אבל עדיין מתחתיו', 'סקר יהלום', 1, 'survey'))
    rest = ms[1:]
    bad = sorted([m for m in rest if m[3] <= -2], key=lambda m: m[3])[:3]
    # בחוזקות: שורה אחת בלבד על הסקר (הציון הכללי), בלי פירוט מדדים
    if bad: out['W'].append(item('נמוכה בסקר ב: ' + ', '.join(f'{m[0]} ({m[1]}, {m[3]} מהיעד)' for m in bad), 'סקר יהלום', 2, 'survey'))

def s_balance(rec, out, ctx):
    d = rec['dash']
    if not d or not d.get('periods'): return
    j, l, b = balance_year(d)
    ins = d.get('insured') or 0
    if b > 0: out['S'].append(item(f'מאזן חיובי בשנה האחרונה: +{b} ({j} הצטרפו, {l} עזבו)', 'דשבורד מרפאות', 3, 'balance'))
    elif b < 0: out['W'].append(item(f'מאזן שלילי בשנה האחרונה: {b} ({j} הצטרפו, {l} עזבו)', 'דשבורד מרפאות', 3, 'balance'))
    churn = d.get('_churnRate')
    if churn is not None and churn >= ctx['churn_q75']:
        out['W'].append(item(f'שיעור עזיבה גבוה: {churn:.2f}% מהמבוטחים, ברבעון העליון במחוז', 'דשבורד מרפאות', 2, 'churn'))
    elif churn is not None and churn <= ctx['churn_q25']:
        out['S'].append(item(f'שיעור עזיבה נמוך: {churn:.2f}% מהמבוטחים, ברבעון הנמוך במחוז', 'דשבורד מרפאות', 2, 'churn'))
    tr = d.get('_trendDelta')
    if tr is not None and tr <= -8: out['T'].append(item(f'המגמה מידרדרת: המאזן ירד ב-{abs(tr)} במחצית השנייה של שנת הקפיטציה לעומת הראשונה (ממוצע לקפיטציה)', 'דשבורד מרפאות', 2, 'trend'))
    if tr is not None and tr >= 8: out['S'].append(item(f'המגמה משתפרת: המאזן עלה ב-{tr} במחצית השנייה של שנת הקפיטציה לעומת הראשונה (ממוצע לקפיטציה)', 'דשבורד מרפאות', 2, 'trend'))
    lr = top_reasons(d.get('leaving_reasons'), 2, ctx['REASON_CATEGORY'])
    if lr: out['W'].append(item('סיבות עזיבה בשליטתנו בשנה האחרונה: ' + ', '.join(f'{r} ({n})' for r, n in lr), 'דשבורד מרפאות', 2, 'reasons'))
    jr = top_reasons(d.get('join_reasons'), 2)
    if jr: out['O'].append(item('למה מצטרפים אלינו (שנה אחרונה): ' + ', '.join(f'{r} ({n})' for r, n in jr) + '. כדאי להבליט את זה בשיחה', 'דשבורד מרפאות', 2, 'join'))
    t27 = d.get('target27'); jn = d.get('joiners')
    if jn and jn[1]:
        pct = round(100 * jn[0] / jn[1])
        (out['S'] if pct >= 100 else out['W']).append(item(f'מצטרפים לקפיטציה הקרובה: {jn[0]} מתוך יעד {jn[1]} ({pct}%)', 'סטטוס מצטרפים 09.12.26', 2, 'joiners'))
    if ins: out['_meta']['insured'] = ins

def s_hours(rec, out):
    h = rec['hours']
    if not h['days']:
        out['W'].append(item('אין שעות פתיחה במאגר של כללית. כדאי לעדכן, כי מבוטחים ונציגים לא יודעים מתי לבוא', 'כללית קרובה אליי', 1, 'hours')); return
    if h['eve'] >= 3: out['S'].append(item(f'פתוחה ב-{h["eve"]} ערבים בשבוע (עד {h["late"]})', 'כללית קרובה אליי', 2, 'hours'))
    elif h['eve'] == 0: out['W'].append(item(f'אין שעות ערב: נסגרת עד {h["late"]}. קשה לעובדים ולהורים', 'כללית קרובה אליי', 2, 'hours'))
    if h['sat']: out['S'].append(item('פתוחה בשבת', 'כללית קרובה אליי', 2, 'hours'))
    if h['fri']: out['S'].append(item('פתוחה ביום שישי', 'כללית קרובה אליי', 1, 'hours'))
    else: out['W'].append(item('סגורה ביום שישי', 'כללית קרובה אליי', 1, 'hours'))
    if h['weekly'] >= 55: out['S'].append(item(f'{h["weekly"]} שעות פתיחה בשבוע', 'כללית קרובה אליי', 1, 'hours'))
    elif h['weekly'] < 30: out['W'].append(item(f'רק {h["weekly"]} שעות פתיחה בשבוע', 'כללית קרובה אליי', 2, 'hours'))

def s_staff(rec, out):
    st = staff_summary(rec['staff'])
    if not rec['staff']: return
    if len(st['consult']) >= 5: out['S'].append(item(f'רפואה יועצת בתוך המרפאה: {len(st["consult"])} תחומים (' + ', '.join(st['consult'][:6]) + (' ועוד' if len(st['consult']) > 6 else '') + ')', 'ספר השירות של כללית', 2, 'staff'))
    if rec['cat'] in (101, 102, 103):
        if st['fam'] == 1: out['W'].append(item('רופא/ת משפחה אחד/ת בלבד: תלות באדם אחד, ובחופשה או במחלה אין רצף', 'ספר השירות של כללית', 2, 'staff'))
        elif st['fam'] >= 5: out['S'].append(item(f'{st["fam"]} רופאי משפחה: גמישות בתורים ובחירה ברופא', 'ספר השירות של כללית', 2, 'staff'))
        if st['kids']: out['S'].append(item(f'רפואת ילדים במרפאה ({st["kids"]})', 'ספר השירות של כללית', 1, 'staff'))
        if st['women']: out['S'].append(item(f'רפואת נשים במרפאה ({st["women"]})', 'ספר השירות של כללית', 1, 'staff'))

def s_services(rec, out):
    sv = ' '.join(rec['services'])
    sm = rec.get('svcmap') or {}
    if 'שירותי מעבדה' in sv:
        if 'lab' not in sm.get('unique', []): out['S'].append(item('לקיחת דם במרפאה', 'ספר השירות של כללית', 1, 'svc'))
    elif rec['cat'] in (101, 102, 103) and not any(m['k'] == 'lab' for m in sm.get('missing', [])):
        lab = rec['near']['clalit_lab']
        out['W'].append(item('אין לקיחת דם במרפאה' + (f' (המעבדה הקרובה במרחק {lab} ק"מ)' if lab else ''), 'ספר השירות של כללית', 1, 'svc'))
    special = [s for s in rec['services'] if any(x in s for x in ('ייעוץ הנקה', 'אקג', 'בדיקומט', 'ביקור בית', 'הולטר', 'ספירומטריה'))]
    if len(special) >= 3: out['S'].append(item('שירותים במקום: ' + ', '.join(special[:5]), 'ספר השירות של כללית', 1, 'svc'))
    ph = rec['near']['clalit_pharm']
    if ph is not None and ph <= 0.15: out['S'].append(item('בית מרקחת של כללית צמוד למרפאה', 'כללית קרובה אליי', 2, 'pharm'))
    elif ph is not None and ph > 2: out['W'].append(item(f'בית המרקחת הקרוב של כללית במרחק {ph} ק"מ', 'כללית קרובה אליי', 1, 'pharm'))
    u = rec['near']['clalit_urgent']
    if u and u[0] <= 3: out['S'].append(item(f'מוקד כללית קרוב: {u[1]} ({u[0]} ק"מ)', 'כללית קרובה אליי', 1, 'urgent'))

def _where(m):
    """איפה המתחרה מציעה את השירות: מרחק, או שם היישוב כשהמיקום ברמת יישוב (מאוחדת: התמחויות לפי יישוב)."""
    if m['approx'] or m['f'] == 'מאוחדת': return f"{m['f']} ב{m['town']}"
    return f"{m['f']}, {m['km']} ק\"מ"

def _list(xs, n=5):
    return ', '.join(xs[:n]) + (f' ועוד {len(xs) - n}' if len(xs) > n else '')

def s_service_gaps(rec, out):
    """שירותי רפואה מהותיים: מה חסר לנו ויש למתחרים קרוב (חולשה), ומה יש רק לנו באזור (חוזקה)."""
    sm = rec.get('svcmap')
    if not sm: return
    labels = {k: lbl for k, lbl, _ in services.TAX}
    if sm['unique']:
        out['S'].append(item('שירות שיש רק לנו באזור (לאף קופה אחרת אין בטווח 5 ק"מ): ' + ', '.join(labels[k] for k in sm['unique']) + '. זה טיעון מרכזי בשיחת גיוס', 'השוואת שירותים: כללית מול מכבי, מאוחדת ולאומית', 3, 'svcmap'))
    none = [m for m in sm['missing'] if m['none']]
    far = [m for m in sm['missing'] if not m['none']]
    if none:
        out['W'].append(item('חסר לנו באזור ויש למתחרים: ' + _list([f"{m['label']} ({_where(m)})" for m in none]) + '. אין לכללית את השירות בטווח 5 ק"מ', 'השוואת שירותים: כללית מול מכבי, מאוחדת ולאומית', 3, 'svcmap'))
    if far:
        out['W'].append(item('אין במרפאה, והמתחרים מציעים קרוב יותר: ' + _list([f"{m['label']} ({_where(m)}; אצלנו {m['alt'][0]} ק\"מ, {m['alt'][1].strip()})" for m in far], 4), 'השוואת שירותים: כללית מול מכבי, מאוחדת ולאומית', 2, 'svcmap'))

def s_competition(rec, out, town):
    """מתחרים קרובים: איום כשהם צמודים, הזדמנות כשהם רחוקים."""
    near_all = []
    for f in ('מכבי', 'מאוחדת', 'לאומית'):
        n = rec['near'][f]
        if n: near_all.append((f, n[0]))
    close = [(f, x) for f, x in near_all if x['km'] <= 0.6 and x['prec'] in ('house', 'street', 'geo')]
    for f, x in close:
        out['T'].append(item(f'{f} ממש ליד: {x["name"]} ({x["addr"] + ", " if x.get("addr") else ""}כ-{int(x["km"] * 1000)} מטר)', f'מיפוי {f}', 3, 'comp'))
    far = [f for f, x in near_all if x['km'] >= 3 and not rec['near'].get(f + '_town')]
    nothing = [f for f in ('מכבי', 'מאוחדת', 'לאומית') if not rec['near'].get(f + '_town') and (not rec['near'][f] or rec['near'][f][0]['km'] >= 5)]
    if nothing: out['S'].append(item('אין מרפאה של ' + ', '.join(nothing) + ' בטווח 5 ק"מ', 'מיפוי הקופות', 3, 'comp'))
    elif far: out['O'].append(item('מרפאת ' + ', '.join(far) + ' הקרובה במרחק 3 ק"מ ויותר: מבוטחים שלהן ירוויחו מרופא קרוב', 'מיפוי הקופות', 2, 'comp'))
    sib = rec['near']['clalit_primary']
    if sib and sib[0][1] <= 0.4: out['O'].append(item(f'מרפאת כללית נוספת צמודה ({sib[0][0]}, {sib[0][1]} ק"מ): אפשר לאזן עומסים ולהציע תור מוקדם יותר באחת מהן', 'כללית קרובה אליי', 1, 'sib'))

def town_items(town, tctx):
    """נקודות ברמת היישוב שנכנסות לכל מרפאה בו."""
    out = {'S': [], 'W': [], 'O': [], 'T': []}
    m = tctx['market'].get(town)
    if m:
        pop, cl, mac, meu, leu = m
        if cl >= 60: out['S'].append(item(f'כללית מבטחת {cl}% מתושבי היישוב', 'ביטוח לאומי 1.11.2026', 2, 'share'))
        rivals = sorted([('מכבי', mac), ('מאוחדת', meu), ('לאומית', leu)], key=lambda x: -x[1])
        top = rivals[0]
        if top[1] >= 20: out['O'].append(item(f'{top[0]} מבטחת {top[1]}% מהתושבים (כ-{round(pop * top[1] / 100):,} איש): קהל היעד העיקרי לגיוס', 'ביטוח לאומי 1.11.2026', 2, 'share'))
    sw = tctx['switch'].get(town)
    if sw:
        # מגמה: 2023 ו-2025 מלוח 33, ונקודה עדכנית מנתוני 1.11.2026 (אם יש ליישוב). הכיוון נקבע לפי הנקודה האחרונה מול 2023
        a, b, dn, gainer = sw
        c = m[1] if m else None
        last = c if c is not None else b
        path = f'{a}% ב-2023, {b}% ב-2025' + (f' ו-{c}% ב-1.11.2026' if c is not None else '')
        src = 'ביטוח לאומי, לוח 33' + (' ו-1.11.2026' if c is not None else '')
        if last < a: out['T'].append(item(f'נתח כללית נמוך משהיה ב-2023: {path}' + (f'; מי שהרוויחה 2023–2025: {gainer}' if gainer else ''), src, 3, 'switch'))
        elif last > a: out['S'].append(item(f'נתח כללית גבוה משהיה ב-2023: {path}', src, 2, 'switch'))
    u = tctx['unified'].get(town)
    if u:
        mw = [w for w in tctx['mac_wait'].get(town, []) if w[1] >= 90]
        if mw: out['O'].append(item('במכבי ביישוב מחכים הרבה: ' + ', '.join(f'{w[0]} {int(w[1])} יום' for w in mw[:3]), 'מיפוי מכבי 10.12', 2, 'wait'))
        rv_u = {'מכבי': u['maccabi']['u'], 'מאוחדת': u['meuhedet']['u'], 'לאומית': u['leumit']['u']}
        if u['clalit']['u'] and not any(rv_u.values()): out['S'].append(item('המוקד היחיד לרפואה דחופה ביישוב הוא של כללית', 'מיפוי הקופות', 2, 'urgent'))
        elif not u['clalit']['u'] and any(rv_u.values()): out['T'].append(item('ביישוב יש מוקד של ' + ', '.join(k for k, v in rv_u.items() if v) + ' ואין מוקד של כללית', 'מיפוי הקופות', 2, 'urgent'))
    if u:
        for g in u.get('gaps', [])[:3]:
            out['S' if g.startswith('יתרון') else 'W'].append(item(g.split(': ', 1)[-1], 'מיפוי הקופות 11.12', 2, 'gap'))
    ol = tctx['olim'].get(town)
    if ol and ol.get('pct10') and ol['pct10'] >= 8: out['O'].append(item(f'{ol["pct10"]}% מהתושבים עלו בעשור האחרון ({ol["new10"]:,} עולים): כדאי שירות וחומרים בשפות שלהם', 'משרד העלייה + הלמ"ס', 1, 'olim'))
    cl = tctx['cluster'].get(town)
    if cl is not None and cl <= 3: out['O'].append(item(f'אשכול חברתי-כלכלי {cl} מתוך 10: ביטוח משלים זול יותר ופטורים הם טיעון חזק', 'הלמ"ס', 1, 'cluster'))
    for typ, text, key in research.TOWN.get(town, []):
        out[typ].append(item(text, research.SRC[key][0], 2, 'web'))
    return out

def merge(a, b):
    for k in ('S', 'W', 'O', 'T'): a[k] += b[k]

def clinic_swot(rec, tctx, ctx):
    out = {'S': [], 'W': [], 'O': [], 'T': [], '_meta': {}}
    s_survey(rec, out); s_balance(rec, out, ctx); s_hours(rec, out); s_staff(rec, out); s_services(rec, out); s_service_gaps(rec, out); s_competition(rec, out, rec['town'])
    if not rec['dash'] and rec['cat'] in (501, 502):
        out['W'].append(item('אין למרכז נתוני סקר ומאזן נפרדים בדשבורד, ולכן קשה למדוד אותו ולשפר', 'דשבורד מרפאות', 1, 'data'))
    merge(out, town_items(rec['town'], tctx))
    for k in ('S', 'W', 'O', 'T'): out[k].sort(key=lambda x: -x['w'])
    return out

# ---------- הקשר משותף ----------

def build_context():
    global METRICS, TARGETS
    D = sources.dashboard(); mac, meu, leu = sources.competitors(); U = sources.unified()
    METRICS, TARGETS = D['PXC']['metrics'], D['PXC']['targets']
    T = geo.TownIndex(list(U))
    churns = sorted(c['_churnRate'] for c in D['CLINICS'] if c.get('_churnRate') is not None)
    q = lambda p: churns[int(p * (len(churns) - 1))]
    mac_wait = {}
    for w in mac['wait_city']:
        t = T(w['city'])
        if t: mac_wait.setdefault(t, []).append((w['specialty'], w['median_days']))
    for t in mac_wait: mac_wait[t].sort(key=lambda x: -x[1])
    tctx = {'market': {T(k): v for k, v in D['BTL_FUNDS'].items() if T(k)},
            'switch': {T(r[0]): r[1:] for r in D['SWITCHING']['rows'] if T(r[0])},
            'unified': U, 'mac_wait': mac_wait,
            'olim': {T(k): v for k, v in D['OLIM'].items() if T(k)},
            'cluster': {T(k): v for k, v in D['CBS_SOCIO_CLUSTER'].items() if T(k)}}
    ctx = {'churn_q75': q(0.75), 'churn_q25': q(0.25), 'REASON_CATEGORY': D['REASON_CATEGORY']}
    return tctx, ctx
