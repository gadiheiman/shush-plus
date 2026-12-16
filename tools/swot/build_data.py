"""מריץ את מנוע ה-SWOT על כל המרפאות והיישובים ומפיק data/swot.js לאפליקציה."""
import json, collections, datetime
import swot, towns, research, topics, why, significance, extras, headlines, h2h

def action_hint(sw):
    """שורת 'מה עושים מחר בבוקר': החולשה החזקה + ההזדמנות החזקה."""
    w = sw['W'][0]['t'] if sw['W'] else None
    o = sw['O'][0]['t'] if sw['O'] else None
    return {'fix': w, 'use': o}

def flows(periods):
    """מצטרפים/עוזבים/מאזן כמו בדשבורד סטטוס מאזן: תקופה אחרונה, אותה תקופה אשתקד,
    מתחילת שנת הקפיטציה (שמתחילה במרץ), שנה אחרונה (6 תקופות) וסדרה מלאה לטבלה."""
    if not periods: return None
    agg = lambda ps: {'j': sum(p['joined'] for p in ps), 'l': sum(p['left'] for p in ps), 'b': sum(p['balance'] for p in ps)}
    last = periods[-1]
    mon, yr = last['period'].rsplit(' ', 1); yr = int(yr)
    start_yr = yr if mon != "ינו'" else yr - 1          # שנת קפיטציה: מרץ עד ינואר
    i0 = next((i for i, p in enumerate(periods) if p['period'] == f'מרץ {start_yr}'), 0)
    ytd = periods[i0:]
    prev = next((p for p in periods if p['period'] == f'{mon} {yr - 1}'), None)
    return {'last': dict(agg([last]), lbl=last['period']),
            'prev': dict(agg([prev]), lbl=prev['period']) if prev else None,
            'ytd': dict(agg(ytd), lbl=f'{ytd[0]["period"]} עד {last["period"]}', n=len(ytd)),
            'y12': dict(agg(periods[-6:]), lbl=f'{periods[-6]["period"]} עד {last["period"]}'),
            'hist': [[p['period'], p['joined'], p['left'], p['balance']] for p in periods]}

def clinic_out(r, sw):
    d = r['dash'] or {}
    j, l, b = swot.balance_year(d) if d.get('periods') else (None, None, None)
    sm = swot.survey_metrics(d)
    return {'code': r['code'], 'name': r['name'], 'type': r['type'], 'cat': r['cat'], 'town': r['town'], 'addr': r['addr'],
            'phone': r['phone'], 'hours': r['hours']['text'], 'manager': d.get('manager'), 'sector': d.get('sector'),
            'region': d.get('region'), 'insured': d.get('insured'), 'bal': b, 'joined': j, 'left': l,
            'churn': d.get('_churnRate'), 'flow': flows(d.get('periods')), 'px': sm, 'staff': r['staff'], 'services': r['services'],
            'near': {f: (r['near'][f][0] if r['near'][f] else None) for f in ('מכבי', 'מאוחדת', 'לאומית')},
            'near1km': {f: r['near'][f + '_1km'] for f in ('מכבי', 'מאוחדת', 'לאומית')},
            'nearTown': {f: r['near'].get(f + '_town', []) for f in ('מכבי', 'מאוחדת', 'לאומית')},
            'nearAll': {f: r['near'].get(f + '_all', [])[:6] for f in ('מכבי', 'מאוחדת', 'לאומית')},
            'S': sw['S'], 'W': sw['W'], 'O': sw['O'], 'T': sw['T'], 'act': action_hint(sw)}

