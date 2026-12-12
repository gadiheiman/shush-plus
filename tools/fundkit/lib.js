/* lib.js – כלים משותפים לנרמול נתוני הקופות למבנה אחיד */
const fs = require('fs');
const vm = require('vm');

/** טוען קובצי JS שמגדירים window.X ומחזיר את window */
function loadWindow(files) {
  const ctx = {};
  ctx.window = ctx; // גם window.X וגם X גלובלי
  vm.createContext(ctx);
  files.forEach((f) => vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f }));
  return ctx.window;
}

const DAY = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];

/** שעות בפורמט "א:08:00-12:00+16:00-19:00 ב-ה:..." או "א 08:00-12:00,16:00-19:00; ב ..." → "א' 08:00-12:00, 16:00-19:00 | ב' ..." */
function hours(str) {
  if (!str) return '';
  const s = String(str).trim();
  if (/\|/.test(s)) return s; // כבר בפורמט האחיד
  const parts = s.split(/;\s*|\s+(?=[א-ת](?:[-,][א-ת])*[:\s]\d|[א-ת](?:[-,][א-ת])*:-)/).map((x) => x.trim()).filter(Boolean);
  const out = parts.map((p) => {
    const m = p.match(/^([א-ת](?:[-,][א-ת])*)\s*[:\s]\s*(.+)$/);
    if (!m) return p;
    const days = m[1].split(',').map((d) => d.split('-').map((x) => x + "'").join('-')).join(', ');
    const t = m[2] === '-' ? 'סגור' : m[2].replace(/\+/g, ', ').replace(/,(?=\d)/g, ', ');
    return days + ' ' + t;
  });
  return out.join(' | ');
}

/** שורה אחידה ברשימת "כל השירותים" */
function svc(cat, n, t, a, p, h, extra) {
  return { c: cat, n: n || '', t: t || '', a: a || '', p: p || '', h: h || '', x: extra || '' };
}

/** כתיבת קובץ הנתונים לדף */
function write(path, obj, header) {
  fs.writeFileSync(path, '/* ' + header + ' – נוצר אוטומטית ע"י tools/fundkit/build.js, לא לערוך ידנית */\nwindow.FUND_MAP = ' + JSON.stringify(obj) + ';\n');
}

module.exports = { loadWindow, hours, svc, write, DAY };
