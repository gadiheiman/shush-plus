/* liveCall.js – "שיחה חיה": תסריט שמתקדם ומתפצל לפי תשובות המבוטח.
   יישוב וקופה נבחרים פעם אחת למעלה (משותפים לכל האפליקציה דרך Store),
   כל משפט נבנה מנתוני היישוב, ושאר הכלים (מחשבון, מרפאה קרובה, התנגדויות, איך עוברים)
   הם קישורים בתוך השיחה שנפתחים בלשונית חדשה. */
(function () {
  const { h } = DOM;

  /* מצב השיחה – נשמר בזיכרון בלבד (לא נשמרים פרטי מבוטח) */
  const S = { step: 'open', got: [], pain: null, obj: null, audience: 'family', started: Date.now() };
  let tick = null;

  /** איפוס לשיחה חדשה */
  function reset() { Object.assign(S, { step: 'open', got: [], pain: null, obj: null, started: Date.now() }); }

  /** קישור שנפתח בלשונית חדשה (אותו יישוב ואותה קופה, כי ה-Store משותף) */
  function tabLink(view, icon, label, before) {
    const a = h('a', { class: 'lc-link', href: '#' + view, target: '_blank', rel: 'noopener' },
      h('span', { 'aria-hidden': 'true' }, icon), ' ', label, h('span', { class: 'lc-ext', 'aria-hidden': 'true' }, ' ↗'),
      h('span', { class: 'sr-only' }, ' (נפתח בלשונית חדשה)'));
    a.addEventListener('click', () => { before && before(); Analytics.event('call-link', view); });
    return a;
  }

  /** קישור להתנגדות מסוימת במסך ההתנגדויות */
  const objLink = (says, label = 'עוד תשובות להתנגדות') =>
    tabLink('objections', '🛡️', label, () => Store.set({ objFocus: { view: 'objections', says } }));

  /** כפתור תשובה של המבוטח */
  function answerBtn(a, onPick) {
    const b = h('button', { type: 'button', class: 'lc-ans' }, a.icon ? h('span', { 'aria-hidden': 'true' }, a.icon + ' ') : null, a.name);
    b.addEventListener('click', () => { Analytics.event('call-answer', a.id); onPick(a); });
    return b;
  }

  /** שורת "מה המבוטח ענה?" */
  const answers = (title, list, onPick) =>
    h('div', { class: 'lc-answers' }, h('p', { class: 'lc-q' }, title), h('div', { class: 'lc-ans-row' }, list.map((a) => answerBtn(a, onPick))));

  /** משפטים לומר בקול */
  const sayBlock = (lines) => h('div', { class: 'lc-say' }, lines.map((l) => h('p', null, l)));

  /** סרגל התקדמות */
  function progress() {
    const order = CALL_FLOW.steps.map((s) => s.id);
    const map = { obj: 'discover', later: 'open', done: 'close' };
    const idx = order.indexOf(map[S.step] || S.step);
    return h('ol', { class: 'lc-progress', 'aria-label': 'שלבי השיחה' },
      CALL_FLOW.steps.map((s, i) => h('li', { class: i < idx ? 'done' : i === idx ? 'now' : '', 'aria-current': i === idx ? 'step' : null }, h('span', null, s.name))));
  }

  /** מה קורה כשבוחרים כאב או התנגדות */
  function pickPain(a, redraw) {
    if (a.obj || a.says) { S.obj = a.obj || a.says; S.step = 'obj'; }
    else { S.pain = a.id; if (!S.got.includes(a.id)) S.got.push(a.id); S.step = 'offer'; }
    redraw();
  }

  /** כרטיס הצעד הנוכחי */
  function stepCard(ctx, redraw) {
    const go = (step) => () => { S.step = step; redraw(); };
    const nav = (...btns) => h('div', { class: 'lc-nav' }, btns);
    const btn = (label, fn, primary) => { const b = h('button', { type: 'button', class: `btn btn-sm ${primary ? 'btn-primary' : 'btn-ghost'}` }, label); b.addEventListener('click', fn); return b; };
    const painsAndObj = [...SCRIPTS.pains.map((p) => ({ id: p.id, name: p.name, icon: p.icon })), ...CALL_FLOW.objections];
    let body;
    switch (S.step) {
      case 'open':
        body = [h('h2', { class: 'lc-step-t' }, '1 · פתיחה'), sayBlock([CallFlow.openLine(ctx)]),
          h('p', { class: 'tip' }, '💡 מחייכים גם בטלפון. שואלים לשמו ומשתמשים בו.'),
          answers('מה המבוטח ענה?', CALL_FLOW.openAnswers, (a) => (a.obj ? pickPain(a, redraw) : go(a.to)()))];
        break;
      case 'discover':
        body = [h('h2', { class: 'lc-step-t' }, '2 · גילוי'), sayBlock(CallFlow.discoverLines(ctx)),
          h('p', { class: 'tip' }, '💡 שואלים ושותקים. נותנים לו לספר.'),
          answers('מה הכי מפריע לו? (אפשר לחזור ולבחור עוד)', painsAndObj, (a) => pickPain(a, redraw))];
        break;
      case 'offer': {
        const p = SCRIPTS.pains.find((x) => x.id === S.pain);
        body = [h('h2', { class: 'lc-step-t' }, `3 · מה יש אצלנו · ${p.icon} ${p.name}`), sayBlock(CallFlow.painLines(S.pain, ctx)),
          h('div', { class: 'lc-links' }, (CALL_FLOW.painLinks[S.pain] || []).map(([v, i, l]) => tabLink(v, i, l))),
          h('p', { class: 'tip' }, '💡 מראים, לא רק מספרים: כתובת, שעות, תור פנוי.'),
          nav(btn('➕ עלה עוד נושא', go('discover')), btn('לסגירה ←', go('close'), true))];
        break;
      }
      case 'obj': {
        const o = CallFlow.objection(S.obj);
        body = [h('h2', { class: 'lc-step-t' }, `התנגדות · "${S.obj}"`),
          o ? sayBlock([o.ans, o.ask ? `ושאלה בחזרה: ${o.ask}` : null].filter(Boolean)) : h('p', null, 'לא נמצאה תשובה מוכנה.'),
          h('div', { class: 'lc-links' }, objLink(S.obj)),
          nav(btn('↩ חזרה לגילוי', go('discover')), btn('לסגירה ←', go('close'), true))];
        break;
      }
      case 'close':
        body = [h('h2', { class: 'lc-step-t' }, '4 · סגירה עם תאריך'), sayBlock(CallFlow.closeLines(ctx)),
          h('div', { class: 'lc-links' }, tabLink('switch', '📅', 'איך עוברים, צעד אחר צעד')),
          answers('מה המבוטח ענה?', [...CALL_FLOW.closeAnswers, ...CALL_FLOW.objections.filter((o) => ['think', 'spouse', 'bureau'].includes(o.id))],
            (a) => (a.to ? go(a.to)() : pickPain(a, redraw)))];
        break;
      case 'later':
        body = [h('h2', { class: 'lc-step-t' }, 'לא עכשיו'),
          sayBlock(['אין בעיה בכלל. מתי נוח לך שאחזור אליך? אשלח בינתיים הודעה קצרה עם הפרטים.']),
          nav(btn('↻ שיחה חדשה', () => { reset(); redraw(); }, true))];
        break;
      default: // done
        body = [h('h2', { class: 'lc-step-t' }, '✔ סיום השיחה'),
          h('p', null, 'הודעת ההמשך מוכנה בצד. שולחים רק למי שהסכים לקבל הודעה.'),
          nav(btn('↻ שיחה חדשה', () => { reset(); redraw(); }, true))];
    }
    return h('section', { class: 'card lc-step', 'aria-live': 'polite' }, progress(), ...body);
  }

  /** כרטיס "כללית ביישוב מול הקופה" */
  function townCard(ctx) {
    const d = CallFlow.townCard(ctx.town, ctx.fund);
    if (!d) return h('section', { class: 'card' }, h('p', null, 'בוחרים יישוב למעלה כדי לראות את היתרונות.'));
    const tile = (m) => {
      const win = m.theirs != null && m.ours > m.theirs;
      return h('div', { class: `lc-metric${win ? ' win' : ''}` },
        h('b', null, m.ours), h('span', null, m.label),
        m.theirs != null ? h('small', null, `${d.fundName}: ${m.theirs}${m.note ? ' (' + m.note + ')' : ''}`) : null);
    };
    const near = d.near ? h('button', { type: 'button', class: 'lc-near' }, '📍 הקרובה: ', h('strong', null, d.near.name), ` · ${d.near.city}${d.near.km >= 1 ? ` · ${d.near.km} ק"מ` : ''}`) : null;
    if (near) near.addEventListener('click', () => ClinicFinder.showUnit(d.near.unit));
    return h('section', { class: 'card lc-town' },
      h('div', { class: 'card-row' }, h('h2', { class: 'card-title' }, `⭐ כללית ב${d.t.n}${ctx.fund !== 'unk' ? ` מול ${d.fundName}` : ''}`),
        tabLink('town', '🏘️', `כל יתרונות ${d.t.n}`)),
      h('div', { class: 'lc-metrics' }, d.metrics.map(tile)),
      near,
      d.ins ? h('ul', { class: 'lc-facts' }, d.ins.bullets.slice(0, 2).map((b) => h('li', null, b))) : null,
      d.ins ? h('p', { class: 'fine' }, 'מקור: ', U.srcLink(d.ins.src)) : null);
  }

  /** מה עלה בשיחה + הודעת ההמשך */
  function sidePanel(ctx) {
    const msg = CallFlow.message(ctx, S.got);
    const enc = encodeURIComponent(msg);
    const got = S.got.map((id) => SCRIPTS.pains.find((p) => p.id === id)).filter(Boolean);
    return h('aside', { class: 'lc-side' },
      h('section', { class: 'card' }, h('h2', { class: 'card-title' }, '🧩 מה עלה בשיחה'),
        got.length ? h('div', { class: 'lc-got' }, got.map((p) => h('span', { class: 'pill pill-good' }, `${p.icon} ${p.name}`)))
          : h('p', { class: 'fine' }, 'כאן יופיעו הנושאים שהמבוטח העלה.')),
      h('section', { class: 'card lc-msg' }, h('h2', { class: 'card-title' }, '📲 הודעת המשך'),
        h('pre', { class: 'msg-text' }, msg),
        h('div', { class: 'row-gap' },
          h('a', { class: 'btn btn-primary btn-sm', href: `https://wa.me/?text=${enc}`, target: '_blank', rel: 'noopener' }, 'וואטסאפ'),
          h('a', { class: 'btn btn-ghost btn-sm', href: `sms:?&body=${enc}` }, 'SMS'),
          DOM.copyBtn(msg, 'העתקה')),
        h('p', { class: 'fine' }, 'שולחים רק למי שהסכים לקבל הודעה.')),
      h('details', { class: 'card rules' }, h('summary', null, '⚖️ כללי הגינות'),
        h('ul', null, SCRIPTS.rules.map(([a, b]) => h('li', null, h('strong', null, a + ': '), b)))));
  }

  /** סרגל ההקשר: יישוב, קופה, קהל, ערוץ, שעון וימים להגשה */
  function contextBar(rerender) {
    const clock = h('output', { class: 'lc-clock', 'aria-label': 'משך השיחה' }, '00:00');
    clearInterval(tick);
    tick = setInterval(() => {
      if (!document.body.contains(clock)) { clearInterval(tick); return; }
      const s = Math.floor((Date.now() - S.started) / 1000);
      clock.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      clock.classList.toggle('timer-long', s > 180);
    }, 1000);
    const newCall = h('button', { type: 'button', class: 'btn btn-ghost btn-sm' }, '↻ שיחה חדשה');
    newCall.addEventListener('click', () => { reset(); rerender(); });
    // הימים שנשארו להגשה כבר מופיעים בכותרת העליונה, לכן לא חוזרים עליהם כאן
    return h('section', { class: 'card lc-ctx' },
      h('div', { class: 'lc-ctx-main' }, UI.townPicker(rerender, 'lc-town'), UI.fundPicker(rerender)),
      h('details', { class: 'lc-more' }, h('summary', null, '👤 מי המבוטח, ומאיזה ערוץ'),
        h('div', { class: 'field' }, h('span', { class: 'field-label' }, 'מי המבוטח?'),
          UI.chips({ label: 'קהל', items: SCRIPTS.audiences, value: S.audience, onChange: (id) => { S.audience = id; rerender(); } })),
        h('div', { class: 'field' }, h('span', { class: 'field-label' }, 'אני:'),
          UI.chips({ label: 'ערוץ', value: Store.get('channel'),
            items: Object.entries(SCRIPTS.channels).map(([id, c]) => ({ id, name: c.name, icon: c.icon })),
            onChange: (id) => { Store.set({ channel: id }); rerender(); } }))),
      h('div', { class: 'lc-status' }, h('span', null, '⏱ ', clock), newCall));
  }

  Router.register({
    id: 'call', title: 'שיחה חיה', icon: '🎧', color: 'blue',
    render(el) {
      const rerender = () => { const y = window.scrollY; DOM.clear(el); this.render(el); window.scrollTo(0, y); };
      const ctx = () => ({ town: Store.get('town'), fund: Store.get('fund'), channel: Store.get('channel'), audience: S.audience });
      const main = h('div', { class: 'lc-main' });
      const side = h('div', { class: 'lc-side-wrap' });
      // ציור חלקי: הצעד והצד מתעדכנים בלי לבנות מחדש את סרגל ההקשר (שומר על הפוקוס)
      const draw = () => {
        const c = ctx();
        DOM.clear(main).append(stepCard(c, draw), townCard(c));
        DOM.clear(side).append(sidePanel(c));
      };
      // בלי כותרת גדולה: הלשונית "שיחה חיה" כבר אומרת איפה אנחנו, והתסריט עולה למעלה
      el.append(
        h('h1', { class: 'sr-only' }, 'שיחה חיה'),
        contextBar(rerender),
        h('p', { class: 'fine lc-hint' }, 'לוחצים על מה שהמבוטח עונה, והתסריט ממשיך לפיו. קישורים עם ↗ נפתחים בלשונית חדשה, על אותו יישוב ואותה קופה.'),
        h('div', { class: 'lc-grid' }, main, side));
      draw();
    }
  });
})();
