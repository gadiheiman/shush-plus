#!/usr/bin/env python3
"""
update_joiners_inplace.py  -  refresh ONLY the joiners data inside the two PUBLISHED dashboards (no rebuild, no other files needed).

Standalone: needs Python 3 (node is used for a syntax check when available). Inputs are the files Claude can fetch by itself:
  --values   the text of the newest Drive document  joiners_DD_MM_YY.json   (as returned by the Drive reader, markdown escapes are removed)
  --district the published DISTRICT app html  (it is also the source of the clinic list: CLINICS)
  --out-district  where to write the updated district html
  --region 'NAME=in.html=out.html'   one per regional app (repeatable), e.g.  --region 'שרון=sharon.html=sharon_new.html'

Rules (any failure = nothing is written, exit 1):
  * the values must be internally consistent (rows == carried sums, sheet total == clinics + pool) and every clinic must match exactly one
    clinic of the app (code first, then NAME; a code and a name that point to different clinics is a CONFLICT), no duplicates;
  * each app is judged on its OWN as-of date: it is updated only if the new date is NEWER (an app already at that date is left alone; if all are, exit 3); an OLDER date is refused; --force updates all;
  * a regional app receives only its own region's clinics and pool;
  * the output differs from the input in exactly ONE line (the JOINERS line), the page script still parses, and the data read back == the data written.
Exit codes: 0 at least one app updated (the line 'WRITTEN: ...' names the files to publish; an app that already shows the date gets NO file) | 3 nothing to do (every app already current) | 1 error.
"""
import argparse, datetime, json, re, subprocess, sys, tempfile, os

PAT = r"const JOINERS = [^\n]*;\n"
def die(msg, code=1): print('update_joiners_inplace: ' + msg, file=sys.stderr); sys.exit(code)
def clean(s): return re.sub(r'\s+', ' ', str(s).replace('\xa0', ' ')).strip()

def load_values(path):
    t = open(path, encoding='utf-8').read().strip()
    try: return json.loads(t)
    except Exception: pass
    t2 = re.sub(r'\\([\[\]()*_#+!.\-])', r'\1', t).replace('\\\\', '\\')
    try: return json.loads(t2)
    except Exception as e: die(f'the values file is not valid json even after removing markdown escapes: {e}')

def clinics_of(html):
    m = re.search(r'const CLINICS = (\[.*?\]);\n', html, re.S)
    if not m: die('CLINICS not found in the html')
    return [c for c in json.loads(m.group(1)) if not c['is_pool']]

def joiners_of(html):
    ms = re.findall(PAT, html)
    if len(ms) != 1: die('the JOINERS line must exist exactly once in the html')
    raw = ms[0][len('const JOINERS = '):].rstrip(';\n')
    return None if raw == 'null' else json.loads(raw)

def asof_date(s):
    m = re.fullmatch(r'(\d{2})\.(\d{2})\.(\d{2})', s or '')
    if not m: die(f'bad as-of date {s!r}')
    return datetime.date(2000 + int(m.group(3)), int(m.group(2)), int(m.group(1)))

def match_all(d, real):
    """-> {'asof','source','byCode','pools'}; raises (exit 1) on any inconsistency."""
    bycode = {c['code']: c for c in real}; byname = {clean(c['name']): c for c in real}
    if not d.get('asof'): die('the values have no as-of date')
    asof_date(d['asof'])
    out = {'asof': d['asof'], 'source': 'סטטוס מצטרפים יומי (עדן נוקד)', 'byCode': {}, 'pools': {}}
    for region, s in d['sheets'].items():
        rows = s['rows']; sj = sum((r[2] or 0) for r in rows); st = sum((r[1] or 0) for r in rows)
        if (len(rows), sj, st) != (s['n'], s['sumJ'], s['sumT']): die(f'{region!r}: rows do not match the sums carried in the file (rows {len(rows)}/{s["n"]}, joined {sj}/{s["sumJ"]}, target {st}/{s["sumT"]}) - damaged or copied wrongly')
        cj = 0
        for r in rows:
            code, t, j = r[0], r[1], r[2]; name = r[3] if len(r) > 3 else ''
            c = bycode.get(code) if code is not None else None
            bn = byname.get(clean(name)) if name else None
            if c is not None and bn is not None and bn is not c: die(f'CONFLICT in {region!r}: code {code} belongs to {c["name"]!r} but the row is named {clean(name)!r}')
            c = c or bn
            if not c: die(f'unmatched clinic in {region!r}: {name!r} / code {code}')
            if c['region'] != region: die(f'clinic {c["name"]!r} is in sheet {region!r} but the app says {c["region"]!r}')
            if str(c['code']) in out['byCode']: die(f'duplicate clinic {c["code"]}')
            j = int(j or 0); out['byCode'][str(c['code'])] = [j, int(t or 0)]; cj += j
        pool = int(s['pool'] or 0); out['pools'][region] = pool
        if s['total'] is not None and s['total'] != cj + pool: die(f'{region!r}: the sheet total {s["total"]} != clinics {cj} + pool {pool}')
    return out

