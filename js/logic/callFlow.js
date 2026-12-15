/* callFlow.js (לוגיקה) – בונה את התוכן של "שיחה חיה" לפי יישוב, קופה, קהל ותשובות המבוטח.
   אין כאן DOM: רק נתונים ומשפטים. המסך עצמו ב-js/components/liveCall.js */
(function () {
  const r1 = (x) => Math.round(x * 10) / 10;

  /** נתוני הקופה המתחרה ביישוב בפורמט אחיד: מרפאות, בתי מרקחת, מוקד */
  function rival(t, fund) {
    if (fund === 'mac') return { c: t.mac.c, ph: t.mac.ph, u: t.mac.u, uo: t.mac.uo };
    if (fund === 'meu') return { c: t.meu.c, ph: t.meu.ph, u: t.meu.u };
    if (fund === 'leu') { const L = t.leuC || {}; return { c: L.c || 0, ph: L.ph || 0, u: L.u || 0 }; }
    return null;
  }

  /** היחידה הקרובה של כללית מסוג מסוים למרכז היישוב */
  function nearestUnit(t, group) {
    const c = GEO.center[t.n];
    const n = c && GeoCalc.nearest(c, group, 1)[0];
    return n ? { name: n.u[ClalitData.F.name].trim(), city: n.u[ClalitData.F.city], km: r1(n.km), unit: n.u } : null;
  }

  /** כרטיס "כללית ביישוב מול הקופה": מספרים להשוואה, המרפאה הקרובה ותובנות */
  function townCard(townName, fund) {
    const t = TownInsights.findTown(townName);
    if (!t) return null;
    const cl = t.cl || {}, rv = rival(t, fund);
    const metrics = [
      { label: 'מרפאות ראשוניות', ours: cl.prim || 0, theirs: rv && rv.c },
      { label: 'בתי מרקחת', ours: cl.ph || 0, theirs: rv && rv.ph },
      { label: 'מוקד רפואה דחופה', ours: cl.u || 0, theirs: rv && rv.u, note: rv && rv.uo && rv.uo.every((o) => o === 'בהסדר') ? 'אצלם: בהסדר' : '' },
      { label: 'מרפאות פתוחות בערב', ours: cl.eve || 0, theirs: null }
    ];
    const ins = TownInsights.analyze(t.n, fund);
    return { t, metrics, near: nearestUnit(t, 'primary'), ins, fundName: U.FUND_NAMES[fund] };
  }

  /** משלים מקומות פתוחים בתסריט */
  const fill = (s, town) => s.replaceAll('[יישוב]', town).replaceAll('[יישוב/אירוע]', town).replaceAll('[מנהלת]', 'המחוז');

  /** פתיחה לפי הערוץ (מוקד / שטח) */
  function openLine(ctx) { return fill(SCRIPTS.channels[ctx.channel].open, ctx.town); }

  /** שאלת הגילוי: משפט מותאם ליישוב ולקופה + שאלה פתוחה */
  function discoverLines(ctx) {
    const ins = TownInsights.analyze(ctx.town, ctx.fund);
    return [ins ? ins.opener : `לאן אתם נוסעים היום לרופא?`, 'מה הכי מפריע לך היום בשירות הרפואי?'];
  }

  /** משפט "מה יש אצלנו" לכאב אחד, עם נתוני היישוב */
  function painLines(painId, ctx) {
    const p = SCRIPTS.pains.find((x) => x.id === painId);
    const t = TownInsights.findTown(ctx.town);
    if (!p || !t) return [];
    const fundName = U.FUND_NAMES[ctx.fund];
    const lines = [];
    if (painId === 'wait') {
      const w = ctx.fund === 'mac' && (t.macW || [])[0];
      if (w) lines.push(`חציון ההמתנה ל${w[0]} במכבי ב${t.n} הוא ${w[1]} ימים.`);
      lines.push(p.offer);
    } else if (painId === 'far') {
      const n = nearestUnit(t, 'primary');
      if (n) lines.push(n.km < 1 ? `מרפאת כללית "${n.name}" נמצאת ממש כאן ב${n.city}.` : `מרפאת כללית הקרובה, "${n.name}" ב${n.city}, נמצאת כ-${n.km} ק"מ ממרכז ${t.n}.`);
      lines.push(p.offer);
    } else if (painId === 'night') {
      const cl = t.cl || {};
      if (cl.u) lines.push(`ב${t.n} יש לכללית מוקד רפואה דחופה משלה.`);
      else { const u = nearestUnit(t, 'urgent'); if (u) lines.push(`מוקד הרפואה הדחופה הקרוב של כללית: "${u.name}" ב${u.city}, כ-${u.km} ק"מ.`); }
      if (cl.eve) lines.push(`${cl.eve === 1 ? 'מרפאה אחת' : cl.eve + ' מרפאות'} של כללית ב${t.n} פתוחות גם בערב.`);
      lines.push('ובלילה ובשבת: כללית NEXT, רופא בווידאו מהבית.');
    } else lines.push(p.offer);
    const aud = SCRIPTS.audiences.find((a) => a.id === ctx.audience);
    // משפט לקהל היעד – רק אם הוא מוסיף משהו חדש (לא חוזר על NEXT, למשל)
    const extra = aud && aud.push.find((x) => !lines.some((l) => (x.includes('NEXT') && l.includes('NEXT')) || l === x));
    if (extra && lines.length < 4) lines.push(extra);
    return lines.filter(Boolean).map((l) => l.replaceAll('[קופה]', fundName));
  }

  /** תשובה להתנגדות מתוך מאגר ההתנגדויות */
  function objection(says) {
    const o = (window.OBJECTIONS || []).find((x) => x.says === says);
    return o ? { says: o.says, ans: o.ans, ask: o.ask, tag: o.tag } : null;
  }

  /** סגירה עם תאריך */
  function closeLines(ctx) {
    const w = U.currentWindow();
    return [
      `מי שמגיש עד ${U.longDate(w.deadline)} עובר לכללית ב-${U.longDate(w.effective)}.`,
      'בביטוח המשלים: מצטרפים תוך 90 יום ברובד מקביל, והוותק נשמר.',
      SCRIPTS.channels[ctx.channel].close
    ];
  }

  /** הודעת ההמשך למבוטח – נבנית ממה שעלה בשיחה */
  function message(ctx, got) {
    const t = TownInsights.findTown(ctx.town), w = U.currentWindow();
    const n = t && nearestUnit(t, 'primary');
    const lines = ['שלום, כאן [השם שלי] מכללית מחוז שרון-שומרון 🙂', 'כמו שדיברנו, אלה הפרטים:'];
    if (n) lines.push(`• מרפאת כללית הקרובה: ${n.name}, ${n.city}`);
    if (got.includes('night') && t) {
      if (t.cl && t.cl.u) lines.push(`• מוקד רפואה דחופה של כללית ב${t.n}, וכללית NEXT בערב ובשבת`);
      else lines.push('• בערב ובשבת: מוקדי כללית וכללית NEXT מהבית');
    }
    if (got.includes('price')) lines.push('• ביטוח משלים: אשמח לשלוח את חישוב החיסכון למשפחה');
    if (got.includes('wait')) lines.push('• נשמח לבדוק יחד תור למומחה במרפאה הקרובה');
    lines.push('• מגישים בקשת מעבר באתר ביטוח לאומי: btl.gov.il');
    lines.push(`• הגשה עד ${U.shortDate(w.deadline)} – המעבר בתוקף מ-${U.shortDate(w.effective)}`);
    lines.push('• ביטוח משלים: מצטרפים תוך 90 יום ברובד מקביל והוותק נשמר');
    lines.push('אשמח לעזור בכל שאלה.');
    return lines.join('\n');
  }

  window.CallFlow = { townCard, openLine, discoverLines, painLines, objection, closeLines, message };
})();
