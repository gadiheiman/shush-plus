"""מייצא את קובץ האקסל ואת קובץ ה-HTML שעובד בלי אינטרנט לתיקיית הפלט."""
import json, re, base64
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill
OUT = '/mnt/user-data/outputs/'
F = 'Arial'

def sheet(ws, head, rows, widths, money=()):
    ws.sheet_view.rightToLeft = True; ws.append(head)
    for c in ws[1]:
        c.font = Font(name=F, bold=True, color='FFFFFF'); c.fill = PatternFill('solid', fgColor='0B4A9C'); c.alignment = Alignment(wrap_text=True, vertical='center')
    for r in rows: ws.append(r)
    for row in ws.iter_rows(min_row=2):
        for c in row:
            bold = c.column in money; v = c.value
            color = ('C73929' if isinstance(v, (int, float)) and v < 0 else '0D7D50' if isinstance(v, (int, float)) and v > 0 else '000000') if bold else '000000'
            c.font = Font(name=F, bold=bold, color=color); c.alignment = Alignment(wrap_text=True, vertical='top')
    for i, w in enumerate(widths): ws.column_dimensions[ws.cell(1, i + 1).column_letter].width = w
    ws.freeze_panes = 'C2'

def excel(d):
    J = lambda L: '\n'.join('• ' + p['t'] for p in L)
    def fl(f):
        if not f: return [None] * 9
        p = f['prev'] or {'j': None, 'l': None, 'b': None}
        return [f['last']['j'], f['last']['l'], f['last']['b'], p['j'], p['l'], p['b'], f['ytd']['j'], f['ytd']['l'], f['ytd']['b']]
    FH = ["מצטרפים – נוב' 2026", "עוזבים – נוב' 2026", "מאזן – נוב' 2026", "מצטרפים – נוב' 2025", "עוזבים – נוב' 2025", "מאזן – נוב' 2025", 'מצטרפים – מתחילת שנה', 'עוזבים – מתחילת שנה', 'מאזן – מתחילת שנה']
    wb = Workbook()
    top = sorted(d['tflow'].items(), key=lambda kv: -(kv[1]['pop'] or 0))
    sheet(wb.active, ['יישוב', 'תושבים', 'כללית %', 'מרפאות בדשבורד'] + FH, [[t, v['pop'], v['share'], v['n']] + fl(v['flow']) for t, v in top], [18, 11, 9, 10] + [11] * 9, money=(7, 10, 13))
    wb.active.title = 'מאזן לפי יישוב'
    near = lambda c, f: (f"{c['near'][f]['name']} ({c['near'][f]['km']} ק\"מ)" if c['near'][f] else '')
    sheet(wb.create_sheet('מרפאות'), ['מרפאה', 'יישוב', 'סוג', 'מנהל/ת', 'מבוטחים', 'סקר יהלום'] + FH + ['מכבי הקרובה', 'מאוחדת הקרובה', 'לאומית הקרובה', 'חוזקות', 'חולשות', 'הזדמנויות', 'איומים'],
          [[c['name'], c['town'], c['type'], c['manager'], c['insured'], c['px'][0][1] if c['px'] else None] + fl(c['flow']) + [near(c, 'מכבי'), near(c, 'מאוחדת'), near(c, 'לאומית'), J(c['S']), J(c['W']), J(c['O']), J(c['T'])] for c in sorted(d['clinics'], key=lambda c: (c['town'], c['name']))],
          [26, 13, 14, 18, 10, 9] + [10] * 9 + [26, 26, 26, 60, 60, 60, 50], money=(9, 12, 15))
    sheet(wb.create_sheet('SWOT יישובים'), ['יישוב', 'מרפאות', 'חוזקות', 'חולשות', 'הזדמנויות', 'איומים'],
          [[t['town'], t['n'], J(t['S']), J(t['W']), J(t['O']), J(t['T'])] for t in d['towns']], [16, 9, 60, 60, 60, 50])
    sheet(wb.create_sheet('מקורות'), ['מקור', 'קישור'], [[k, v] for k, v in d['links'].items()], [50, 90])
    ws = wb.create_sheet('הערות'); ws.sheet_view.rightToLeft = True
    for l in ['נתונים נכונים ל-11.12.2026. "מתחילת שנה" = שנת הקפיטציה, ממרץ 2026 עד נובמבר 2026.',
              'מאזן היישוב כולל את כל מרפאות הדשבורד ביישוב. מאזן המחוז כולל גם את מאגרי המנהלות.',
              'מתחרים: רק מרכזים רפואיים ומרפאות של הקופות (ראשוניות ויועצות), בלי רופאים עצמאיים. מרחק מחושב רק כשידוע הרחוב.',
              'יש לאמת לפני שימוש מול מבוטח.']: ws.append([l])
    ws.column_dimensions['A'].width = 120
    wb.save(OUT + 'SWOT מרפאות ויישובים שרון-שומרון 11.12.2026.xlsx')

def offline_html():
    base = '/home/claude/swot/app/'; html = open(base + 'index.html').read()
    html = re.sub(r'<link rel="stylesheet" href="(css/[^"]+)"( media="print")?>', lambda m: f'<style{" media=\"print\"" if m.group(2) else ""}>' + open(base + m.group(1)).read() + '</style>', html)
    html = re.sub(r'<script src="([^"]+)"></script>', lambda m: '<script>' + open(base + m.group(1)).read().replace('</script', '<\\/script') + '</script>', html)
    for a in ['logo-mark.png', 'logo-full.png']:
        uri = 'data:image/png;base64,' + base64.b64encode(open(base + 'assets/' + a, 'rb').read()).decode()
        html = html.replace('../assets/' + a, uri).replace('assets/' + a, uri)
    open(OUT + 'מפת כוחות SWOT 11.12.2026.html', 'w').write(html)

if __name__ == '__main__':
    d = json.load(open('/home/claude/swot/swot_all.json'))
    excel(d); offline_html(); print('ok')
