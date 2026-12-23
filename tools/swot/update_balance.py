"""update_balance.py – מכניס תקופת מאזן חדשה למפת הכוחות (swot.js) ולשימור ושירות (retention.js), בלי לבנות הכול מחדש.
מתעדכן רק מה שנגזר מהמאזן: היסטוריה, שנה אחרונה, מתחילת השנה, שיעור עזיבה, מגמה, דירוג, ונקודות ה-SWOT של מאזן / מגמה / עזיבה.
סיבות העזיבה וההצטרפות לא נוגעים בהן: הן נשארות על התקופות שיש להן נתונים.

  python3 tools/swot/dash_export.py <דף המחוז.html> dash.json
  python3 tools/swot/update_balance.py dash.json --date 21.12.2026 [--check]     (--date: תאריך דוח המאזן; --check: בודק שהקבצים הקיימים כבר שווים לתוצאה, ולא כותב)"""
import json
import re
import sys
from pathlib import Path

import headlines
import swot
from build_data import flows
from town_flows import combine

ROOT = Path(__file__).resolve().parents[2]
SWOT_JS = ROOT / 'apps/swot/data/swot.js'
RET_JS = ROOT / 'apps/retention/data/retention.js'
SRC = 'דשבורד מרפאות'
OWN = ('balance', 'trend', 'churn')          # התגיות שהסקריפט הזה מחליף
AFTER = ('survey',) + OWN                     # סדר המנוע: סקר, ואז מאזן, עזיבה, מגמה – לפני שאר הנקודות באותו משקל


# ---------- קריאה וכתיבה ----------
def load_js(path):
    """מחזיר (תחילית, אובייקט, סיומת) של קובץ נתונים מסוג window.X = {...};"""
    t = path.read_text(encoding='utf-8')
    a, b = t.index('{'), t.rindex('}') + 1
    return t[:a], json.loads(t[a:b]), t[b:]


def dump_js(path, head, obj, tail):
    path.write_text(head + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + tail, encoding='utf-8')


# ---------- נקודות SWOT ----------
def clinic_points(d, q25):
    """נקודות המאזן, שיעור העזיבה והמגמה של מרפאה (אותם כללים כמו swot.s_balance, בלי חולשת עזיבה לבקשת גדי)"""
    j, l, b = swot.balance_year(d)
    out = {'S': [], 'W': [], 'T': []}
    if b > 0: out['S'].append(swot.item(f'מאזן חיובי בשנה האחרונה: +{b} ({j} הצטרפו, {l} עזבו)', SRC, 3, 'balance'))
    elif b < 0: out['W'].append(swot.item(f'מאזן שלילי בשנה האחרונה: {b} ({j} הצטרפו, {l} עזבו)', SRC, 3, 'balance'))
    if d['churn'] <= q25: out['S'].append(swot.item(f'שיעור עזיבה נמוך: {d["churn"]:.2f}% מהמבוטחים, ברבעון הנמוך במחוז', SRC, 2, 'churn'))
    tr = round(d['trend'], 1)
    if tr <= -8: out['T'].append(swot.item(f'המגמה מידרדרת: המאזן ירד ב-{abs(tr)} במחצית השנייה של שנת הקפיטציה לעומת הראשונה (ממוצע לקפיטציה)', SRC, 2, 'trend'))
    if tr >= 8: out['S'].append(swot.item(f'המגמה משתפרת: המאזן עלה ב-{tr} במחצית השנייה של שנת הקפיטציה לעומת הראשונה (ממוצע לקפיטציה)', SRC, 2, 'trend'))
    return out


