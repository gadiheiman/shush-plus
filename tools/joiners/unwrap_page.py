#!/usr/bin/env python3
"""
unwrap_page.py - remove the document skeleton(s) the artifact service wraps around a page.

Every publish wraps the page in <!doctype html><html><head>...</head><body> ... </body></html>.
Reading the page back and publishing it again therefore adds one more layer each time.
This keeps only the real page: from the real '<!DOCTYPE html>' (upper case) to its own
'</html>'. Anything else found outside it must be skeleton only, otherwise it refuses.

usage: python3 unwrap_page.py IN.html OUT.html
exit 0 = written | 1 = refused (nothing written)
"""
import re, sys

SKELETON_TAIL = re.compile(r'\s*(</body>\s*</html>\s*)*')   # 20.12.2026: a page served without a wrapper (newer artifacts) may end with just a newline

def die(msg): print('unwrap_page: ' + msg, file=sys.stderr); sys.exit(1)

def real_page(html):
    """Return (before, page, after) around the real document."""
    start = html.find('<!DOCTYPE html>')
    if start < 0: die('no <!DOCTYPE html> found')
    end = html.find('</html>', start)
    if end < 0: die('no </html> after <!DOCTYPE html>')
    end += len('</html>')
    return html[:start], html[start:end], html[end:]

def check_outside(before, after):
    """Outside the real page only skeleton is allowed: no scripts, links or text that would be lost."""
    if SKELETON_TAIL.fullmatch(after) is None: die(f'unexpected content after the page: {after.strip()[:120]!r}')
    if re.search(r'<script|<link rel="stylesheet"', before): die('a script or stylesheet sits before the page - refusing to drop it')

def main():
    if len(sys.argv) != 3: die('usage: unwrap_page.py IN.html OUT.html')
    html = open(sys.argv[1], encoding='utf-8').read()
    before, page, after = real_page(html)
    check_outside(before, after)
    if page.count('const JOINERS = ') != 1: die('JOINERS line missing or duplicated')
    open(sys.argv[2], 'w', encoding='utf-8').write(page + '\n')
    print(f'{sys.argv[2]}: {len(html)} -> {len(page) + 1} chars')

main()
