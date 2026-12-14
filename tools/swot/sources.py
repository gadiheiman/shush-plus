"""טעינת כל מקורות הנתונים לניתוח ה-SWOT (בלי חישובים)."""
import json, subprocess

SHUSH = '/home/claude/shush/data'
SRC = '/home/claude/src'

def node_globals(files, names):
    """מריץ קובצי JS של האפליקציות ומחזיר את המשתנים הגלובליים המבוקשים."""
    req = ';'.join(f'require("{f}")' for f in files)
    expr = '{' + ','.join(f'{n}:window.{n}' for n in names) + '}'
    out = subprocess.check_output(['node', '-e', f'global.window={{}};{req};process.stdout.write(JSON.stringify({expr}))'])
    return json.loads(out)

def shush():
    """נתוני שו"ש פלוס: יחידות כללית, צוות, שירותים, סקר, רופאים, גיאוגרפיה, יישובים."""
    files = [f'{SHUSH}/{n}.js' for n in ('clalit', 'staff', 'survey', 'clinicServices', 'doctors', 'geo', 'towns')]
    return node_globals(files, ['CLALIT', 'CLALIT_STAFF', 'CLALIT_SURVEY', 'CLINIC_SERVICES', 'CLALIT_DOCTORS', 'GEO', 'TOWNS'])

def dashboard():
    """נתוני אפליקציית ניתוח המרפאות (מבוטחים, מעברים, סיבות, נתח שוק, סקר יהלום)."""
    d = json.load(open('/home/claude/swot/src/dash_data.json', encoding='utf8'))
    d['PXC'] = json.load(open('/home/claude/swot/src/px.json', encoding='utf8'))
    return d

def competitors():
    """נתוני המתחרות: מכבי (10-11.12), מאוחדת (10-11.12), לאומית (10-11.12)."""
    mac = json.load(open(f'{SRC}/mac/mac.json', encoding='utf8'))
    meu = node_globals([f'{SRC}/meu/data.js'], ['MAP_DATA'])['MAP_DATA']
    leu = node_globals([f'{SRC}/leu/{n}.js' for n in ('localities', 'centers', 'services', 'outer', 'doctors')], ['LEUMIT'])['LEUMIT']
    return mac, meu, leu

def unified():
    """הרשומה המאוחדת לכל יישוב (סבב 11.12) כולל ספירות כללית."""
    return {r['n']: r for r in json.load(open('/home/claude/work/unified.json', encoding='utf8'))}

# שעות שהשתנו ב-11.12.2026 (nearme.clalit.co.il) ביחידות שבהיקף
HOURS_PATCH = {
    121160: [[0,480,720,960,1140],[1,480,840],[2,480,720,960,1140],[3,480,840],[4,480,900],[5,480,720]],
    121450: [[0,480,810,1020,1140],[1,480,930],[2,480,720,960,1140],[3,480,870],[4,480,750],[5,510,690]],
    121665: [[0,480,720,960,1110],[1,480,720,960,1110],[2,480,720],[3,480,720,960,1110],[4,480,720,960,1110],[5,480,690]],
    122260: [[0,480,780,960,1140],[1,480,840],[2,480,780,960,1140],[3,480,780],[4,480,780],[5,480,720]],
    122830: [[0,450,780,960,1140],[1,450,840],[2,450,780,960,1140],[3,450,840],[4,450,840],[5,450,720]],
    123280: [[0,450,780,960,1140],[1,450,840],[2,450,780,960,1140],[4,450,840]],
    123340: [[0,480,780,960,1140],[1,480,840],[2,480,780,960,1140],[3,480,780],[4,480,780],[5,480,720]],
    123420: [[0,420,780,960,1140],[1,480,840],[2,480,780,960,1140],[3,420,780],[4,420,840]],
}