def town_points(rows):
    """נקודות המאזן של יישוב מתוך [(שם מרפאה, נתוני דשבורד)] (כמו towns.town_swot)"""
    out = {'S': [], 'W': [], 'T': []}
    if not rows: return out
    bal = [(n, swot.balance_year(d)[2]) for n, d in rows]
    tot = sum(b for _, b in bal)
    out['S' if tot > 0 else 'W'].append(swot.item(f'מאזן כל מרפאות היישוב בשנה האחרונה: {tot:+d}', SRC, 3, 'balance'))
    best, worst = max(bal, key=lambda x: x[1]), min(bal, key=lambda x: x[1])
    if best[1] > 0: out['S'].append(swot.item(f'המרפאה המובילה במאזן: {best[0]} ({best[1]:+d})', SRC, 2, 'balance'))
    if worst[1] < 0: out['W'].append(swot.item(f'המרפאה החלשה במאזן: {worst[0]} ({worst[1]:+d})', SRC, 2, 'balance'))
    return out


def insert_at(rest, p, is_town):
    """המקום של נקודה חדשה: לפני הנקודות הקלות ממנה. במרפאה – גם לפני שאר הנקודות באותו משקל שאינן סקר או מאזן"""
    i = 0
    while i < len(rest) and (rest[i]['w'] > p['w'] or (rest[i]['w'] == p['w'] and (is_town or rest[i]['tag'] in AFTER))):
        i += 1
    return i


def same_kind(a, b):
    """אותה נקודה בגרסה הישנה: אותה תגית, ואותו נוסח עד המספרים"""
    return a['tag'] == b['tag'] and re.split(r'[:\d]', a['t'])[0] == re.split(r'[:\d]', b['t'])[0]


def replace_points(o, new, y, is_town=False):
    """מחליף ב-S/W/T את הנקודות של הסקריפט. נקודה שהייתה – נשארת במקומה; חדשה – נכנסת לפי המשקל; מה שלא נכון יותר – יוצא"""
    for side in 'SWT':
        pts = list(new[side]); out = []
        for p in o[side]:
            if p['tag'] not in OWN: out.append(p); continue
            hit = next((q for q in pts if same_kind(p, q)), None)
            if hit: pts.remove(hit); out.append(hit)
        for p in pts: out.insert(insert_at(out, p, is_town), p)
        for p in out:
            if p['tag'] in OWN: finish(p, side, y)
        o[side] = out


def finish(p, side, y):
    """משלים הסבר (y), כותרת (h) ומספר (n), בסדר השדות של הקובץ"""
    if side != 'T' and y: p['y'] = y
    p['h'], n = headlines.headline(p, side)
    if n: p['n'] = n


def why_line(o):
    """שורת "למה" של נתח השוק: זהה לכל נקודות המאזן של אותה מרפאה או יישוב"""
    return next((p['y'] for s in 'SW' for p in o[s] if p['tag'] in OWN and p.get('y')), None)


def fix_action(o):
    """שורת "מה מתקנים": אם היא נקודת מאזן – הטקסט מתעדכן (או עובר לחולשה הבאה); מאזן שהפך לשלילי גובר על חולשה קלה ממנו"""
    act = o.get('act') or {}
    fix = act.get('fix')
    bal = next((p['t'] for p in o['W'] if p['tag'] == 'balance' and p['w'] == 3), None)
    first = o['W'][0]['t'] if o['W'] else None
    if fix is None: return
    if fix.startswith(('מאזן ', 'המרפאה החלשה במאזן', 'שיעור עזיבה')): act['fix'] = bal or first
    elif bal and next((p['w'] for p in o['W'] if p['t'] == fix), 3) < 3: act['fix'] = bal


