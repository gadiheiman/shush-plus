/* liveCall.js – "קוקפיט שיחה" לנציג בטלפון.
   למעלה: יישוב, קופה ושלושה טיעונים מנצחים ליישוב. במרכז: טלפרומפטר "מה להגיד עכשיו" וכרטיס נתונים חי.
   למטה: לוח "המבוטח אומר…" (מקשים 1–9 במחשב), הכלים המלאים בלשונית חדשה, וסיכום למבוטח.
   השיחה לא בסדר קבוע – הנציג לוחץ על מה שהמבוטח אומר, בכל סדר. */
(function () {
  const { h } = DOM;

  /* מצב השיחה – בזיכרון בלבד, בלי פרטי מבוטח */
  const S = { cur: { kind: 'reply', id: 'open' }, path: [], said: new Set(), got: [], showMsg: false };
  let redrawAll = null;   // ציור מחדש של המסך הפעיל (לקיצורי המקלדת)

  /** איפוס לשיחה חדשה */
  function reset() { Object.assign(S, { cur: { kind: 'reply', id: 'open' }, path: [], said: new Set(), got: [], showMsg: false }); }

  const replyById = (id) => CALL_FLOW.replies.find((r) => r.id === id);

  /** בחירה: תשובה של המבוטח או טיעון מנצח – מעדכן את השביל ואת מה שעלה */
  function choose(kind, id, label) {
    S.cur = { kind, id };
    const last = S.path[S.path.length - 1];
    if (!last || last.id !== id) S.path.push({ kind, id, label });
    if (S.path.length > 7) S.path = S.path.slice(-7);
    const r = kind === 'reply' && replyById(id);
    if (r && r.type === 'pain' && !S.got.includes(id)) S.got.push(id);
    if (kind === 'win') S.said.add(id);
    Analytics.event('call-' + kind, id);
  }

  /** קישור שנפתח בלשונית חדשה (אותו יישוב ואותה קופה, כי ה-Store משותף) */
  function tabLink([view, icon, label], before) {
    const a = h('a', { class: 'ck-link', href: '#' + view, target: '_blank', rel: 'noopener' },
      h('span', { 'aria-hidden': 'true' }, icon + ' '), label, h('span', { 'aria-hidden': 'true' }, ' ↗'),
      h('span', { class: 'sr-only' }, ' (נפתח בלשונית חדשה)'));
    a.addEventListener('click', () => { before && before(); Analytics.event('call-link', view); });
    return a;
  }

  /** בורר מקטעים (קופה / ערוץ) */
  function segmented(label, items, value, onPick) {
    return h('div', { class: 'ck-seg', role: 'radiogroup', 'aria-label': label }, items.map(([id, name]) => {
      const b = h('button', { type: 'button', role: 'radio', 'aria-checked': String(id === value), class: id === value ? 'on' : '' }, name);
      b.addEventListener('click', () => onPick(id));
      return b;
    }));
  }

  /** שדה יישוב גדול עם השלמה אוטומטית */
  function townField(onChange) {
    const input = h('input', { class: 'ck-town-in', id: 'ck-town', value: Store.get('town'), 'aria-label': 'יישוב המבוטח', placeholder: 'יישוב…', autocomplete: 'off', enterkeyhint: 'search' });
    const commit = (v) => {
      if (!TownInsights.findTown(v)) { input.setAttribute('aria-invalid', 'true'); return; }
      input.setAttribute('aria-invalid', 'false'); input.blur();
      if (v !== Store.get('town')) { Store.set({ town: v }); Analytics.event('town-search', v); onChange(); }
    };
    // העטיפה נבנית לפני ההשלמה האוטומטית, כי היא נצמדת לאב של השדה
    const wrap = h('label', { class: 'ck-town' }, h('span', { 'aria-hidden': 'true' }, '📍'), input);
    Autocomplete.attach(input, () => TOWNS.map((t) => t.n), commit);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.defaultPrevented) { e.preventDefault(); commit(input.value.trim()); } });
    input.addEventListener('focus', () => input.select());
    return wrap;
  }

  /** הרצועה העליונה: יישוב, קופה, ערוץ, שיחה חדשה + שלושה טיעונים מנצחים */
  function topBand(x, rerender, redraw) {
    const newCall = h('button', { type: 'button', class: 'btn btn-ghost btn-sm ck-new' }, '↺ שיחה חדשה');
    newCall.addEventListener('click', () => { reset(); rerender(); });
    const winsEl = h('div', { class: 'ck-wins' });
    const drawWins = () => DOM.clear(winsEl).append(...(x ? CallFlow.wins(x) : []).map((w) => {
      const said = S.said.has(w.id);
      const b = h('button', { type: 'button', class: `ck-win${said ? ' said' : ''}`, 'aria-pressed': String(said), title: 'לחיצה מעבירה את הטיעון לטלפרומפטר' },
        h('b', null, w.big), h('span', null, w.sub), said ? h('i', { class: 'ck-said' }, '✓ נאמר') : null);
      b.addEventListener('click', () => { choose('win', w.id, w.big); redraw(); });
      return b;
    }));
    drawWins();
    return {
      el: h('section', { class: 'ck-top' },
        h('div', { class: 'ck-row' },
          townField(rerender),
          segmented('הקופה של המבוטח', SCRIPTS.funds.map((f) => [f.id, f.name]), Store.get('fund'), (id) => { Store.set({ fund: id }); rerender(); }),
          segmented('ערוץ', Object.entries(SCRIPTS.channels).map(([id, c]) => [id, c.name]), Store.get('channel'), (id) => { Store.set({ channel: id }); rerender(); }),
          newCall),
        h('p', { class: 'ck-wins-t' }, x ? `💪 3 הטיעונים החזקים ב${x.t.n}${x.fund !== 'unk' ? ` מול ${x.fundName}` : ''}` : 'בוחרים יישוב'),
        winsEl),
      drawWins
    };
  }

  /** התוכן הנוכחי: מה להגיד + כרטיס נתונים */
  function current(x) {
    if (S.cur.kind === 'win') {
      const w = CallFlow.wins(x).find((v) => v.id === S.cur.id);
      if (w) return { say: w.say, next: 'הבא: שואלים "מה הכי מפריע לך היום?"', fact: { title: 'הטיעון', big: w.big, lines: [w.sub], link: ['town', '🏘️', `כל נתוני ${x.t.n}`] } };
      S.cur = { kind: 'reply', id: 'open' };
    }
    return CallFlow.reply(replyById(S.cur.id), x);
  }

  /** טלפרומפטר + כרטיס נתונים */
  function stage(x, redraw) {
    const c = current(x);
    const crumb = h('ol', { class: 'ck-crumb', 'aria-label': 'מה היה בשיחה' },
      S.path.length ? S.path.map((p) => {
        const b = h('button', { type: 'button', class: p.id === S.cur.id ? 'now' : '' }, p.label);
        b.addEventListener('click', () => { S.cur = { kind: p.kind, id: p.id }; redraw(); });
        return h('li', null, b);
      }) : h('li', { class: 'ck-crumb-hint' }, 'השיחה מתחילה בפתיחה'));
    const f = c.fact;
    return h('div', { class: 'ck-stage' },
      h('section', { class: 'ck-tp', 'aria-live': 'polite', 'aria-label': 'מה להגיד עכשיו' },
        crumb,
        h('p', { class: `ck-say${c.say.length > 230 ? ' long' : ''}` }, c.say),
        h('p', { class: 'ck-next' }, '➜ ', c.next)),
      h('aside', { class: 'ck-fact', 'aria-label': 'נתונים' },
        h('h3', null, f.title),
        h('p', { class: 'ck-fact-big' }, f.big),
        ...f.lines.map((l) => h('p', { class: 'ck-fact-l' }, l)),
        f.link ? tabLink(f.link, f.link[0] === 'objections' && S.cur.kind === 'reply'
          ? () => Store.set({ objFocus: { view: 'objections', says: replyById(S.cur.id).says } }) : null) : null));
  }

  /** לוח "המבוטח אומר…" */
  function pad(redraw) {
    return h('section', { class: 'ck-pad', 'aria-label': 'המבוטח אומר' },
      h('h2', null, 'המבוטח אומר…', h('small', null, ' במחשב: מקשי 1–9')),
      h('div', { class: 'ck-tiles' }, CALL_FLOW.replies.map((r, i) => {
        const on = S.cur.kind === 'reply' && S.cur.id === r.id;
        const b = h('button', { type: 'button', class: `ck-tile t-${r.type}${on ? ' on' : ''}${S.got.includes(r.id) ? ' got' : ''}`, 'aria-pressed': String(on), 'aria-keyshortcuts': i < 9 ? String(i + 1) : null },
          i < 9 ? h('span', { class: 'ck-key', 'aria-hidden': 'true' }, i + 1) : null,
          h('span', { 'aria-hidden': 'true' }, r.icon), ' ', r.name);
        b.addEventListener('click', () => { choose('reply', r.id, r.name); redraw(); });
        return b;
      })));
  }

  /** תחתית: הכלים המלאים + סיכום למבוטח */
  function dock(x, redraw) {
    const toggle = h('button', { type: 'button', class: 'btn btn-primary btn-sm ck-sum-btn', 'aria-expanded': String(S.showMsg) }, S.showMsg ? '✕ סגירת הסיכום' : '📲 סיכום למבוטח');
    toggle.addEventListener('click', () => { S.showMsg = !S.showMsg; redraw(); });
    const links = CALL_FLOW.dock.map((d) => tabLink([d[0], d[1], d[2].replace('[יישוב]', x.t.n)]));
    const topics = S.got.map((id) => replyById(id)).filter(Boolean);
    let panel = null;
    if (S.showMsg) {
      const msg = CallFlow.message(x, S.got), enc = encodeURIComponent(msg);
      panel = h('section', { class: 'card ck-msg' },
        h('pre', { class: 'msg-text' }, msg),
        h('div', { class: 'row-gap' },
          h('a', { class: 'btn btn-primary btn-sm', href: `https://wa.me/?text=${enc}`, target: '_blank', rel: 'noopener' }, 'וואטסאפ'),
          h('a', { class: 'btn btn-ghost btn-sm', href: `sms:?&body=${enc}` }, 'SMS'),
          DOM.copyBtn(msg, 'העתקה')),
        h('p', { class: 'fine' }, 'שולחים רק למי שהסכים לקבל הודעה.'));
    }
    return h('div', null,
      h('nav', { class: 'ck-dock', 'aria-label': 'כלים בלשונית חדשה' }, ...links, toggle),
      h('p', { class: 'ck-sumline' }, 'בסיכום: ', topics.length ? topics.map((r) => r.name).join(' · ') + ' · ' : '', 'המרפאה הקרובה · מועד ההגשה'),
      panel);
  }

  /** קיצורי מקלדת 1–9 (רק כשהמסך פתוח ולא מקלידים בשדה) */
  document.addEventListener('keydown', (e) => {
    if (!redrawAll || !document.querySelector('.ck') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName)) return;
    const n = Number(e.key);
    if (n >= 1 && n <= 9 && CALL_FLOW.replies[n - 1]) { const r = CALL_FLOW.replies[n - 1]; choose('reply', r.id, r.name); redrawAll(); }
  });

  Router.register({
    id: 'call', title: 'קוקפיט שיחה', icon: '🎧', color: 'blue',
    render(el) {
      const rerender = () => { DOM.clear(el); this.render(el); };
      const x = CallFlow.context(Store.get('town'), Store.get('fund'), Store.get('channel'));
      const body = h('div', { class: 'ck-body' });
      // ציור חלקי: הכול חוץ משדה היישוב (שומר על הפוקוס בשדה)
      let top;
      const redraw = () => {
        if (!x) return;
        top.drawWins();
        DOM.clear(body).append(stage(x, redraw), pad(redraw), dock(x, redraw));
      };
      redrawAll = redraw;
      top = topBand(x, rerender, redraw);
      el.append(h('div', { class: 'ck' }, h('h1', { class: 'sr-only' }, 'קוקפיט שיחה'), top.el,
        x ? body : h('p', { class: 'card' }, 'בוחרים יישוב למעלה כדי להתחיל.')));
      redraw();
    }
  });
})();
