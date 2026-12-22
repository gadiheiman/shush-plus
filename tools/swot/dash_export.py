"""dash_export.py – מוציא מדף ניתוח המרפאות (מחוז) את מה שמפת הכוחות ושימור ושירות צריכים, אחרי שהדף חישב אותו בעצמו:
התקופות, שיעור העזיבה, המגמה והדירוג "מתחילת שנה", וקוד היחידה (dd) שמקשר בין המערכות.
  python3 tools/swot/dash_export.py <דף המחוז.html> <פלט.json>"""
import json
import sys
from pathlib import Path

JS = """() => { computeCombinedScores('ytd');
  return {periods: PERIODS, rows: CLINICS.map(c => ({code: c.code, name: c.name, region: c.region, city: c.city, pool: !!c.is_pool,
    insured: c.insured, periods: c.periods, churn: c.is_pool ? null : c._churnRate, trend: c.is_pool ? null : c._trendDelta,
    rank: c.is_pool ? null : c._combinedAttentionRank, dd: (CLALIT_PAGES[String(c.code)] || {}).dd || null}))}; }"""


def export(page_path):
    """פותח את הדף בדפדפן בלי רשת ומחזיר את הנתונים"""
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page()
        pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
        pg.goto('file://' + str(Path(page_path).resolve()))
        pg.wait_for_timeout(800)
        data = pg.evaluate(JS)
        b.close()
    return data


if __name__ == '__main__':
    d = export(sys.argv[1])
    Path(sys.argv[2]).write_text(json.dumps(d, ensure_ascii=False), encoding='utf-8')
    print(d['periods'][-1], len(d['rows']), 'שורות')
