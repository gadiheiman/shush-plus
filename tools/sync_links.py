"""ממיר קישורי Artifact (claude.ai) לכתובות GitHub Pages בכל קובצי האתר.
הרצה: python3 tools/sync_links.py (מתיקיית המאגר). להוסיף כאן כל אפליקציה חדשה."""
import os, re

BASE = 'https://gadiheiman.github.io/shush-plus/'
# קוד Artifact -> נתיב באתר
MAP = {
    '19L2YBSF3FmHSyD8xPo4nW': '',                      # שו״ש פלוס
    'QiuxFRUWKfWQZqgbjmkGiM': 'hub/',                  # הכול במקום אחד
    '6UniP5wyRw297qdv8ueU3c': 'apps/maccabi/',
    'DcVdDAwzbAxoBYuzHwiBkf': 'apps/meuhedet/',
    'StmCnMhtDSGv3MqDPcTT7F': 'apps/leumit/',
    'UANjt1xcurqmHftRVsMJ9S': 'apps/maccabi/#mechira',  # הדפים שאוחדו ללשונית מכירה
    'Y8GRJrshHDDFmgmh4YGziD': 'apps/meuhedet/#mechira',
    'SaW5vEKj94ya8k4YQLhRhg': 'apps/leumit/#mechira',
    'JJBMzkNmoia2a2BcFXPUak': 'apps/retention/',
    'Kdvzt6dAMi9pNgqSnA2ctR': 'apps/swot/',
    'SCLrYKAWFzHcTwv6KQ3Yju': 'apps/clinics-mahoz/',
    '4qEAkK6YmbuLdCxSzDrZVJ': 'apps/clinics-sharon/',
    '5cW6HEwh48bd7L86VZTbky': 'apps/clinics-shomron/',
    'XLZ7hZkgdKLuAxVbs1tHTB': 'apps/clinics-hefer/',
    'NEZhwJfVVA932aqVJjcwhd': 'apps/guide/',
}
PAT = re.compile(r'https://claude\.ai/artifact/([A-Za-z0-9]{22})')


def fix(text):
    """מחליף כל קישור מוכר; קישור לא מוכר נשאר ומדווח"""
    left = set()
    def rep(m):
        k = m.group(1)
        if k in MAP: return BASE + MAP[k]
        left.add(k); return m.group(0)
    return PAT.sub(rep, text), left


def main():
    """עובר על כל קובצי ה-HTML וה-JS במאגר"""
    unknown = set(); changed = 0
    for root, _, files in os.walk('.'):
        if '.git' in root or root.startswith('./tools'): continue
        for f in files:
            if not f.endswith(('.html', '.js', '.md')): continue
            p = os.path.join(root, f); t = open(p, encoding='utf-8').read()
            n, left = fix(t); unknown |= left
            if n != t: open(p, 'w', encoding='utf-8').write(n); changed += 1; print('עודכן:', p)
    print('קבצים שעודכנו:', changed, '| קישורים לא מוכרים:', sorted(unknown) or 'אין')


if __name__ == '__main__':
    main()