# ---------- עדכון הקבצים ----------
def update_swot(S, D):
    dd = {int(r['dd']): r for r in D['rows'] if r['dd']}
    churns = sorted(r['churn'] for r in D['rows'] if r['churn'] is not None)
    q25 = churns[int(0.25 * (len(churns) - 1))]
    town_y = {}
    for c in S['clinics']:
        y = why_line(c)
        if y: town_y.setdefault(c['town'], y)
    for c in S['clinics']:
        d = dd.get(c['code'])
        if not d: continue
        c['joined'], c['left'], c['bal'] = swot.balance_year(d)
        c['churn'], c['flow'] = d['churn'], flows(d['periods'])
        replace_points(c, clinic_points(d, q25), why_line(c) or town_y.get(c['town']))
        fix_action(c)
    by = {c['code']: c for c in S['clinics']}
    for t in S['towns']:
        rows = [(by[k]['name'], dd[k]) for k in t['codes'] if k in dd]
        replace_points(t, town_points(rows), why_line(t), True)
        fix_action(t)
    update_town_flows(S, D)
    S['dflow'] = flows(combine([r['periods'] for r in D['rows']]))


def update_town_flows(S, D):
    """זרימה לכל יישוב מכל מרפאות הדשבורד בו; שם היישוב מותאם לפי ההיסטוריה הקיימת"""
    cities = {}
    for r in D['rows']:
        if not r['pool'] and r['city']: cities.setdefault(r['city'], []).append(r)
    for t, v in S['tflow'].items():
        old = v['flow']['hist']
        def hist(rs): return [[p['period'], p['joined'], p['left'], p['balance']] for p in combine([x['periods'] for x in rs])]
        hit = [rs for rs in cities.values() if len(rs) == v['n'] and hist(rs)[:11] == old[:11]]
        same = [rs for c, rs in cities.items() if c == t and len(rs) == v['n']]
        rs = (same or hit or [None])[0]
        if rs is None: rs = [r for r in D['rows'] if not r['pool'] and r['city'] and norm(r['city']) == norm(t)]
        assert len(rs) == v['n'] and hist(rs)[:11] == old[:11], ('יישוב לא זוהה', t)
        v['flow'] = flows(combine([x['periods'] for x in rs]))


def norm(s): return re.sub(r"[\s\-–'\"׳״]", '', s).replace('יי', 'י')


def update_retention(R, D):
    dd = {int(r['dd']): r for r in D['rows'] if r['dd']}
    R['periods'] = D['periods']
    for c in R['clinics']:
        d = dd.get(c['code'])
        if not d: continue
        c['joined'], c['left'], c['bal'] = swot.balance_year(d)
        c['churn'], c['trend'], c['rank'] = round(d['churn'], 2), round(d['trend'], 2), d['rank']
        c['hist'] = [[p['period'], p['joined'], p['left'], p['balance']] for p in d['periods']]


def stamp(obj, D, date):
    """תאריך דוח המאזן והתקופה האחרונה, כדי שיוצגו לצד תאריך שאר הנתונים"""
    obj['balance_date'], obj['balance_label'] = date, D['periods'][-1]


def main():
    D = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))
    check = '--check' in sys.argv
    for path, fn in ((SWOT_JS, update_swot), (RET_JS, update_retention)):
        head, obj, tail = load_js(path)
        before = json.dumps(obj, ensure_ascii=False)
        fn(obj, D)
        if '--date' in sys.argv: stamp(obj, D, sys.argv[sys.argv.index('--date') + 1])
        same = json.dumps(obj, ensure_ascii=False) == before
        print(path.name, 'ללא שינוי' if same else 'השתנה')
        if check and not same: diff(json.loads(before), obj)
        if not check: dump_js(path, head, obj, tail)


def diff(a, b, path='', left=[25]):
    """מדפיס את ההבדלים הראשונים (לבדיקה)"""
    if left[0] <= 0 or a == b: return
    if isinstance(a, dict) and isinstance(b, dict):
        for k in {**a, **b}: diff(a.get(k), b.get(k), f'{path}/{k}')
    elif isinstance(a, list) and isinstance(b, list) and len(a) == len(b):
        for i, (x, y) in enumerate(zip(a, b)): diff(x, y, f'{path}[{i}]')
    else: left[0] -= 1; print(path, '|', str(a)[:150], '→', str(b)[:150])


if __name__ == '__main__': main()
