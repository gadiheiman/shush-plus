/* callFlow.js (לוגיקה) – המשפטים של "תסריט שיחה זורם" לפי יישוב וקופה.
   נתון שצריך להבליט מסומן {{כך}} – המסך הופך אותו לתגית ירוקה, וההודעה למבוטח מסירה את הסימון.
   אין כאן DOM. המסך עצמו ב-js/components/liveCall.js */
(function () {
  const r1 = (x) => Math.round(x * 10) / 10;
  const kmTxt = (km) => (km < 1 ? `${Math.max(50, Math.round(km * 1000 / 50) * 50)} מ'` : `${r1(km)} ק"מ`);
  const short = (name) => name.split(' - ')[0];

  /** מסיר את סימוני ההבלטה */
  const strip = (s) => String(s).replace(/\{\{|\}\}/g, '');

  /** יתרון כללי מתוך FACTS לפי מילה בכותרת */
  const adv = (word) => (FACTS.advantages || []).find((a) => a.h.includes(word));

  /** מספרים אחידים לקופה ביישוב – מאותו מקור כמו "ארבע הקופות" (data/fundsMap.js):
      c מרפאות/מרכזים · ph בתי מרקחת של הקופה · u מוקדים (של הקופה + בהסדר) · uOwn מוקד של הקופה */
  function nums(town, f) {
    const FC = FundsCompare;
    /* מוקד לנשים בלבד (מכבי רעננה) לא נספר כמוקד כללי */
    const urg = FC.list(town, f, 'urg').filter((i) => !/נשים בלבד/.test(i[0]));
    const u = urg.length, uOwn = urg.filter((i) => i[2] === 1).length;
    return { c: FC.list(town, f, 'clin').length, ph: FC.count(town, f, 'ph', 1), u, uOwn, inArr: u > 0 && uOwn === 0 };
  }

  /** האם יחידת כללית היא של כללית (לא בהסדר) – לפי השייכות ב-fundsMap */
  function clOwnUnit(_city, name) {
    const n = name.replace(/\s+/g, ' ').trim();
    for (const row of Object.values((window.FUNDS_MAP || { towns: {} }).towns)) {
      const x = [...(row.cl.urg || []), ...(row.cl.ph || [])].find((i) => i[0] === n);
      if (x) return x[2] === 1;
    }
    return true;
  }

  /** היחידות הקרובות של כללית מסוג מסוים למרכז היישוב */
  function nearest(t, group, k = 1) {
    const c = GEO.center[t.n];
    if (!c) return [];
    return GeoCalc.nearest(c, group, k).map((n) => ({ name: n.u[ClalitData.F.name].trim(), city: n.u[ClalitData.F.city], km: n.km, tags: ClalitData.hourTags(n.u) }));
  }

  /** הקשר מלא ליישוב ולקופה */
  function context(townName, fund, channel) {
    const t = TownInsights.findTown(townName);
    if (!t) return null;
    const c = nums(t.n, 'cl');
    // eve = מרפאות כללית שפתוחות בערב (משעות הפעילות באתר כללית)
    const cl = { prim: c.c, ph: c.ph, u: c.uOwn, uAny: c.u, eve: (t.cl || {}).eve || 0 };
    return { t, fund, channel, fundName: U.FUND_NAMES[fund], rv: fund === 'unk' ? null : nums(t.n, fund), cl, w: U.currentWindow() };
  }

  /**
   * היתרונות של כללית ביישוב מול הקופה, מהחזק לחלש.
   * reason = חצי משפט לפתיחה ("אני מתקשר/ת כי ...")
   * @returns {Array<{id, big, sub, reason}>}
   */
  function wins(x) {
    const { t, cl, rv, fundName, fund } = x, out = [];
    const add = (score, id, big, sub, reason) => out.push({ score, id, big, sub, reason });
    if (rv && rv.c === 0 && cl.prim) add(100, 'only', cl.prim === 1 ? 'רק לכללית' : `${cl.prim} מרפאות`, `ל${fundName} אין מרפאה ב${t.n}`,
      `ב${t.n} {{אין ל${fundName} אף מרפאה}}, ולכללית יש ${cl.prim === 1 ? 'מרפאה' : cl.prim + ' מרפאות'} ממש ביישוב`);
    if (cl.u && rv && (!rv.u || rv.inArr)) add(90, 'urgent', 'מוקד משלנו', rv.inArr ? `ב${fundName}: מוקד בהסדר` : `ל${fundName} אין מוקד ב${t.n}`,
      `ב${t.n} יש לכללית {{מוקד רפואה דחופה משלה}}` + (rv.inArr ? `, ול${fundName} רק מוקד בהסדר` : `, ול${fundName} אין מוקד ביישוב`));
    const w = fund === 'mac' && (t.macW || []).slice().sort((a, b) => b[1] - a[1])[0];
    if (w && w[1] >= 45) add(80, 'wait', `${w[1]} ימים`, `המתנה ל${w[0]} במכבי`, `במכבי ב${t.n} מחכים בחציון {{${w[1]} ימים ל${w[0]}}}`);
    if (rv && rv.c > 0 && cl.prim > rv.c) add(70, 'more', `${cl.prim} מרפאות`, `ל${fundName} ${rv.c} ב${t.n}`, `לכללית יש {{${cl.prim} מרפאות ב${t.n}}}, ול${fundName} ${rv.c}`);
    if (fund === 'meu') add(60, 'mri', 'MRI', 'אין למאוחדת מכון MRI במחוז', `לפי אתר מאוחדת {{אין לה מכון MRI במחוז}}`);
    if (rv && cl.ph > rv.ph) add(50, 'pharm', `${cl.ph} בתי מרקחת`, `ל${fundName} ${rv.ph} ב${t.n}`, `לכללית יש {{${cl.ph} בתי מרקחת ב${t.n}}}, ול${fundName} ${rv.ph}`);
    if (cl.eve) add(40, 'eve', `${cl.eve} מרפאות ערב`, `של כללית ב${t.n}`, `לכללית יש ב${t.n} {{${cl.eve === 1 ? 'מרפאה שפתוחה' : cl.eve + ' מרפאות שפתוחות'} גם בערב}}`);
    const a1 = adv('בתי חולים'), a2 = adv('ביטוח משלים'), a3 = adv('כל ישראלי');
    if (a2 && fund === 'mac') add(35, 'price', `${a2.big} ₪`, a2.unit, `הביטוח המשלים אצלנו {{${a2.big} ₪ ${a2.unit}}}`);
    if (a1) add(30, 'hosp', `${a1.big} ${a1.unit}`, a1.h, `רק לכללית יש {{רשת של ${a1.big} ${a1.unit}}} ותיק רפואי אחד`);
    if (a3) add(20, 'share', a3.big, a3.h, `{{${a3.big} מהישראלים}} בחרו בכללית`);
    return out.sort((a, b) => b.score - a.score).slice(0, 3);
  }

  /** משפט הפתיחה – פשוט: מי אני, למה אני מתקשר/ת (הנתון החזק ביישוב), שאלה קצרה */
  function opener(x) {
    const top = wins(x)[0];
    const why = top ? top.reason : `רצינו לבדוק איך השירות הרפואי שלך ב${x.t.n}`;
    if (x.channel === 'field') return `היי, אני [השם שלי] מכללית. אנחנו ב${x.t.n} היום, כי ${why}. איפה אתם מקבלים שירות היום?`;
    return `שלום [שם], כאן [השם שלי] מכללית. אני מתקשר/ת כי ${why}. יש לך דקה?`;
  }

  /** הענפים של הפתיחה */
  function openBranch(id, x) {
    const top = wins(x)[0];
    if (id === 'later') return { say: 'בטח. מתי נוח שאחזור – היום בערב או מחר?', cue: 'קובעים מועד ושולחים הודעה קצרה עם הפרטים.' };
    if (id === 'vm') return { say: `שלום [שם], כאן [השם שלי] מכללית. התקשרתי כי ${top ? top.reason : `רצינו לבדוק את השירות שלך ב${x.t.n}`}. אשלח לך הודעה קצרה עם הפרטים.`, cue: 'שולחים SMS (בסיכום למטה).' };
    const o = objection('לא מעוניין, תוריד אותי מהרשימה');
    return { say: o ? o.ans : 'מובן לגמרי. רק כדי שאדע – זה כי אתם מרוצים מהשירות, או שזה לא זמן טוב?', cue: 'עוצרים שנייה לפני שעונים. מכבדים בקשה להסיר.', ask: o && o.ask, says: 'לא מעוניין, תוריד אותי מהרשימה' };
  }

  /** תשובה להתנגדות מתוך מאגר ההתנגדויות */
  const objection = (says) => (window.OBJECTIONS || []).find((o) => o.says === says) || null;

  /**
   * משפט "התאמה" לכאב אחד, עם נתוני היישוב וקישור לכלי המתאים
   * @returns {{say:string, link?:Array}}
   */
  function fit(id, x) {
    const { t, cl, fund } = x;
    const near = nearest(t, 'primary', 3), n0 = near[0];
    if (id === 'night') {
      const u = nearest(t, 'urgent', 1)[0];
      const own = u && clOwnUnit(u.city, u.name);
      const sat = u && u.tags && u.tags.saturday ? ', פתוח גם בשבת' : '';
      const where = !u ? '' : own
        ? (cl.u ? `ב${t.n} יש לכללית מוקד רפואה דחופה משלה – {{${short(u.name)}, ${kmTxt(u.km)}${sat}}}` : `מוקד הרפואה הדחופה של כללית, {{${short(u.name)} ב${u.city}, ${kmTxt(u.km)}}}`)
        : `למבוטחי כללית יש מוקד רפואה דחופה בהסדר – {{${short(u.name)}, ${kmTxt(u.km)}${sat}}}`;
      return { say: `${where}${cl.eve ? `. ב${t.n} יש לנו {{${cl.eve} מרפאות פתוחות בערב}}` : ''}. ובלילה – כללית NEXT, רופא בווידאו מהבית.`, link: ['clinic', '🚑', 'מוקדים ושעות'] };
    }
    if (id === 'wait') {
      const ws = fund === 'mac' ? (t.macW || []) : [];
      return { say: ws[0] ? `במכבי ב${t.n} מחכים בחציון {{${ws[0][1]} ימים ל${ws[0][0]}}}. בוא נבדוק יחד עכשיו את התור הקרוב אצלנו.` : 'בוא נבדוק יחד עכשיו את התור הקרוב אצלנו, במרפאה הקרובה אליך.', link: ['compare', '🆚', 'השוואת הקופות'] };
    }
    if (id === 'far') {
      return { say: cl.prim ? `יש לנו {{${cl.prim === 1 ? 'מרפאה' : cl.prim + ' מרפאות'} ב${t.n} עצמה}}${n0 ? ` – הקרובה, ${short(n0.name)}, {{${kmTxt(n0.km)}}} ממרכז היישוב` : ''}.` : `מרפאת כללית הקרובה – {{${n0 ? `${short(n0.name)} ב${n0.city}, ${kmTxt(n0.km)}` : 'קרובה אליך'}}}.`, link: ['clinic', '📍', 'שיוך למרפאה'] };
    }
    if (id === 'price') {
      const a = adv('ביטוח משלים'), k = adv('הילד הרביעי');
      return { say: `כמה נפשות אתם, ובאיזה רובד? למשפחה הביטוח המשלים אצלנו {{${a && fund === 'mac' ? `${a.big} ₪ ${a.unit}` : 'זול יותר'}}}${k ? ', ומהילד הרביעי בפלטינום – {{חינם}}' : ''}.`, link: ['calc', '🧮', 'מחשבון שב״ן'] };
    }
    if (id === 'hosp') {
      const a = adv('בתי חולים'), m = adv('מאיר');
      return { say: `רק לכללית יש {{${a ? `${a.big} ${a.unit}` : 'רשת בתי חולים'}}} משלה, ותיק רפואי אחד מהמרפאה ועד המחלקה.${m ? ` {{${m.h}}}.` : ''}`, link: ['why', '⭐', 'למה כללית'] };
    }
    const o = objection('אני מרוצה מהקופה שלי');   // "אני מרוצה"
    return { say: o ? o.ans : 'מצוין שאתה מרוצה. מה הכי חשוב לך בקופה?', ask: o && o.ask, says: 'אני מרוצה מהקופה שלי' };
  }

  /** משפטי הסגירה */
  function closeLines(x) {
    return [
      `מי שמגיש עד {{${U.longDate(x.w.deadline)}}} עובר לכללית ב-{{${U.longDate(x.w.effective)}}}. בביטוח המשלים מצטרפים תוך 90 יום – {{והוותק נשמר}}.`,
      SCRIPTS.channels[x.channel].close
    ];
  }

  /** הודעת ההמשך למבוטח – נבנית ממה שעלה בשיחה */
  function message(x, pains) {
    const { t, w } = x;
    const n0 = nearest(t, 'primary', 1)[0];
    const L = ['שלום, כאן [השם שלי] מכללית מחוז שרון-שומרון 🙂', 'כמו שדיברנו, אלה הפרטים:'];
    if (n0) L.push(`• מרפאת כללית הקרובה: ${n0.name}`);
    if (pains.includes('night')) { const u = nearest(t, 'urgent', 1)[0]; L.push(u ? `• מוקד רפואה דחופה של כללית: ${u.name}, וכללית NEXT בערב ובשבת` : '• בערב ובשבת: כללית NEXT מהבית'); }
    if (pains.includes('price')) L.push('• ביטוח משלים: אשמח לשלוח חישוב חיסכון למשפחה שלך');
    if (pains.includes('wait')) L.push('• נשמח לבדוק יחד תור למומחה במרפאה הקרובה');
    if (pains.includes('hosp')) L.push('• רשת בתי החולים של כללית ותיק רפואי אחד');
    L.push('• מגישים בקשת מעבר באתר ביטוח לאומי: btl.gov.il');
    L.push(`• הגשה עד ${U.shortDate(w.deadline)} – המעבר בתוקף מ-${U.shortDate(w.effective)}`);
    L.push('• ביטוח משלים: מצטרפים תוך 90 יום ברובד מקביל והוותק נשמר', 'אשמח לעזור בכל שאלה.');
    return L.join('\n');
  }

  window.CallFlow = { context, wins, opener, openBranch, fit, objection, closeLines, message, strip };
})();
