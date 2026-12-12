"""apply_theme.py – מאחיד צבעים ופונט בכל אפליקציות שו״ש (צבעי הלוגו + Heebo).
הרצה מתיקיית המאגר: python3 tools/apply_theme.py
הסקריפט בטוח להרצה חוזרת: הוא מחליף רק צבעים ישנים שעדיין קיימים.
צבעי סימון (אדום, צהוב/ענבר) לא משתנים – הם נשארים למשמעות טוב/רע/אזהרה."""
import re
from pathlib import Path

# ---- פלטת המותג (צבעי לוגו שו״ש) ----
BLUE, BLUE_D, BLUE_L = '#0B6FC0', '#084F8A', '#E6F1FA'
GREEN, GREEN_D, GREEN_L = '#5BAA2E', '#3B7A1E', '#ECF6E4'
DARK_BLUE, DARK_GREEN = '#5AA8F0', '#7CC85A'   # גרסאות למצב כהה

# צבע ישן -> צבע מותג
COLORS = {
    # כחולים ראשיים
    '#1565B8': BLUE, '#0B5ED7': BLUE, '#0B5CB0': BLUE, '#0A5BD8': BLUE, '#0B4A9C': BLUE, '#0B4A8B': BLUE,
    # כחולים כהים
    '#0F3D63': BLUE_D, '#0A2A6B': BLUE_D, '#0B3FA8': BLUE_D, '#0A3FA8': BLUE_D, '#07325F': BLUE_D,
    # כחולים בהירים
    '#E6F0FA': BLUE_L, '#D9E8F7': BLUE_L,
    # ירוקים (= כללית / טוב)
    '#1F7A42': GREEN_D, '#2E9E5B': GREEN_D, '#2E9B57': GREEN_D, '#2E8B3A': GREEN_D, '#0D7D50': GREEN_D,
    '#077A73': GREEN_D, '#0AA39A': GREEN, '#1FA9A5': GREEN_D, '#5DBB67': GREEN,
    # ירוקים בהירים ורקעים
    '#E3F3E9': GREEN_L, '#D9F3F1': GREEN_L, '#9FD0B0': '#B5DB9C', '#BFE3CB': '#CDE8BB',
    '#F7FBF9': '#F7F9FC', '#F4F8F6': '#F4F7FA', '#EEF3FA': '#F4F7FA', '#DCE6E1': '#DCE4EC',
    # צבעי הדגשה שאינם במותג
    '#6D4CF0': BLUE_D, '#C03578': BLUE,
    # מצב כהה
    '#5B9BFF': DARK_BLUE, '#9D86FF': '#8DB8E8', '#FF6FB0': DARK_BLUE, '#2FD0C3': DARK_GREEN,
    '#3AD597': DARK_GREEN, '#6FB1F2': DARK_BLUE, '#3FC8C4': DARK_GREEN,
}

# פונטים ישנים -> Heebo
FONTS = [
    (r'"Secular One",\s*"Rubik",\s*', '"Heebo", '),
    (r'"Rubik",\s*"Segoe UI"', '"Heebo", "Segoe UI"'),
    (r'"IBM Plex Sans Hebrew"', '"Heebo"'),
    (r"'IBM Plex Sans Hebrew'", "'Heebo'"),
    (r'"Rubik", sans-serif', '"Heebo", sans-serif'),
]
HEEBO_LINK = 'https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700;800&display=swap'
FONT_LINKS = re.compile(r'https://fonts\.googleapis\.com/css2\?family=(?:Secular\+One&family=Rubik|IBM\+Plex\+Sans\+Hebrew|Heebo)[^"\']*')

# הקבצים שהסקריפט נוגע בהם
FILES = [
    'css/tokens.css', 'css/layout.css', 'css/views.css', 'index.html',
    'hub/css/hub.css',
    'apps/fundkit/css/kit.css',
    'apps/retention/css/base.css', 'apps/retention/css/components.css', 'apps/retention/css/layout.css',
    'apps/swot/css/tokens.css', 'apps/swot/css/design.css', 'apps/swot/css/swot.css', 'apps/swot/index.html',
    'apps/guide/index.html', 'tools/fundkit/build.js',
]


def recolor(text):
    """מחליף צבעים לפי המפה (בלי תלות באותיות גדולות/קטנות)"""
    def rep(m):
        return COLORS.get(m.group(0).upper(), m.group(0))
    return re.sub(r'#[0-9a-fA-F]{6}\b', rep, text)


def refont(text):
    """מחליף שמות פונטים וקישורי Google Fonts ל-Heebo"""
    for pat, new in FONTS:
        text = re.sub(pat, new, text)
    return FONT_LINKS.sub(HEEBO_LINK, text)


def main():
    """עובר על הקבצים ומדווח מה השתנה"""
    for name in FILES:
        p = Path(name)
        if not p.exists():
            print('חסר:', name); continue
        old = p.read_text(encoding='utf-8')
        new = refont(recolor(old))
        if new != old:
            p.write_text(new, encoding='utf-8'); print('עודכן:', name)


if __name__ == '__main__':
    main()
