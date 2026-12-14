"""גיאוגרפיה: נרמול שמות יישובים, איתור כתובת לפי רחוב ומרחק אווירי."""
import math, re

def norm_town(s):
    """מפתח השוואה לשם יישוב (בלי רווחים, מקפים וגרשים; ע' = ג)."""
    s = (s or '').replace("ע'", 'ג').replace('ג\'', 'ג')
    s = re.sub(r'[^א-ת]', '', s)
    return s.translate(str.maketrans('םןךףץ', 'מנכפצ'))

# שמות של כללית/המתחרות שלא מתאימים לשם ביישובי המחוז
TOWN_ALIAS = {'באקהאלגרביה': 'באקה אל-גרביה', 'קדימהצורנ': 'קדימה', 'בנימינהגבעתעדה': 'בנימינה', 'מעיינצבי': 'מעין צבי',
              'גבעתחיימאיחוד': 'גבעת חיים (איחוד)', 'גבעתחיימאוחד': 'גבעת חיים (מאוחד)', 'מעלהעירונ': 'סאלם', 'ברקנ': 'א.ת .ברקן',
              'כוכביאירצוריגאל': 'כוכב יאיר', 'גסארזרקא': "ג'סר א-זרקא", 'טייבהבמשולש': 'טייבה', 'עארה': 'ערערה', 'כפרעארה': 'ערערה'}

class TownIndex:
    """ממפה כל כתיב של שם יישוב לשם הרשמי ברשימת 183 היישובים."""
    def __init__(self, names):
        self.by = {norm_town(n): n for n in names}
    def __call__(self, t):
        k = norm_town(t)
        return self.by.get(k) or TOWN_ALIAS.get(k)

def km(a, b):
    """מרחק אווירי בק"מ (הברסין)."""
    R, r = 6371, math.pi / 180
    dla, dlo = (b[0] - a[0]) * r, (b[1] - a[1]) * r
    h = math.sin(dla / 2) ** 2 + math.cos(a[0] * r) * math.cos(b[0] * r) * math.sin(dlo / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))

GENERIC = ['שדרות', 'שד', 'רחוב', 'רח', 'דרך', 'סמטת', 'כיכר', 'דר', 'פרופ', 'הרב', 'שכ', 'שכונת']

def norm_street(s):
    """מפתח השוואה לשם רחוב: בלי מילים כלליות ובלי סימנים."""
    s = re.sub(r"[\"'׳״.\-]", ' ', s or '')
    words = [w for w in s.split() if w not in GENERIC]
    return ''.join(words).translate(str.maketrans('םןךףץ', 'מנכפצ'))

def loose(s):
    """מפתח רופף: בלי י/ו כפולות ובלי ה׳ הידיעה, כדי להשוות כתיב מלא/חסר (המיסדים/המייסדים)."""
    s = re.sub(r'(יי|וו)', lambda m: m.group(0)[0], s)
    return s[1:] if s.startswith('ה') and len(s) > 3 else s

def tokens(s):
    """קבוצת המילים המשמעותיות בשם רחוב (לסדר הפוך כמו 'פרח יהודה' / 'יהודה פרח')."""
    s = re.sub(r"[\"'׳״.\-]", ' ', s or '')
    return frozenset(loose(w.translate(str.maketrans('םןךףץ', 'מנכפצ'))) for w in s.split() if w not in GENERIC and len(w) > 1)

class Locator:
    """איתור כתובת בתוך יישוב לפי GEO של שו"ש פלוס."""
    def __init__(self, GEO):
        self.G = GEO
        self.idx = {t: {norm_street(s): s for s in streets} for t, streets in GEO['streets'].items()}
        self.loose = {t: {loose(norm_street(s)): s for s in streets} for t, streets in GEO['streets'].items()}
        self.tok = {t: [(tokens(s), s) for s in streets] for t, streets in GEO['streets'].items()}
    def locate(self, town, address):
        """מחזיר (נקודה, דיוק) או None."""
        c = self.G['center'].get(town)
        if not c: return None
        m = re.match(r'\s*(.*?)\s*(\d+)?\s*(?:,|$)', address or '')
        street, num = (m.group(1), m.group(2)) if m else ('', None)
        key = norm_street(street)
        cand = self.idx.get(town, {})
        name = cand.get(key) or self.loose.get(town, {}).get(loose(key))
        if not name and street:   # אותן מילים בסדר אחר ("ד"ר פרח יהודה" ↔ "יהודה פרח")
            tk = tokens(street)
            name = next((v for t, v in self.tok.get(town, []) if t and t <= tk), None)
        if not name:
            name = next((v for k, v in cand.items() if key and len(key) > 2 and (key in k or k in key)), None)
        if name:
            houses = (self.G['houses'].get(town) or {}).get(name) or {}
            if num and houses:
                best = min(houses, key=lambda h: abs(int(h) - int(num)))
                if abs(int(best) - int(num)) <= 10: return houses[best], 'house'
            p = self.G['streets'][town].get(name)
            if p: return p, 'street'
        return c, 'town'