def for_region(full, region, real_region):
    codes = {str(c['code']) for c in real_region}
    return {'asof': full['asof'], 'source': full['source'], 'byCode': {k: v for k, v in full['byCode'].items() if k in codes}, 'pools': {region: full['pools'].get(region, 0)}}

def for_sector(full, real_sector):
    """Sector app (e.g. החברה הערבית, 20/12/2026): the sector's clinics of every manager; pools belong to a manager, not to a sector -> 0."""
    codes = {str(c['code']) for c in real_sector}
    return {'asof': full['asof'], 'source': full['source'], 'byCode': {k: v for k, v in full['byCode'].items() if k in codes},
            'pools': {r: 0 for r in sorted({c['region'] for c in real_sector})}}

def with_prev(obj, cur):
    """The app's CURRENT snapshot becomes its PREVIOUS one, so the app can show 'added since yesterday'. Same date again (--force) keeps the old previous."""
    obj = dict(obj)
    if cur is None: return obj
    if asof_date(cur['asof']) < asof_date(obj['asof']): obj['prev'] = {'asof': cur['asof'], 'byCode': cur['byCode'], 'pools': cur['pools']}
    elif cur.get('prev'): obj['prev'] = cur['prev']
    return obj

def region_totals(snap, real):
    """{region: [joined in clinics, pool, target]} of one snapshot, for the clinics of `real` (the app's own clinics)."""
    out = {}
    for r in sorted({c['region'] for c in real}):
        codes = [str(c['code']) for c in real if c['region'] == r]
        rows = [snap['byCode'][k] for k in codes if k in snap['byCode']]
        out[r] = [sum(v[0] for v in rows), int((snap.get('pools') or {}).get(r, 0)), sum(v[1] for v in rows)]
    return out

def with_hist(obj, cur, real):
    """Daily history kept INSIDE the app (totals per manager, one entry per data date): the app builds its working-day table from it.
    The app's current snapshot is added if it is missing, then today's. The same date again replaces its entry."""
    h = {e['asof']: e for e in ((cur or {}).get('hist') or [])}
    if cur and cur['asof'] not in h: h[cur['asof']] = {'asof': cur['asof'], 'r': region_totals(cur, real)}
    h[obj['asof']] = {'asof': obj['asof'], 'r': region_totals(obj, real)}
    obj['hist'] = sorted(h.values(), key=lambda e: asof_date(e['asof']))
    return obj

def put(html, obj):
    return re.sub(PAT, lambda _: 'const JOINERS = ' + json.dumps(obj, ensure_ascii=False) + ';\n', html)

