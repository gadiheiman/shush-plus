"""ממלא את מטמון נקודות הציון לכל הנקודות שחסר להן מיקום מדויק."""
import clinics, geocode, geo
clinics.build()
need = list(dict.fromkeys((n, a, t, tuple(c), m) for n, a, t, c, m in clinics.NEED))
print('need', len(need), flush=True)
found = 0
for i, (n, a, t, c, m) in enumerate(need):
    r = geocode.fetch(n, a, t, list(c), m, geo.km)
    found += bool(r)
    if i % 10 == 0: geocode.save(); print(i, found, flush=True)
geocode.save(); print('done', len(need), 'found', found, flush=True)