def main():
    tctx, ctx = swot.build_context()
    recs = json.load(open('/home/claude/swot/clinics.json'))
    clinics = [clinic_out(r, swot.clinic_swot(r, tctx, ctx)) for r in recs]
    by_town = collections.defaultdict(list)
    for r in recs: by_town[r['town']].append(r)
    tw = []
    for t, cs in sorted(by_town.items(), key=lambda x: -len(x[1])):
        if len(cs) < 2: continue
        sw = towns.town_swot(t, cs, tctx, ctx)
        m = tctx['market'].get(t)
        tw.append({'town': t, 'n': len(cs), 'codes': [c['code'] for c in cs], 'market': m,
                   'switch': tctx['switch'].get(t), 'cmp': sw.get('_meta', {}).get('cmp'),
                   'S': sw['S'], 'W': sw['W'], 'O': sw['O'], 'T': sw['T'], 'act': action_hint(sw)})
    import town_flows
    tf = town_flows.town_flows(tctx['unified'].keys())
    for t, v in tf.items():
        v['codes'] = [c['code'] for c in recs if c['town'] == t]
        v['swot'] = any(x['town'] == t for x in tw)
    # נושאי ההשוואה של גדי (בתי מרקחת, בדיקות דם, חנייה, מכונים, בריאות הנפש, דימות, בחירת ספקים) כחוזקות וחולשות
    tsum = topics.build(clinics, tw, tctx['market'])
    json.dump({k: v for k, v in tsum.items() if k != 'tab'}, open('/home/claude/swot/topics_summary.json', 'w'), ensure_ascii=False)
    json.dump(tsum['tab'], open('/home/claude/swot/topics_by_town.json', 'w'), ensure_ascii=False)
    # בלי שיעור עזיבה ומצטרפים לקפיטציה בחולשות, ולכל חוזקה וחולשה – למה היא רשומה מול המתחרים
    cx = why.context(tctx, tsum['tab'])
    # חוזקה רק אם כללית בלעדית או עדיפה משמעותית; חולשה השוואתית רק אם המתחרה באמת עדיפה
    ex = extras.context(tctx['market'])
    drop = {'S': 0, 'W': 0}
    for o in clinics: why.drop_weak_rate_items(o); d = significance.filter_points(o, cx); significance.add_relative_hours(o, cx['H']); extras.add_all(o, ex); why.annotate(o, cx); headlines.annotate(o); extras.apply_feedback(o, ex['fb']); drop = {k: drop[k] + d[k] for k in drop}
    for o in tw: why.drop_weak_rate_items(o); d = significance.filter_points(o, cx, True); extras.add_all(o, ex, True); why.annotate(o, cx, is_town=True); headlines.annotate(o); extras.apply_feedback(o, ex['fb'], True); drop = {k: drop[k] + d[k] for k in drop}
    print('dropped (not significant):', drop)
    # "ראש בראש": לכל יישוב ולכל מתחרה – ניצחונות, טענות ותשובות, טבלה ומשפט פתיחה
    hh = h2h.build(tw, clinics, ex['dental'], tsum['tab'])
    district = [{'k': k, 't': t, 's': research.SRC[s][0], 'u': research.SRC[s][1]} for k, t, s in research.DISTRICT]
    srcs = {v[0]: v[1] for v in research.SRC.values()}
    srcs.update({v[0]: v[1] for v in topics.factors.SRC_CHOICE.values()})
    srcs['OpenStreetMap – חניונים מסומנים'] = 'https://www.openstreetmap.org/'
    data = {'date': '11.12.2026', 'metrics': swot.METRICS, 'targets': swot.TARGETS,
            'clinics': clinics, 'towns': tw, 'tflow': tf, 'dflow': town_flows.district_flow(), 'district': district, 'links': srcs, 'h2h': hh}
    with open('/home/claude/swot/app/data/swot.js', 'w', encoding='utf8') as f:
        f.write('// נוצר אוטומטית ע"י build/build_data.py – לא לערוך ידנית\nwindow.SWOT_DATA = ')
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    json.dump(data, open('/home/claude/swot/swot_all.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    n = lambda k: sum(len(c[k]) for c in clinics)
    print(len(clinics), 'clinics;', len(tw), 'towns; points S/W/O/T:', n('S'), n('W'), n('O'), n('T'))
    print('empty W:', [c['name'] for c in clinics if not c['W']][:10])

if __name__ == '__main__': main()
