/* components.js — רכיבי דף המכירה. כל פונקציה מציירת רכיב אחד לתוך אלמנט יעד */
(function () {
  const { S, tier, esc, tierCount, byName } = window.Core;

  /* ---------- כותרת ראשית: מונה היישובים הריקים ---------- */
  function renderHeroStat(el) {
    const c = tierCount(S);
    el.innerHTML = `<b>${c.none}</b><span>מתוך ${S.length} יישובים במחוז</span><em>אין למאוחדת אף שירות רפואי רשום</em>`;
  }

  /* ---------- רצועת כיסוי: אריח קטן לכל יישוב ---------- */
  function renderDots(el) {
    const order = { clinic: 0, some: 1, none: 2 };
    el.innerHTML = [...S].sort((a, b) => order[tier(a)] - order[tier(b)])
      .map(r => `<i class="dot d-${tier(r)}" title="${esc(r.n)}"></i>`).join('');
  }

  /* ---------- שלושת המסרים ---------- */
  function renderMessages(el, items) {
    el.innerHTML = items.map((m, i) => `<article class="msg">
      <span class="msg-k">מסר ${i + 1} · ${m.k}</span>
      <div class="msg-big"><b>${m.big}</b><span>${m.unit}</span></div>
      <p>${m.t}</p></article>`).join('');
  }

  /* ---------- פלחי יעד ---------- */
  function renderSegments(el, items, onTown) {
    el.innerHTML = items.map(s => `<article class="seg ${s.p === 'זירה תחרותית' ? 'seg-hot' : ''}">
      <span class="seg-p">${s.p}</span><h3>${s.h}</h3>
      <p class="seg-fact">${s.fact}</p>
      <blockquote>${s.say}</blockquote>
      <p class="seg-who"><b>למי לפנות:</b> ${s.who}</p>
      <div class="seg-towns">${s.towns.map(t => `<button type="button" data-n="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    </article>`).join('');
    el.addEventListener('click', e => { const b = e.target.closest('button[data-n]'); if (b) onTown(b.dataset.n); });
  }

  /* ---------- בודק יישוב: מחולל משפט מכירה ---------- */
  /** התאריך הרחוק ביותר של "תור ראשון" במעבדות היישוב */
  function latestLab(r) {
    const months = { 'ינואר': 1, 'פברואר': 2, 'מרץ': 3, 'אפריל': 4, 'מאי': 5, 'יוני': 6, 'יולי': 7, 'אוגוסט': 8, 'ספטמבר': 9, 'אוקטובר': 10, 'נובמבר': 11, 'דצמבר': 12 };
    let best = null;
    (r.lb || []).forEach(l => {
      const m = (l[2] || '').match(/תור:(\d+) (\S+) (\d{4})/); if (!m) return;
      const v = +m[3] * 10000 + (months[m[2]] || 0) * 100 + +m[1];
      if (!best || v > best.v) best = { v, txt: `${m[1]} ${m[2]} ${m[3]}` };
    });
    return best;
  }

  /** בניית המשפט לפי רמת הכיסוי */
  function pitchFor(r) {
    const t = tier(r), cl = (r.cl || []).length, lb = (r.lb || []).length;
    if (t === 'none') return { level: 'חזק מאוד', cls: 'lv-hi',
      line: `ב${r.n} אין למאוחדת מרפאה, מעבדה, רופא או מטפל. כל טיפול של מבוטח מאוחדת מתחיל בנסיעה ליישוב אחר.` + (r.ph ? ` (יש ביישוב בית מרקחת בהסדר שלה.)` : ''),
      tip: 'פתחו בשאלה: "לאן את/ה נוסע/ת היום לבדיקת דם?"' };
    if (t === 'some') return { level: 'חזק', cls: 'lv-hi',
      line: `ב${r.n} אין מרפאת מאוחדת. רשומים רק ${[r.doc ? r.doc + ' רופאים' : '', r.in ? r.in + ' מטפלים או מכונים' : '', lb ? lb + ' נקודות מעבדה' : ''].filter(Boolean).join(' ו-')}, רובם עצמאיים.`,
      tip: 'הדגישו רופא משפחה, אחות ומעבדה תחת קורת גג אחת.' };
    const lab = latestLab(r);
    const few = cl <= 2 && (r.doc || 0) >= 9;
    return { level: few ? 'בינוני' : 'נמוך', cls: few ? 'lv-mid' : 'lv-lo',
      line: `ב${r.n} יש למאוחדת ${cl} ${cl === 1 ? 'מרפאה' : 'מרפאות'}, ${lb} ${lb === 1 ? 'נקודת מעבדה' : 'נקודות מעבדה'} ו-${r.doc || 0} רשומות רופאים.` +
        (lab ? ` התור הפנוי הרחוק ביותר במעבדה שלה כאן היה ${lab.txt}.` : ''),
      tip: few ? 'הכיסוי דליל ביחס לגודל היישוב. דברו על זמינות ועל זמני המתנה.' : 'כאן מאוחדת נוכחת. דברו על מומחים, דימות ובית חולים, לא על מרחק.' };
  }

  function renderChecker(el, name) {
    const r = byName(name);
    if (!r) { el.innerHTML = ''; return; }
    const p = pitchFor(r);
    el.innerHTML = `<div class="chk-head"><h3>${esc(r.n)}</h3><span class="lv ${p.cls}">פוטנציאל מעבר: ${p.level}</span></div>
      <p class="chk-line">${esc(p.line)}</p>
      <p class="chk-tip"><b>איך לפתוח:</b> ${esc(p.tip)}</p>
      <div class="chk-meta"><span>מרפאות <b>${(r.cl || []).length}</b></span><span>מעבדה <b>${(r.lb || []).length}</b></span><span>רופאים <b>${r.doc || 0}</b></span><span>מטפלים ומכונים <b>${r.in || 0}</b></span></div>`;
  }

  /* ---------- תסריט, התנגדויות, כללים ---------- */
  function renderScript(el, steps) {
    el.innerHTML = steps.map(([h, t], i) => `<li><span class="step-n">${i + 1}</span><div><h3>${h}</h3><p>${t}</p></div></li>`).join('');
  }
  function renderObjections(el, items) {
    el.innerHTML = items.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('');
  }
  function renderRules(el, items) { el.innerHTML = items.map(t => `<li>${t}</li>`).join(''); }

  window.SalesUI = { renderHeroStat, renderDots, renderMessages, renderSegments, renderChecker, renderScript, renderObjections, renderRules };
})();
