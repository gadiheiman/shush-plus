/* liveCall.js – "תסריט שיחה" זורם לנציג בטלפון.
   גיליון אחד שקוראים מלמעלה למטה: פתיחה → גילוי → התאמה → מה עוצר → סגירה.
   נתוני היישוב כתובים בתוך המשפטים (תגית ירוקה). בוחרים רק כשהמבוטח עונה, והענף נפתח במקום.
   בראש: יישוב, קופה, ערוץ, קישורים קבועים (מחשבון שב״ן, יתרונות היישוב...) ויתרונות כללית ביישוב. */
(function () {
  const { h } = DOM;

  /* מצב השיחה – בזיכרון בלבד, בלי פרטי מבוטח */
  const S = { reach: 0, open: null, pains: [], stop: null, showMsg: false };
  const reset = () => Object.assign(S, { reach: 0, open: null, pains: [], stop: null, showMsg: false });

  /** טקסט עם נתונים מובלטים: {{נתון}} → תגית ירוקה */
  function rich(s) {
    return String(s).split(/\{\{(.+?)\}\}/).map((part, i) => (i % 2 ? h('mark', { class: 'fs-d' }, part) : part));
  }

  /** קישור שנפתח בלשונית חדשה (אותו יישוב ואותה קופה, כי ה-Store משותף) */
  function tabLink([view, icon, label], before, cls = 'fs-link') {
    const a = h('a', { class: cls, href: location.href.split('#')[0] + '#' + view, target: '_blank', rel: 'noopener' },
      h('span', { 'aria-hidden': 'true' }, icon + ' '), label, h('span', { 'aria-hidden': 'true' }, ' ↗'),
      h('span', { class: 'sr-only' }, ' (נפתח בלשונית חדשה)'));
    a.addEventListener('click', () => { before && before(); Analytics.event('call-link', view); });
    return a;
  }

  /** "עוד תשובות" – חלון קופץ באותו מסך, כדי שהשיחה לא תיעלם:
      התשובה המלאה, שאלה בחזרה, ותשובות להתנגדויות נוספות באותו נושא */
  function objLink(says) {
    const b = h('button', { type: 'button', class: 'fs-link' }, h('span', { 'aria-hidden': 'true' }, '🛡️ '), 'עוד תשובות');
    b.addEventListener('click', () => {
      const all = window.OBJECTIONS || [];
      const o = all.find((x) => x.says === says);
      const same = o ? all.filter((x) => x !== o && x.tag === o.tag) : [];
      const card = (x, open) => h('details', { class: 'fs-obj', open: open || null },
        h('summary', null, `"${x.says}"`),
        h('p', null, x.ans),
        x.ask ? h('p', { class: 'fs-ask' }, '❓ שאלה בחזרה: ', h('strong', null, x.ask)) : null);
      Modal.open('🛡️ תשובות להתנגדות',
        o ? card(o, true) : h('p', null, 'לא נמצאה תשובה מוכנה.'),
        same.length ? h('h3', { class: 'fs-obj-t' }, `עוד בנושא "${o.tag}"`) : null,
        ...same.map((x) => card(x, false)),
        h('p', { class: 'fine' }, 'השיחה נשארת פתוחה מאחורי החלון. סוגרים ב-✕ או ב-Esc.'));
      Analytics.event('call-objection', says.slice(0, 30));
    });
    return b;
  }

  /** בורר מקטעים (קופה / ערוץ) */
  function segmented(label, items, value, onPick) {
    return h('div', { class: 'fs-seg', role: 'radiogroup', 'aria-label': label }, items.map(([id, name]) => {
      const b = h('button', { type: 'button', role: 'radio', 'aria-checked': String(id === value), class: id === value ? 'on' : '' }, name);
      b.addEventListener('click', () => onPick(id));
      return b;
    }));
  }

  /** שדה יישוב עם השלמה אוטומטית תוך כדי הקלדה, וכפתור ניקוי */
  function townField(onChange) {
    const input = h('input', { type: 'text', class: 'fs-town-in', id: 'fs-town', value: TownInsights.findTown(Store.get('town')) ? Store.get('town') : '',
      'aria-label': 'יישוב המבוטח', placeholder: 'מקלידים את יישוב המבוטח…', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'search' });
    const clear = h('button', { type: 'button', class: 'fs-town-x', 'aria-label': 'ניקוי היישוב', hidden: !input.value }, '✕');
    const commit = (v) => {
      if (!TownInsights.findTown(v)) { input.setAttribute('aria-invalid', 'true'); return; }
      input.setAttribute('aria-invalid', 'false'); input.blur();
      if (v !== Store.get('town')) { Store.set({ town: v }); Analytics.event('town-search', v); onChange(); }
    };
    // העטיפה נבנית לפני ההשלמה האוטומטית, כי הרשימה נצמדת לאב של השדה
    const wrap = h('div', { class: 'fs-town' }, h('span', { 'aria-hidden': 'true' }, '📍'), input, clear);
    Autocomplete.attach(input, () => TOWNS.map((t) => t.n), commit);
    input.addEventListener('input', () => { clear.hidden = !input.value; input.removeAttribute('aria-invalid'); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.defaultPrevented) { e.preventDefault(); commit(input.value.trim()); } });
    // ניקוי: מרוקן את השדה ומחזיר אליו את הפוקוס, כדי להקליד יישוב אחר מיד
    clear.addEventListener('click', () => { input.value = ''; clear.hidden = true; input.focus(); });
    return wrap;
  }

  /** ראש התסריט: יישוב, קופה, ערוץ, קישורים קבועים ויתרונות כללית ביישוב */
  function header(x, rerender) {
    const newCall = h('button', { type: 'button', class: 'btn btn-ghost btn-sm fs-new' }, '↺ שיחה חדשה');
    newCall.addEventListener('click', () => { reset(); rerender(); });
    const wins = x ? CallFlow.wins(x) : [];
    return h('section', { class: 'fs-head' },
      h('div', { class: 'fs-row' },
        townField(rerender),
        segmented('הקופה של המבוטח', SCRIPTS.funds.map((f) => [f.id, f.name]), Store.get('fund'), (id) => { Store.set({ fund: id }); rerender(); }),
        segmented('ערוץ', Object.entries(SCRIPTS.channels).map(([id, c]) => [id, c.name]), Store.get('channel'), (id) => { Store.set({ channel: id }); rerender(); }),
        newCall),
      x ? h('div', { class: 'fs-wins', role: 'group', tabindex: '0', 'aria-label': `יתרונות כללית ב${x.t.n}` },
        h('span', { class: 'fs-wins-t' }, `⭐ כללית ב${x.t.n}${x.fund !== 'unk' ? ` מול ${x.fundName}` : ''}:`),
        ...wins.map((w) => h('span', { class: 'fs-win' }, h('b', null, w.big), ' ', h('small', null, w.sub)))) : null,
      x ? h('nav', { class: 'fs-tools', 'aria-label': 'כלים בלשונית חדשה' },
        CALL_FLOW.tools.map((t, i) => tabLink([t[0], t[1], t[2].replace('[יישוב]', x.t.n)], null, i < 2 ? 'fs-tool main' : 'fs-tool'))) : null);
  }

  /** סרגל ההתקדמות */
  const progress = () => h('ol', { class: 'fs-map', 'aria-label': 'שלבי השיחה' },
    CALL_FLOW.steps.map((s, i) => h('li', { class: i <= S.reach ? 'on' : '' }, s)));

  /** נקודת הכרעה: "הוא אומר:" + אפשרויות. multi = אפשר כמה */
  function decision(label, items, selected, onPick, multi) {
    return h('div', { class: 'fs-dec' }, label ? h('p', { class: 'fs-dec-t' }, label) : null,
      h('div', { class: 'fs-opts' }, items.map((it) => {
        const on = multi ? selected.includes(it.id) : selected === it.id;
        const b = h('button', { type: 'button', class: on ? 'on' : '', 'aria-pressed': String(on) }, it.name);
        b.addEventListener('click', () => { Analytics.event('call-answer', it.id); onPick(it.id); });
        return b;
      })));
  }

  /** ענף שנפתח במקום */
  function branch({ say, ask, cue, says, link }) {
    return h('div', { class: 'fs-branch' },
      ask ? h('p', { class: 'fs-ask' }, '❓ קודם שאלה בחזרה: ', h('strong', null, ask)) : null,
      say ? h('p', { class: 'fs-say sm' }, '"', ...rich(say), '"') : null,
      cue ? h('p', { class: 'fs-cue' }, cue) : null,
      (says || link) ? h('div', { class: 'fs-links' }, says ? objLink(says) : null, link ? tabLink(link) : null) : null);
  }

  /** שלב בתסריט */
  const section = (i, title, ...kids) => h('section', { class: `fs-sec${i > S.reach ? ' dim' : ''}`, id: 'fs-s' + i, 'aria-label': title },
    h('h2', { class: 'fs-lab' }, `${i + 1} · ${title}`), ...kids);
  const say = (s) => h('p', { class: 'fs-say' }, '"', ...rich(s), '"');
  const cue = (s) => h('p', { class: 'fs-cue' }, s);

  /** גוף התסריט – חמשת השלבים */
  function body(x, redraw) {
    const go = (n) => { S.reach = Math.max(S.reach, n); redraw(n); };

    // 1. פתיחה
    const openB = S.open && S.open !== 'go' ? branch(CallFlow.openBranch(S.open, x)) : null;
    const s1 = section(0, 'פתיחה וסיבת השיחה', say(CallFlow.opener(x)), cue('👂 עוצרים ומקשיבים.'),
      decision('הוא אומר:', CALL_FLOW.openAnswers, S.open, (id) => { S.open = id; if (id === 'go') go(1); else redraw(); }), openB);

    // 2. גילוי
    const s2 = section(1, 'גילוי – 2–3 שאלות פתוחות', ...CALL_FLOW.discoverQs.map(say),
      cue('👂 שואלים ושותקים. מסמנים מה עלה (אפשר יותר מאחד):'),
      decision(null, CALL_FLOW.pains, S.pains, (id) => {
        S.pains = S.pains.includes(id) ? S.pains.filter((p) => p !== id) : [...S.pains, id];
        if (S.pains.length) go(Math.max(S.reach, 3)); else redraw();
      }, true));

    // 3. התאמה – משפט לכל כאב שסומן
    const fits = S.pains.map((id) => {
      const f = CallFlow.fit(id, x);
      return h('div', { class: 'fs-fit' },
        f.ask ? h('p', { class: 'fs-ask' }, '❓ קודם שאלה בחזרה: ', h('strong', null, f.ask)) : null,
        h('p', { class: 'fs-say sm' }, '"', ...rich(f.say), '"'),
        h('div', { class: 'fs-links' }, f.says ? objLink(f.says) : null, f.link ? tabLink(f.link) : null));
    });
    const s3 = section(2, 'התאמה – עובדה אחת לכל מה שעלה',
      ...(fits.length ? fits : [cue('כאן יופיעו המשפטים לפי מה שסימנתם בגילוי.')]));

    // 4. מה עוצר
    const st = S.stop && S.stop !== 'none' ? CALL_FLOW.stopAnswers.find((a) => a.id === S.stop) : null;
    const o = st && CallFlow.objection(st.says);
    const s4 = section(3, 'מה עוצר – לבודד את ההתנגדות', say('מה יכול לעצור אותך מלעבור?'),
      cue('⏸️ עוצרים 3 שניות. לא עונים מיד – קודם שאלה בחזרה.'),
      decision('הוא אומר:', CALL_FLOW.stopAnswers, S.stop, (id) => { S.stop = id; if (id === 'none') go(4); else { S.reach = Math.max(S.reach, 3); redraw(); } }),
      st ? branch({ ask: o && o.ask, say: o ? o.ans : '', cue: 'אחרי התשובה: "יש עוד משהו שעוצר אותך?" ואז לסגירה.', says: st.says }) : null);

    // 5. סגירה + סיכום למבוטח
    const sumBtn = h('button', { type: 'button', class: 'btn btn-primary btn-sm', 'aria-expanded': String(S.showMsg) }, S.showMsg ? '✕ סגירת הסיכום' : '📲 סיכום למבוטח');
    sumBtn.addEventListener('click', () => { S.showMsg = !S.showMsg; redraw(); });
    let msgBox = null;
    if (S.showMsg) {
      const msg = CallFlow.message(x, S.pains), enc = encodeURIComponent(msg);
      msgBox = h('div', { class: 'fs-msg' }, h('pre', { class: 'msg-text' }, msg),
        h('div', { class: 'row-gap' },
          h('a', { class: 'btn btn-primary btn-sm', href: `https://wa.me/?text=${enc}`, target: '_blank', rel: 'noopener' }, 'וואטסאפ'),
          h('a', { class: 'btn btn-ghost btn-sm', href: `sms:?&body=${enc}` }, 'SMS'),
          DOM.copyBtn(msg, 'העתקה')),
        h('p', { class: 'fine' }, 'שולחים רק למי שהסכים לקבל הודעה.'));
    }
    const s5 = section(4, 'סגירה עם צעד הבא', ...CallFlow.closeLines(x).map(say),
      h('div', { class: 'fs-links' }, tabLink(['switch', '📅', 'איך עוברים']), sumBtn), msgBox);

    return [progress(), s1, s2, s3, s4, s5];
  }

  Router.register({
    id: 'call', title: 'תסריט שיחה', icon: '🎧', color: 'blue',
    render(el) {
      const rerender = () => { DOM.clear(el); this.render(el); };
      const x = CallFlow.context(Store.get('town'), Store.get('fund'), Store.get('channel'));
      const flow = h('div', { class: 'fs-flow' });
      // ציור חלקי של התסריט (בלי הראש – שומר על הפוקוס בשדה היישוב). n = שלב להציג אחרי מעבר
      const redraw = (n) => {
        DOM.clear(flow).append(...body(x, redraw));
        if (typeof n === 'number') { const s = document.getElementById('fs-s' + n); if (s && s.getBoundingClientRect().top > innerHeight * 0.6) s.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      };
      el.append(h('div', { class: 'fs' }, h('h1', { class: 'sr-only' }, 'תסריט שיחה'), header(x, rerender),
        x ? flow : h('p', { class: 'card' }, 'בוחרים יישוב למעלה כדי להתחיל.')));
      if (x) redraw();
    }
  });
})();
