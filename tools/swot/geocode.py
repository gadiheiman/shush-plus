"""איתור נקודות ציון ל-OpenStreetMap (Nominatim) לנקודות שלא נמצאו במאגר הרחובות.
שומר מטמון בקובץ כדי לא לחזור על בקשות, ומכבד את המגבלה של בקשה אחת לשנייה."""
import json, os, time, urllib.parse, urllib.request

CACHE = '/home/claude/swot/geocache.json'
UA = 'shush-swot-geocoder/1.0'
_cache = json.load(open(CACHE, encoding='utf8')) if os.path.exists(CACHE) else {}

def key(name, addr, town):
    return f'{town}|{addr}|{name}'

def queries(name, addr, town):
    """סדר ניסיונות: כתובת+יישוב, שם המקום+יישוב, שם המקום לבד."""
    q = []
    if addr and addr.strip() and addr.strip() != town: q.append(f'{addr}, {town}')
    if name: q.append(f'{name}, {town}')
    return q

def _search(q):
    url = 'https://nominatim.openstreetmap.org/search?' + urllib.parse.urlencode({'q': q, 'format': 'json', 'countrycodes': 'il', 'limit': 3, 'accept-language': 'he'})
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r)

def lookup(name, addr, town):
    """מהמטמון בלבד: [lat, lon, השאילתה שהצליחה] או None."""
    return _cache.get(key(name, addr, town))

def fetch(name, addr, town, center, max_km, km):
    """שואל את Nominatim (אם לא במטמון) ומקבל רק תוצאה קרובה למרכז היישוב."""
    k = key(name, addr, town)
    if k in _cache: return _cache[k]
    hit = None
    for q in queries(name, addr, town):
        try: res = _search(q)
        except Exception: res = []
        time.sleep(1.1)
        for r in res:
            p = [float(r['lat']), float(r['lon'])]
            if km(p, center) <= max_km:
                hit = [p[0], p[1], q]; break
        if hit: break
    _cache[k] = hit
    return hit

def save():
    json.dump(_cache, open(CACHE, 'w', encoding='utf8'), ensure_ascii=False)
