"""סיכום מצטרפים/עוזבים/מאזן ליישוב מתוך כל מרפאות הדשבורד בו (כמו בדשבורד סטטוס מאזן)."""
import collections
import sources, geo, build_data

def combine(plist):
    """חיבור תקופות של כמה מרפאות לפי שם תקופה, בסדר הכרונולוגי של הרשימה הארוכה."""
    order = max(plist, key=len)
    tot = collections.OrderedDict((p['period'], {'period': p['period'], 'joined': 0, 'left': 0, 'balance': 0}) for p in order)
    for ps in plist:
        for p in ps:
            if p['period'] in tot:
                for k in ('joined', 'left', 'balance'): tot[p['period']][k] += p[k]
    return list(tot.values())

def district_flow():
    """מאזן המחוז מכל שורות הדשבורד, כולל המאגרים של המנהלות (כמו בדשבורד סטטוס מאזן)."""
    D = sources.dashboard()
    return build_data.flows(combine([c['periods'] for c in D['CLINICS'] if c.get('periods')]))

def town_flows(towns_known):
    """מחזיר {יישוב: {'n', 'flow', 'pop', 'share'}} לכל יישוב שיש בו מרפאה בדשבורד."""
    D = sources.dashboard()
    T = geo.TownIndex(list(towns_known))
    per_town = collections.defaultdict(list)
    for c in D['CLINICS']:
        t = T(c.get('city') or '') or c.get('city')
        if t and c.get('periods'): per_town[t].append(c['periods'])
    market = {T(k) or k: v for k, v in D['BTL_FUNDS'].items()}
    out = {}
    for t, plist in per_town.items():
        m = market.get(t)
        out[t] = {'n': len(plist), 'flow': build_data.flows(combine(plist)),
                  'pop': m[0] if m else None, 'share': m[1] if m else None}
    return out
