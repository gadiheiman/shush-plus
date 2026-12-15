/* callFlow.js (לוגיקה) – התוכן של "קוקפיט שיחה" לפי יישוב וקופה:
   טיעונים מנצחים מדורגים, מה להגיד לכל תשובה של המבוטח, כרטיס נתונים חי והודעת המשך.
   אין כאן DOM. המסך עצמו ב-js/components/liveCall.js */
(function () {
  const r1 = (x) => Math.round(x * 10) / 10;
  const kmTxt = (km) => (km < 1 ? `${Math.max(50, Math.round(km * 1000 / 50) * 50)} מ'` : `${r1(km)} ק"מ`);
  const short = (name) => name.split(' - ')[0];

  /** יתרון כללי מתוך FACTS לפי מילה בכותרת */
  const adv = (word) => (FACTS.advantages || []).find((a) => a.h.includes(word));

  /** נתוני הקופה המתחרה ביישוב בפורמט אחיד */
  function rival(t, fund) {
    if (fund === 'mac') return { c: t.mac.c, ph: t.mac.ph, u: t.mac.u, inArr: !!(t.mac.uo && t.mac.uo.length && t.mac.uo.every((o) => o === 'בהסדר')) };
    if (fund === 'meu') return { c: t.meu.c, ph: t.meu.ph, u: t.meu.u };
    if (fund === 'leu') { const L = t.leuC || {}; return { c: L.c || 0, ph: L.ph || 0, u: L.u || 0 }; }
    return null;
  }

  /** היחידות הקרובות של כללית מסוג מסוים למרכז היישוב */
  function nearest(t, group, k = 1) {
    const c = GEO.center[t.n];
    if (!c) return [];
    return GeoCalc.nearest(c, group, k).map((n) => ({ name: n.u[ClalitData.F.name].trim(), city: n.u[ClalitData.F.city], km: n.km, unit: n.u, tags: ClalitData.hourTags(n.u) }));
  }

  /** שעות כטקסט קצר: "פתוח בערב, בשישי ובשבת" */
  function hoursTxt(tags) {
    if (!tags || !tags.known) return '';
    const p = [tags.evening && 'בערב', tags.friday && 'בשישי', tags.saturday && 'בשבת'].filter(Boolean);
    if (!p.length) return 'פתוח בבוקר ובצהריים';
    return 'פתוח ' + (p.length === 1 ? p[0] : p.slice(0, -1).join(', ') + ' ו' + p[p.length - 1]);
  }

  /** הקשר מלא ליישוב ולקופה – מחושב פעם אחת לכל ציור */
  function context(townName, fund, channel) {
    const t = TownInsights.findTown(townName);
    if (!t) return null;
    return { t, fund, channel, fundName: U.FUND_NAMES[fund], rv: rival(t, fund), cl: t.cl || {}, w: U.currentWindow() };
  }

  /**
   * שלושה טיעונים מנצחים ליישוב מול הקופה, מהחזק לחלש
   * @returns {Array<{id, big, sub, say}>}
   */
  function wins(x) {
    const { t, cl, rv, fundName, fund } = x, out = [];
    const add = (score, id, big, sub, say) => out.push({ score, id, big, sub, say });
    if (rv && rv.c === 0 && cl.prim) add(100, 'only', cl.prim === 1 ? 'רק לנו' : `${cl.prim} מרפאות`, `ל${fundName} אין מרפאה ב${t.n}`, `ב${t.n} יש לכללית ${cl.prim === 1 ? 'מרפאה' : cl.prim + ' מרפאות'}, ול${fundName} אין אף מרפאה ביישוב.`);
    if (cl.u && rv && (!rv.u || rv.inArr)) add(90, 'urgent', 'מוקד משלנו', rv.inArr ? `ב${fundName}: מוקד בהסדר` : `ל${fundName} אין מוקד ב${t.n}`, `ב${t.n} יש לכללית מוקד רפואה דחופה משלה` + (rv.inArr ? `. המוקד של ${fundName} כאן הוא מוקד בהסדר.` : `, ול${fundName} אין מוקד ביישוב.`));
    const w = fund === 'mac' && (t.macW || []).slice().sort((a, b) => b[1] - a[1])[0];
    if (w && w[1] >= 45) add(80, 'wait', `${w[1]} ימים`, `חציון המתנה ל${w[0]} במכבי`, `במכבי ב${t.n} מחכים בחציון ${w[1]} ימים ל${w[0]}.`);
    if (rv && rv.c > 0 && cl.prim > rv.c) add(70, 'more', `${cl.prim} מרפאות`, `ל${fundName} ${rv.c} ב${t.n}`, `ב${t.n} יש לכללית ${cl.prim} מרפאות ראשוניות, ול${fundName} ${rv.c}.`);
    if (fund === 'meu') add(60, 'mri', 'MRI', 'אין למאוחדת מכון MRI במחוז', 'לפי אתר מאוחדת אין לה מכון MRI במחוז. לכללית יש.');
    if (rv && cl.ph > rv.ph) add(50, 'pharm', `${cl.ph} בתי מרקחת`, `ל${fundName} ${rv.ph} ב${t.n}`, `ב${t.n} יש לכללית ${cl.ph} בתי מרקחת, ול${fundName} ${rv.ph}.`);
    if (cl.eve) add(40, 'eve', `${cl.eve} מרפאות ערב`, `של כללית ב${t.n}`, `${cl.eve === 1 ? 'מרפאה אחת' : cl.eve + ' מרפאות'} של כללית ב${t.n} פתוחות גם בערב.`);
    const a1 = adv('בתי חולים'), a2 = adv('ביטוח משלים'), a3 = adv('כל ישראלי');
    if (a2 && fund === 'mac') add(35, 'price', `${a2.big} ₪`, a2.unit, a2.say);
    if (a1) add(30, 'hosp', `${a1.big} ${a1.unit}`, a1.h, a1.say);
    if (a3) add(20, 'share', a3.big, a3.h, a3.say);
    return out.sort((a, b) => b.score - a.score).slice(0, 3);
  }

  /** תשובה להתנגדות מתוך מאגר ההתנגדויות */
  const objection = (says) => (window.OBJECTIONS || []).find((o) => o.says === says) || null;

  /** משלים מקומות פתוחים בתסריט הפתיחה/סגירה */
  const fill = (s, town) => s.replaceAll('[יישוב]', town).replaceAll('[יישוב/אירוע]', town).replaceAll('[מנהלת]', 'המחוז');

  /**
   * מה להגיד עכשיו + כרטיס נתונים, לפי התשובה של המבוטח
   * @returns {{say:string, next:string, fact:{title:string, big:string, lines:string[], link?:Array}}}
   */
  function reply(r, x) {
    const { t, cl, w, fund } = x;
    const near = nearest(t, 'primary', 3), n0 = near[0];
    switch (r.id) {
      case 'open':
        return { say: fill(SCRIPTS.channels[x.channel].open, t.n), next: 'הבא: "לאן אתם נוסעים היום לרופא?"',
          fact: { title: `מה יש לנו ב${t.n}`, big: cl.prim ? `${cl.prim} ${cl.prim === 1 ? 'מרפאה ראשונית' : 'מרפאות ראשוניות'}` : 'אין מרפאה ביישוב',
            lines: n0 ? [`הקרובה: ${n0.name} · ${kmTxt(n0.km)}`, hoursTxt(n0.tags)].filter(Boolean) : [], link: ['town', '🏘️', `כל נתוני ${t.n}`] } };
      case 'wait': {
        const ws = fund === 'mac' ? (t.macW || []) : [];
        return { say: ws[0] ? `אני שומע אותך. במכבי ב${t.n} מחכים בחציון ${ws[0][1]} ימים ל${ws[0][0]}. בוא נבדוק עכשיו יחד מה התור הקרוב אצלנו.` : 'אני שומע אותך. בוא נבדוק עכשיו יחד מה התור הקרוב אצלנו, במרפאה הקרובה אליך.',
          next: 'הבא: בודקים תור במערכת, ואז סגירה',
          fact: ws.length ? { title: `זמני המתנה במכבי ב${t.n} (חציון)`, big: `${ws[0][0]}: ${ws[0][1]} ימים`, lines: ws.slice(1, 4).map((a) => `${a[0]}: ${a[1]} ימים`), link: ['compare', '🆚', 'השוואת הקופות'] }
            : { title: 'תור למומחה', big: 'בודקים יחד במערכת', lines: ['תור, שעות ומרפאה – מאמתים בזמן אמת לפני שמבטיחים'], link: ['clinic', '📍', 'המרפאה הקרובה'] } };
      }
      case 'far':
        return { say: cl.prim ? `אצלנו יש ${cl.prim === 1 ? 'מרפאה' : cl.prim + ' מרפאות'} ב${t.n} עצמה. הקרובה, ${n0 ? short(n0.name) : ''}, ${n0 && n0.km < 1 ? 'ממש ליד מרכז היישוב' : 'קרובה אליך'}.` : `מרפאת כללית הקרובה היא ${n0 ? `${short(n0.name)} ב${n0.city}, כ-${kmTxt(n0.km)}` : 'במרחק קצר'}.`,
          next: 'הבא: שעות פתיחה, ואז סגירה',
          fact: { title: 'המרפאות הקרובות', big: near.map((n) => `${short(n.name)} ${kmTxt(n.km)}`).join(' · '), lines: [n0 && hoursTxt(n0.tags) ? `הקרובה ${hoursTxt(n0.tags)}` : ''].filter(Boolean), link: ['clinic', '📍', 'שיוך לפי כתובת'] } };
      case 'night': {
        const u = nearest(t, 'urgent', 1)[0];
        const uSay = u ? (cl.u ? `ב${t.n} יש לכללית מוקד רפואה דחופה משלה, ${short(u.name)}` : `מוקד הרפואה הדחופה של כללית, ${short(u.name)}, נמצא כ-${kmTxt(u.km)} ממך`) + (u.tags && u.tags.saturday ? ', פתוח גם בשבת.' : '.') : '';
        return { say: `${uSay} ובלילה יש כללית NEXT – רופא בווידאו מהבית.`.trim(), next: 'הבא: סגירה עם תאריך',
          fact: { title: 'מוקד רפואה דחופה של כללית', big: u ? `${short(u.name)} · ${kmTxt(u.km)}` : 'כללית NEXT מהבית', lines: [u && hoursTxt(u.tags), cl.eve ? `${cl.eve} מרפאות ב${t.n} פתוחות בערב` : ''].filter(Boolean), link: ['clinic', '🚑', 'מוקדים ושעות'] } };
      }
      case 'price': {
        const a = adv('ביטוח משלים'), k = adv('הילד הרביעי');
        return { say: 'בוא נחשב יחד: כמה נפשות אתם ובאיזה רובד? למשפחה הביטוח המשלים אצלנו זול יותר' + (k ? ', ומהילד הרביעי בפלטינום – חינם.' : '.'),
          next: 'הבא: פותחים את המחשבון, ואז סגירה',
          fact: { title: 'ביטוח משלים', big: a ? `${a.big} ₪ ${a.unit}` : 'זול יותר למשפחה', lines: [k ? k.h : '', 'מצטרפים תוך 90 יום ברובד מקביל – הוותק נשמר'].filter(Boolean), link: ['calc', '🧮', 'מחשבון שב״ן'] } };
      }
      case 'hosp': {
        const a = adv('בתי חולים'), m = adv('מאיר');
        return { say: a ? a.say : 'כללית היא הקופה היחידה עם רשת בתי חולים משלה, ותיק רפואי אחד מהמרפאה ועד המחלקה.', next: 'הבא: סגירה',
          fact: { title: 'בתי חולים', big: a ? `${a.big} ${a.unit}` : 'רשת בתי חולים', lines: [m ? m.h : ''].filter(Boolean), link: ['why', '⭐', 'למה כללית'] } };
      }
      case 'digital': {
        const a = adv('NEXT');
        return { say: a ? a.say : 'באפליקציה של כללית מזמינים תור, רואים תוצאות ומדברים עם רופא בווידאו.', next: 'הבא: סגירה',
          fact: { title: 'דיגיטל', big: a ? a.h : 'כללית NEXT', lines: ['מראים במכשיר את אפליקציית כללית'], link: ['why', '⭐', 'למה כללית'] } };
      }
      case 'close':
        return { say: `מי שמגיש עד ${U.longDate(w.deadline)} עובר לכללית ב-${U.longDate(w.effective)}. ${SCRIPTS.channels[x.channel].close}`, next: 'סיום: שולחים סיכום למבוטח',
          fact: { title: 'איך עוברים', big: `הגשה עד ${U.shortDate(w.deadline)}`, lines: [`המעבר בתוקף מ-${U.shortDate(w.effective)}`, 'מגישים באתר ביטוח לאומי', 'ביטוח משלים: 90 יום, הוותק נשמר'], link: ['switch', '📅', 'איך עוברים'] } };
      case 'later':
        return { say: 'אין בעיה בכלל. מתי נוח לך שאחזור אליך? בינתיים אשלח הודעה קצרה עם הפרטים.', next: 'הבא: שולחים סיכום וקובעים מועד',
          fact: { title: 'מועד קרוב', big: `הגשה עד ${U.shortDate(w.deadline)}`, lines: [`מעבר ב-${U.shortDate(w.effective)}`] } };
      default: { // התנגדות
        const o = objection(r.says);
        return { say: o ? o.ans : 'מקשיבים, מאשרים את התחושה, וחוזרים לשאלה פתוחה.', next: o && o.ask ? `שאלה בחזרה: ${o.ask}` : 'הבא: חוזרים למה שמפריע לו',
          fact: { title: 'ההתנגדות', big: `"${r.says}"`, lines: [o && o.tag ? `נושא: ${o.tag}` : ''].filter(Boolean), link: ['objections', '🛡️', 'עוד תשובות'] } };
      }
    }
  }

  /** הודעת ההמשך למבוטח – נבנית ממה שעלה בשיחה */
  function message(x, ids) {
    const { t, w } = x;
    const n0 = nearest(t, 'primary', 1)[0];
    const L = ['שלום, כאן [השם שלי] מכללית מחוז שרון-שומרון 🙂', 'כמו שדיברנו, אלה הפרטים:'];
    if (n0) L.push(`• מרפאת כללית הקרובה: ${n0.name}`);
    if (ids.includes('night')) { const u = nearest(t, 'urgent', 1)[0]; L.push(u ? `• מוקד רפואה דחופה של כללית: ${u.name}, וכללית NEXT בערב ובשבת` : '• בערב ובשבת: כללית NEXT מהבית'); }
    if (ids.includes('price')) L.push('• ביטוח משלים: אשמח לשלוח חישוב חיסכון למשפחה שלך');
    if (ids.includes('wait')) L.push('• נשמח לבדוק יחד תור למומחה במרפאה הקרובה');
    if (ids.includes('hosp')) L.push('• רשת בתי החולים של כללית ותיק רפואי אחד');
    L.push('• מגישים בקשת מעבר באתר ביטוח לאומי: btl.gov.il');
    L.push(`• הגשה עד ${U.shortDate(w.deadline)} – המעבר בתוקף מ-${U.shortDate(w.effective)}`);
    L.push('• ביטוח משלים: מצטרפים תוך 90 יום ברובד מקביל והוותק נשמר', 'אשמח לעזור בכל שאלה.');
    return L.join('\n');
  }

  window.CallFlow = { context, wins, reply, message, objection };
})();
