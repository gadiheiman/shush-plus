/* build.js – בונה את data/map.js האחיד לכל קופה מתוך התיקייה raw/ שלה, ומעתיק את ערכת הרכיבים (apps/fundkit) לכל דף.
   הרצה: node tools/fundkit/build.js (מתוך שורש המאגר) */
const fs = require('fs');
const path = require('path');
const { write } = require('./lib.js');

const ROOT = path.resolve(__dirname, '../..');
const FUNDS = ['maccabi', 'meuhedet', 'leumit'];

/** העתקת תיקייה שלמה */
function copyDir(src, dst) {
  fs.rmSync(dst, { recursive: true, force: true });
  fs.cpSync(src, dst, { recursive: true });
}

FUNDS.forEach((f) => {
  const dir = path.join(ROOT, 'apps', f);
  const map = require('./funds/' + f + '.js')(path.join(dir, 'raw'));
  fs.mkdirSync(path.join(dir, 'data'), { recursive: true });
  write(path.join(dir, 'data', 'map.js'), map, 'נתוני המיפוי של ' + map.name);
  if (fs.existsSync(path.join(ROOT, 'apps', 'fundkit'))) copyDir(path.join(ROOT, 'apps', 'fundkit'), path.join(dir, 'kit'));
  const lv = map.towns.reduce((a, t) => ((a[t.lvl] = (a[t.lvl] || 0) + 1), a), {});
  console.log(f, 'towns', map.towns.length, JSON.stringify(lv), 'centers', map.centers.length, 'urgent', map.urgent.length, 'services', map.services.length, 'workshops', map.workshops.length, 'insights', map.insights.length);
});

/* ---------- index.html אחיד לכל קופה ---------- */
const SCRIPTS = ['core/dom', 'core/common', 'core/model', 'core/combo', 'core/share', 'core/hours', 'core/router', 'core/shell',
  'map/townCard', 'map/insights', 'map/towns', 'map/centers', 'map/urgent', 'map/services', 'map/waits', 'map/sources',
  'sales/townLines', 'sales/why', 'sales/targets', 'sales/town', 'sales/calc', 'sales/talk', 'sales/objections', 'sales/howto', 'sales/fair', 'main'];
const NAMES = { maccabi: 'מכבי', meuhedet: 'מאוחדת', leumit: 'לאומית' };

/** בונה את דף ה-HTML של קופה */
function indexHtml(f) {
  const n = NAMES[f];
  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex, nofollow">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${n} בשרון-שומרון – מיפוי ומכירה</title>
<meta name="description" content="מיפוי השירותים של ${n} ביישובי מחוז שרון-שומרון וערכת מכירה לצוותי כללית. אותו מבנה, אותו חיפוש ואותן לשוניות בדפי מכבי, מאוחדת ולאומית.">
<link rel="icon" href="kit/assets/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="kit/css/kit.css">
</head>
<body>
<!-- הדף נוצר אוטומטית ע"י tools/fundkit/build.js. הנתונים: data/map.js (מתוך raw/) ו-data/sales.js. הרכיבים: kit/ (מקור: apps/fundkit) -->
<div id="app"></div>
<script src="data/map.js"></script>
<script src="shushbar.js" data-app="${n} – מיפוי ומכירה"></script>
<script src="data/sales.js"></script>
<script src="kit/vendor/pricing.js"></script>
<script src="kit/vendor/pricingCalc.js"></script>
${SCRIPTS.map((s) => `<script src="kit/js/${s}.js"></script>`).join('\n')}
</body>
</html>
`;
}

FUNDS.forEach((f) => {
  const dir = path.join(ROOT, 'apps', f);
  fs.mkdirSync(path.join(dir, 'kit', 'vendor'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'data', 'pricing.js'), path.join(dir, 'kit', 'vendor', 'pricing.js'));
  fs.copyFileSync(path.join(ROOT, 'js', 'logic', 'pricingCalc.js'), path.join(dir, 'kit', 'vendor', 'pricingCalc.js'));
  fs.writeFileSync(path.join(dir, 'index.html'), indexHtml(f));
});
console.log('index.html נבנה לשלוש הקופות');
