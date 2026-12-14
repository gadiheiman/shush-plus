"""מעבר שלישי: שאילתות ידניות לנקודות בערים הגדולות שלא נמצאו (קניונים, מרכזים מסחריים, בתי חולים)."""
import time, geocode, geo, clinics
MANUAL = {  # מילת מפתח בכתובת/שם → שאילתות לניסיון
    'מקס אורות': ['Max Center, Or Akiva', 'מקס סנטר, אור עקיבא', 'Orot Mall, Or Akiva'],
    'BE אור ים': ['אור ים, אור עקיבא'],
    'סופר-פארם אור עקיבא': ['Super-Pharm, Or Akiva'],
    'גלילות': ['ביג גלילות', 'BIG Glilot'],
    'מול הפרדס': ['קניון מול הפרדס, חדרה', 'Mall HaPardes, Hadera', 'בית אליעזר, חדרה'],
    'הלל יפה': ['הלל יפה, חדרה', 'Hillel Yaffe Medical Center'],
    'חדרה פארק': ['חדרה פארק', 'Hadera Park'],
    'אולגה פארם': ['גבעת אולגה, חדרה'], 'דוקטור קיי': ['בית אליעזר, חדרה'],
    'אמנון ותמר': ['אמנון ותמר, נתניה'], 'גבורי ישראל': ['גיבורי ישראל, נתניה', 'BIG Poleg, Netanya'], 'ביג פולג': ['BIG Poleg, Netanya', 'גיבורי ישראל, נתניה'],
    'פתח תקוה 6': ['פתח תקווה, נתניה'], 'מפ"י': ['מפי, נתניה', 'מפ״י, נתניה'],
    'פרח יהודה': ['יהודה פרח, נתניה', 'קרית השרון, נתניה'], 'בי בריגה': ['בריגה, נתניה'], 'המרקחה רצפט': ['רצפט, נתניה'],
    'הנחילות': ['הנחלות, פרדס חנה-כרכור', 'Ha-Nekhilot, Pardes Hanna-Karkur'], 'בריאות הדר': ['כרכור, פרדס חנה-כרכור'],
    '7 הכוכבים': ['שבעת הכוכבים, הרצליה', 'Seven Stars Mall, Herzliya'], 'בי אחוזה': ['אחוזה, רעננה'], 'בכפר חדש': ['כפר יונה'],
}
def main():
    clinics.build(); C = clinics.CENTERS; cache = geocode._cache; n = 0
    for k, v in list(cache.items()):
        if v: continue
        town, addr, name = k.split('|', 2)
        qs = next((q for key, q in MANUAL.items() if key in addr or key in name), None)
        if not qs: continue
        for q in qs:
            try: res = geocode._search(q)
            except Exception: res = []
            time.sleep(1.1)
            hit = next(([float(r['lat']), float(r['lon'])] for r in res if geo.km([float(r['lat']), float(r['lon'])], C[town]) <= 6), None)
            if hit: cache[k] = [hit[0], hit[1], q]; n += 1; print('ok', k, '<-', q, flush=True); break
        else: print('miss', k, flush=True)
    geocode.save(); print('found', n)
if __name__ == '__main__': main()
