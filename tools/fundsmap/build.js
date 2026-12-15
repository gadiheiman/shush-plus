/* build.js – בונה את data/fundsMap.js: מה יש לכל קופה בכל יישוב, באותן הגדרות לכל הקופות.
   הרצה מתיקיית המאגר: node tools/fundsmap/build.js
   מקורות (נאספו מאתרי הקופות, ראו את ראש כל קובץ):
     כללית  – data/clalit.js (nearme.clalit.co.il)
     מכבי   – apps/maccabi/raw/maccabi.json (serguide.maccabi4u.co.il)
     מאוחדת – apps/meuhedet/raw/data.js (meuhedet.co.il)
     לאומית – apps/leumit/raw/centers.js + services.js (leumit.co.il)
   הגדרות אחידות:
     clin  = מרפאות ראשוניות / מרכזים רפואיים של הקופה עצמה (בלי רופאים עצמאיים, בלי מכונים)
     ph    = בתי מרקחת; own=1 של הקופה, own=0 בהסדר (סופר-פארם, Be וכו')
     urg   = מוקדי רפואה דחופה; own=1 של הקופה, own=0 בהסדר
     tl    = טיפות חלב (תחנות לבריאות המשפחה)
     child = מרכזי בריאות הילד
     wom   = מרכזי בריאות האישה
   כל פריט: [שם, כתובת, own]: 1 של הקופה · 0 בהסדר · 2 משרד הבריאות (טיפות חלב שמופיעות באתר כללית) */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
global.window = global;
const load = (p) => require(path.join(ROOT, p));

load('data/towns.js');
load('data/clalit.js');
load('js/logic/clalitData.js');
load('apps/meuhedet/raw/data.js');
load('apps/leumit/raw/centers.js');
load('apps/leumit/raw/services.js');
const MAC = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/maccabi/raw/maccabi.json'), 'utf8'));

const F = ClalitData.F;
const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
/** מסיר כפילויות לפי שם+כתובת */
const uniq = (arr) => { const seen = new Set(); return arr.filter((x) => { const k = x[0] + '|' + x[1]; if (seen.has(k)) return false; seen.add(k); return true; }); };

/* ---------- כללית ---------- */
const CL_CLIN = ['מרפאה ראשונית', 'מרפאה כפרית', 'מרפאה משולבת'];
/* שייכות לפי שדה "שייכות" בדפי היחידות באתר כללית (clalit_owner.json) */
const OWN = JSON.parse(fs.readFileSync(path.join(__dirname, 'clalit_owner.json'), 'utf8'));
const PRV = new Set([...OWN.prv, ...OWN.ind]), INACTIVE = new Set(OWN.inactive);
/** 1 = של כללית · 0 = בהסדר (פרטי/עצמאי) · 2 = משרד הבריאות */
const clOwn = (code) => (PRV.has(code) ? 0 : code >= 980000 && code < 990000 && code !== 981913 && code !== 987199 ? 2 : code >= 900000 ? 0 : 1);
/* פיצול מועצות משותפות (בנימינה-גבעת עדה, קדימה-צורן, מעלה עירון=סאלם) נעשה ב-ClalitData.unitsInTown */
function clalit(town) {
  const units = ClalitData.unitsInTown(town).filter((u) => !INACTIVE.has(u[F.code]));
  const item = (u) => [clean(u[F.name]), clean(u[F.addr]), clOwn(u[F.code])];
  const by = (cats) => uniq(units.filter((u) => cats.includes(ClalitData.catName(u))).map(item));
  return {
    clin: by(CL_CLIN), ph: by(['בית מרקחת']), urg: by(['מוקד רפואה דחופה']),
    tl: by(['טיפת חלב']), child: by(['מרכז בריאות הילד']), wom: by(['מרכז בריאות האישה'])
  };
}

/* ---------- מכבי ---------- */
/* במכבי שני יישובים רשומים כמועצה אחת. "כוכב יאיר-צור יגאל" נספר בכוכב יאיר – כמו בכללית, שהמרפאה שלה
   באותו מרכז מסחרי (בזלת, מצפה ספיר) רשומה בכוכב יאיר. "קדימה-צורן" = המרכז בהאופה 1, קדימה */
const MAC_CITY = { 'כוכב יאיר-צור יגאל': 'כוכב יאיר', 'קדימה-צורן': 'קדימה' };
function maccabi(town) {
  const s = MAC.services.filter((x) => (MAC_CITY[x.city] || x.city) === town);
  const item = (x, own) => [clean(x.name), clean(x.address), own];
  return {
    clin: uniq(s.filter((x) => x.chapter === 'מרכזים רפואיים').map((x) => item(x, 1))),
    ph: uniq(s.filter((x) => x.chapter === 'בתי מרקחת').map((x) => item(x, /^מכבי פארם/.test(x.name) ? 1 : 0))),
    /* מוקד שמיועד לנשים בלבד (רעננה) מסומן בשם, כדי שהנציג לא יציג אותו כמוקד כללי (נבדק באתר מכבי 15.12.2026) */
    urg: uniq(s.filter((x) => x.chapter === 'מוקדי רפואה דחופה').map((x) => {
      const it = item(x, /^מכבי/.test(x.name) ? 1 : 0);
      if (/נשים/.test(x.service || '')) it[0] += ' (נשים בלבד)';
      return it;
    })),
    tl: uniq(s.filter((x) => /טיפת חלב/.test(x.service || '')).map((x) => item(x, 1))),
    child: [],
    wom: uniq(s.filter((x) => /בריאות האישה/.test(x.service || '')).map((x) => item(x, 1)))
  };
}

