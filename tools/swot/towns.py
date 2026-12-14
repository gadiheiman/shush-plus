"""SWOT ליישובים עם יותר ממרפאה אחת: מאגד את המרפאות + נתוני היישוב."""
import statistics
import swot

def town_swot(town, clinics, tctx, ctx):
    out = swot.town_items(town, tctx)
    prim = [c for c in clinics if c['cat'] in (101, 102, 103)]
    dashed = [c for c in clinics if c['dash'] and c['dash'].get('periods')]
    # מאזן כולל של היישוב בשנה האחרונה
    if dashed:
        bal = [(c['name'], swot.balance_year(c['dash'])) for c in dashed]
        tot = sum(b[2] for _, b in bal)
        (out['S'] if tot > 0 else out['W']).append(swot.item(f'מאזן כל מרפאות היישוב בשנה האחרונה: {tot:+d}', 'דשבורד מרפאות', 3, 'balance'))
        best = max(bal, key=lambda x: x[1][2]); worst = min(bal, key=lambda x: x[1][2])
        if best[1][2] > 0: out['S'].append(swot.item(f'המרפאה המובילה במאזן: {best[0]} ({best[1][2]:+d})', 'דשבורד מרפאות', 2, 'balance'))
        if worst[1][2] < 0: out['W'].append(swot.item(f'המרפאה החלשה במאזן: {worst[0]} ({worst[1][2]:+d})', 'דשבורד מרפאות', 2, 'balance'))
    sv = [(c['name'], swot.survey_metrics(c['dash'])[0][1]) for c in clinics if swot.survey_metrics(c['dash'])]
    if sv:
        avg = round(statistics.mean(s for _, s in sv), 1); tgt = swot.TARGETS[0]
        (out['S'] if avg >= tgt else out['W']).append(swot.item(f'ממוצע סקר יהלום ביישוב: {avg} (יעד {tgt}); הכי גבוה {max(sv, key=lambda x: x[1])[0]}, הכי נמוך {min(sv, key=lambda x: x[1])[0]}', 'סקר יהלום', 2, 'survey'))
    eve = [c for c in prim if c['hours']['eve'] >= 2]
    if prim and not eve: out['W'].append(swot.item('אף מרפאה ראשונית ביישוב לא פתוחה יותר מערב אחד בשבוע', 'כללית קרובה אליי', 2, 'hours'))
    elif eve: out['S'].append(swot.item(f'{len(eve)} מתוך {len(prim)} המרפאות הראשוניות פתוחות שני ערבים ויותר', 'כללית קרובה אליי', 1, 'hours'))
    if not any(c['hours']['fri'] for c in prim) and prim: out['W'].append(swot.item('אין מרפאה ראשונית פתוחה ביום שישי', 'כללית קרובה אליי', 2, 'hours'))
    u = tctx['unified'].get(town)
    if u:
        cl, mac, meu, leu = u['clalit'], u['maccabi'], u['meuhedet'], u['leumit']
        rv = (mac.get('c') or 0) + (meu.get('c') or 0) + (leu.get('c') or 0)
        out['_meta'] = {'cmp': [['מרפאות/מרכזים', cl.get('prim'), mac.get('c'), meu.get('c'), leu.get('c')],
                                ['מוקד דחוף', cl.get('u'), mac.get('u'), meu.get('u'), leu.get('u')],
                                ['מעבדה', cl.get('l'), mac.get('l'), meu.get('l'), None],
                                ['בתי מרקחת', cl.get('ph'), mac.get('ph'), meu.get('ph'), leu.get('ph')]]}
        if (cl.get('prim') or 0) < rv: out['T'].append(swot.item(f'למתחרות יחד {rv} מרכזים ביישוב, לכללית {cl.get("prim")} מרפאות ראשוניות', 'מיפוי הקופות 11.12', 2, 'count'))
        elif cl.get('prim'): out['S'].append(swot.item(f'לכללית {cl.get("prim")} מרפאות ראשוניות ביישוב, מול {mac.get("c") or 0} של מכבי, {meu.get("c") or 0} של מאוחדת ו-{leu.get("c") or 0} של לאומית', 'מיפוי הקופות 11.12', 2, 'count'))
    for k in 'SWOT': out[k].sort(key=lambda x: -x['w'])
    return out
