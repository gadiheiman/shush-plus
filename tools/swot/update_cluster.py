"""update_cluster.py – מעדכן במפת הכוחות את נקודת "אשכול חברתי-כלכלי נמוך" (הזדמנות) לפי קובץ אשכולות של הלמ"ס.
הכלל כמו ב-swot.town_items: הנקודה קיימת רק באשכול 1–3. נקודה קיימת מתעדכנת, ומי שעלה מעל 3 – הנקודה יורדת.
יישוב שירד ל-3 ומטה ואין לו נקודה – מקבל אותה.
  python3 tools/swot/update_cluster.py <cbs_socio_cluster.json> [--check]"""
import json
import re
import sys
from pathlib import Path

import headlines
import swot
from update_balance import SWOT_JS, dump_js, load_js

LIMIT = 3


def key(s):
    """שם יישוב בלי סימני פיסוק והבדלי כתיב (אום אל-פחם / אום אל פחם)"""
    return re.sub(r"[\s\-–'\"׳״]", '', s).replace('ע', '')


def point(cl):
    """הנקודה עצמה, בנוסח של המנוע"""
    p = swot.item(f'אשכול חברתי-כלכלי {cl} מתוך 10: ביטוח משלים זול יותר ופטורים הם טיעון חזק', 'הלמ"ס', 1, 'cluster')
    p['h'], p['n'] = headlines.headline(p, 'O')
    return p


def apply(o, cl):
    """מעדכן מרפאה או יישוב אחד; מחזיר 'removed' / 'changed' / 'added' / None"""
    i = next((k for k, p in enumerate(o['O']) if p['tag'] == 'cluster'), None)
    if cl > LIMIT:
        if i is None: return None
        gone = o['O'].pop(i)
        if (o.get('act') or {}).get('use') == gone['t']: o['act']['use'] = o['O'][0]['t'] if o['O'] else None
        return 'removed'
    new = point(cl)
    if i is None: o['O'].append(new); return 'added'
    same = o['O'][i] == new
    o['O'][i] = new
    return None if same else 'changed'


def main():
    d = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))
    cl = {key(k): v for k, v in d['cities'].items()}
    head, S, tail = load_js(SWOT_JS)
    log = [(o['town'], r) for o in S['clinics'] + S['towns'] if key(o['town']) in cl for r in [apply(o, cl[key(o['town'])])] if r]
    print(log or 'ללא שינוי')
    if '--check' not in sys.argv: dump_js(SWOT_JS, head, S, tail)


if __name__ == '__main__': main()
