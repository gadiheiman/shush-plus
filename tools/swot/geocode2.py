"""מעבר שני לאיתור נקודות ציון בערים הגדולות: שאילתות חלופיות לכתובות שלא נמצאו במעבר הראשון."""
import re, json, time
import clinics, geocode, geo

def variants(name, addr, town):
    """שאילתות חלופיות: כתובת בסוגריים בשם, בלי קידומות (רח', שכ'), שם קניון, רחוב בלי מספר, שם רשת מנורמל."""
    out = []
    m = re.search(r'\(([^)]*\d[^)]*)\)', name or '')
    if m: out.append(f'{m.group(1)}, {town}')
    a = re.sub(r"^(רח'|רחוב|שכ'|שכונת|שד'?|דרך)\s+", '', (addr or '').strip())
    a = a.replace(town, '').strip(' -,')
    if a and a != addr: out.append(f'{a}, {town}')
    if re.search(r'\d', a): out.append(f"{re.sub(r'\\s*\\d+.*$', '', a)}, {town}")
    for src in (addr, name):
        mm = re.search(r'(קניון[^,()]*)', src or '')
        if mm: out.append(f'{mm.group(1).strip()}, {town}')
    n = (name or '').replace('סופר-פארם', 'סופר פארם').replace('סופרפארם', 'סופר פארם')
    if n != name: out.append(f'{n}, {town}')
    return list(dict.fromkeys(q for q in out if q.strip(', ')))

def leumit_pharm_at_center(name, town, centers):
    """בית מרקחת של לאומית בשם "<אתר> – לאומית" נמצא בדרך כלל במרכז של לאומית באותו שם."""
    if '– לאומית' not in (name or ''): return None
    site = name.split('–')[0].strip()
    for c in centers:
        if c['town'] == town and (site in c['name'] or c['name'] in site):
            return c
    return None

def main():
    clinics.build()
    cache = geocode._cache
    big = clinics.BIG
    comp = clinics.LAST_COMP
    centers = [x for x in comp if x['f'] == 'לאומית' and x['kind'] == 'מרכז' and x['prec'] != 'town']
    todo = [k for k, v in cache.items() if not v and k.split('|')[0] in big]
    print('todo', len(todo), flush=True); found = 0
    for i, k in enumerate(todo):
        town, addr, name = k.split('|', 2)
        c = leumit_pharm_at_center(name, town, centers)
        if c:
            cache[k] = [c['p'][0], c['p'][1], 'במרכז לאומית: ' + c['name']]; found += 1; continue
        center = clinics.CENTERS.get(town)
        for q in variants(name, addr, town):
            try: res = geocode._search(q)
            except Exception: res = []
            time.sleep(1.1)
            hit = next(([float(r['lat']), float(r['lon'])] for r in res if geo.km([float(r['lat']), float(r['lon'])], center) <= 6), None)
            if hit: cache[k] = [hit[0], hit[1], q]; found += 1; break
        if i % 10 == 0: geocode.save(); print(i, found, flush=True)
    geocode.save(); print('done', found, flush=True)

if __name__ == '__main__': main()