def check_output(old, new, expect, label):
    a, b = old.split('\n'), new.split('\n')
    if len(a) != len(b) or sum(1 for x, y in zip(a, b) if x != y) > 1: die(f'{label}: more than the JOINERS line changed - refusing')
    if joiners_of(new) != expect: die(f'{label}: data read back differs from the data written')
    for body in re.findall(r'<script>(.*?)</script>', new, re.S):   # each INLINE script on its own (tags with src= are skipped)
        try:
            with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as f: f.write(body); p = f.name
            r = subprocess.run(['node', '--check', p], capture_output=True, text=True); os.unlink(p)
            if r.returncode != 0: die(f'{label}: the page script no longer parses: {r.stderr[:200]}')
        except FileNotFoundError: print(f'   ({label}: node not available - syntax check skipped)')

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--values', required=True); ap.add_argument('--district', required=True); ap.add_argument('--out-district', required=True)
    ap.add_argument('--region', action='append', default=[], help="'NAME=in.html=out.html'"); ap.add_argument('--force', action='store_true')
    ap.add_argument('--sector', action='append', default=[], help="'SECTOR=in.html=out.html' (e.g. ערבי) - a sector app (20/12/2026)")
    a = ap.parse_args()
    dist = open(a.district, encoding='utf-8').read(); real = clinics_of(dist)
    full = match_all(load_values(a.values), real)
    d_new = asof_date(full['asof'])
    def behind(cur, label):
        """True = this app still needs the new data. Each app is judged on its OWN date (a half-finished earlier run must not hide it)."""
        if a.force or cur is None: return True
        d_cur = asof_date(cur['asof'])
        if d_new < d_cur: die(f'{label}: the new data ({full["asof"]}) is OLDER than what the app already shows ({cur["asof"]}) - refusing (use --force)')
        return d_new > d_cur
    pending = []; unchanged = []
    if behind(joiners_of(dist), 'district'):
        cur_d = joiners_of(dist); full_p = with_hist(with_prev(full, cur_d), cur_d, real); new_d = put(dist, full_p); check_output(dist, new_d, full_p, 'district'); pending.append(('district', a.out_district, new_d))
    else: unchanged.append('district')
    for spec in a.region:
        try: name, fin, fout = spec.split('=', 2)
        except ValueError: die(f'--region must look like NAME=in.html=out.html, got {spec!r}')
        h = open(fin, encoding='utf-8').read(); rr = clinics_of(h)
        if {c['region'] for c in rr} != {name}: die(f'{fin}: the clinics in this file are not only region {name!r}')
        if not behind(joiners_of(h), name): unchanged.append(name); continue
        cur_r = joiners_of(h); obj = with_hist(with_prev(for_region(full, name, rr), cur_r), cur_r, rr); new_h = put(h, obj); check_output(h, new_h, obj, name)
        missing = sorted({str(c['code']) for c in rr} - set(obj['byCode']))
        pending.append((name, fout, new_h)); print(f'  {name}: {len(obj["byCode"])}/{len(rr)} clinics, pool {obj["pools"][name]}' + (f' | without a row: {missing}' if missing else ''))
    for spec in a.sector:
        try: name, fin, fout = spec.split('=', 2)
        except ValueError: die(f'--sector must look like SECTOR=in.html=out.html, got {spec!r}')
        h = open(fin, encoding='utf-8').read(); rs = clinics_of(h)
        if not rs or {c.get('sector') for c in rs} != {name}: die(f'{fin}: the clinics in this file are not only sector {name!r}')
        label = 'sector ' + name
        if not behind(joiners_of(h), label): unchanged.append(label); continue
        cur_s = joiners_of(h); obj = with_hist(with_prev(for_sector(full, rs), cur_s), cur_s, rs); new_h = put(h, obj); check_output(h, new_h, obj, label)
        missing = sorted({str(c['code']) for c in rs} - set(obj['byCode']))
        pending.append((label, fout, new_h)); print(f'  {label}: {len(obj["byCode"])}/{len(rs)} clinics' + (f' | without a row: {missing}' if missing else ''))
    if not pending: print(f'nothing to do: every app already shows {full["asof"]}'); sys.exit(3)
    for label, path, content in pending: open(path, 'w', encoding='utf-8').write(content)   # nothing is written before every check passed
    tj = sum(v[0] for v in full['byCode'].values()); tt = sum(v[1] for v in full['byCode'].values()); tp = sum(full['pools'].values())
    print(f'updated to {full["asof"]}: district {len(full["byCode"])} clinics | joined {tj} + pools {tp} = {tj + tp} of target {tt}')
    print('WRITTEN: ' + ', '.join(f'{l}={p}' for l, p, _ in pending) + (' | ALREADY CURRENT (no file written): ' + ', '.join(unchanged) if unchanged else ''))
main()