/* ---------- מאוחדת ---------- */
const MEU = Object.fromEntries(MAP_DATA.s.map((x) => [x.n, x]));
function meuhedet(town) {
  const x = MEU[town] || {};
  const cl = x.cl || [];
  const isTl = (c) => /טיפת חלב/.test(c[0]);
  const isDev = (c) => /התפתחות הילד/.test(c[0]) && !/מרכז בריאות/.test(c[0]);
  const idCount = (label) => { const m = (x.id || '').match(new RegExp(label + '#\\w=(\\d+)')); return m ? Number(m[1]) : 0; };
  const named = (re) => cl.filter((c) => re.test(c[0])).map((c) => [clean(c[0]), clean(c[1]), 1]);
  // מרפאות / מרכזי בריאות האישה והילד: שם מפורש ברשימת המרפאות, או ספירה במכונים (בלי כתובת)
  const fromId = (label, re) => { const n = named(re); const k = idCount(label); return n.length ? n : Array.from({ length: k }, () => [label, `מאוחדת ב${town}`, 1]); };
  const ph = x.ph ? [
    ...Array.from({ length: x.ph[0] }, (_, i) => [`מאוחדת פארם${x.ph[2] ? '' : ''}`, (x.ph[2] || '').split(';')[i] ? clean((x.ph[2] || '').split(';')[i]) : '', 1]),
    ...Array.from({ length: Math.max(0, x.ph[1] - x.ph[0]) }, () => ['בית מרקחת בהסדר', '', 0])
  ] : [];
  return {
    clin: uniq(cl.filter((c) => !isTl(c) && !isDev(c)).map((c) => [clean(c[0]), clean(c[1]), 1])),
    ph,
    urg: (x.ur || []).map((u) => [clean(u[0]), clean(u[1]).replace('—', ''), /^מאוחדת/.test(u[0]) ? 1 : 0]),
    tl: uniq([...cl.filter(isTl).map((c) => [clean(c[0]), clean(c[1]), 1]), ...(x.tp && !cl.some(isTl) ? [['טיפת חלב מאוחדת', clean(x.tp), 1]] : [])]),
    child: fromId('מרכז בריאות הילד', /בריאות הילד|האשה והילד/),
    wom: fromId('מרפאת בריאות האישה', /בריאות האישה|בריאות האשה/)
  };
}

/* ---------- לאומית ---------- */
function leumit(town) {
  const c = LEUMIT.centers.filter((x) => x.c === town);
  const svc = (x, re) => (x.s || []).some((s) => re.test(s));
  return {
    clin: uniq(c.map((x) => [clean(x.n), clean(x.a), 1])),
    ph: uniq(LEUMIT.pharmacies.filter((p) => p[0] === town).map((p) => [clean(p[1]), '', p[2] ? 1 : 0])),
    urg: uniq(LEUMIT.urgent.filter((u) => u.c === town).map((u) => [clean(u.n), clean(u.a), /לאומית/.test(u.n) ? 1 : 0])),
    tl: uniq(c.filter((x) => svc(x, /טיפת חלב/)).map((x) => [clean(x.n), clean(x.a), 1])),
    child: uniq(c.filter((x) => svc(x, /בריאות הילד/)).map((x) => [clean(x.n), clean(x.a), 1])),
    wom: uniq(c.filter((x) => svc(x, /בריאות הא(י)?שה/)).map((x) => [clean(x.n), clean(x.a), 1]))
  };
}

/* ---------- הרכבה ---------- */
const compact = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v.length));
const out = {};
for (const t of TOWNS) {
  const row = { cl: compact(clalit(t.n)), mac: compact(maccabi(t.n)), meu: compact(meuhedet(t.n)), leu: compact(leumit(t.n)) };
  if (Object.values(row).some((v) => Object.keys(v).length)) out[t.n] = row;
}
const today = new Date().toISOString().slice(0, 10).split('-').reverse().join('.');
const head = `/* fundsMap.js – מה יש לכל קופה בכל יישוב, בהגדרות אחידות (נבנה ב-tools/fundsmap/build.js, ${today}).
   מקורות: כללית nearme.clalit.co.il (11.12.2026) · מכבי serguide.maccabi4u.co.il (10-11.12.2026) · מאוחדת meuhedet.co.il (10-11.12.2026) · לאומית leumit.co.il (10-11.12.2026).
   מפתחות: clin מרפאות/מרכזים של הקופה · ph בתי מרקחת · urg מוקדי רפואה דחופה · tl טיפות חלב · child מרכזי בריאות הילד · wom מרכזי בריאות האישה.
   פריט = [שם, כתובת, own]: 1 של הקופה · 0 בהסדר · 2 משרד הבריאות. השייכות בכללית לפי שדה "שייכות" בדף כל יחידה. */\n`;
fs.writeFileSync(path.join(ROOT, 'data/fundsMap.js'), head + 'window.FUNDS_MAP = ' + JSON.stringify({ built: today, sourceDate: '10–15.12.2026', towns: out }) + ';\n');

/* סיכום לבדיקה */
const sum = (f, k, own) => Object.values(out).reduce((s, r) => s + (r[f][k] || []).filter((x) => own == null || x[2] === own).length, 0);
for (const f of ['cl', 'mac', 'meu', 'leu']) {
  const towns = Object.values(out).filter((r) => (r[f].clin || []).length).length;
  console.log(f, 'towns', towns, 'clin', sum(f, 'clin'), 'ph own', sum(f, 'ph', 1), 'ph all', sum(f, 'ph'), 'urg own', sum(f, 'urg', 1), 'urg all', sum(f, 'urg'), 'tl', sum(f, 'tl'), 'child', sum(f, 'child'), 'wom', sum(f, 'wom'));
}
console.log('חדרה', JSON.stringify(out['חדרה']).slice(0, 2500));
