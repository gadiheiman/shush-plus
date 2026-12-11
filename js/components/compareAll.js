/* compareAll.js – מסך "ארבע הקופות": סיכום המחוז, השוואה ביישוב שנבחר ופערים מול כללית */
(function () {
  const { h } = DOM;
  const FC = () => window.FundsCompare;

  /** ארבעה כרטיסי סיכום מחוזיים */
  function totalsGrid() {
    return h('div', { class: 'fx-grid' }, FC().districtTotals().map((f) =>
      h('article', { class: 'fx-card', style: { '--c': `var(--${f.color})` } },
        h('h3', null, f.name),
        h('div', { class: 'fx-big' }, h('b', null, f.towns), h('span', null, ' מתוך 183 יישובים עם מרפאה')),
        h('ul', { class: 'fx-list' },
          h('li', null, `${f.clinics} ${f.clin}`),
          h('li', null, `${f.urgent} מוקדי רפואה דחופה`),
          h('li', null, `${f.pharm} ${f.ph}`)))));
  }

  /** טבלת השוואה ליישוב אחד */
  function townTable(t) {
    const rows = FC().townRows(t);
    const best = (r) => { const n = r.slice(1).filter((x) => typeof x === 'number'); return n.length ? Math.max(...n) : null; };
    return h('div', { class: 'table-wrap' }, h('table', { class: 'fx-table' },
      h('thead', null, h('tr', null, h('th', null, t.n), FC().FUNDS.map((f) => h('th', { style: { '--c': `var(--${f.color})` } }, f.name)))),
      h('tbody', null, rows.map((r) => { const b = best(r); return h('tr', null, h('th', { scope: 'row' }, r[0]),
        r.slice(1).map((v, i) => h('td', { class: [v === 0 ? 'zero' : '', v === b && b > 0 ? 'top' : '', i === 0 ? 'cl' : ''].join(' ') }, v === 0 ? '✕' : v))); }))));
  }

  /** פערים ויתרונות ביישוב */
  function townGaps(t) {
    const g = t.gaps || [];
    if (!g.length) return h('p', { class: 'muted' }, 'אין פער בולט: לכללית יש שירות ביישוב כמו למתחרות, או שאף קופה לא נמצאת בו.');
    return h('ul', { class: 'fx-gaps' }, g.map((x) => h('li', { class: x.startsWith('פער') ? 'gap' : x.startsWith('יתרון') ? 'adv' : 'note' }, x)));
  }

  /** אזור היישוב: בורר + טבלה + פערים */
  function townSection() {
    const out = h('div', { class: 'fx-town' });
    const draw = () => {
      DOM.clear(out);
      const t = TownInsights.findTown(Store.get('town'));
      if (!t) { out.append(h('p', { class: 'muted' }, 'בחרו יישוב כדי לראות את ארבע הקופות זו לצד זו.')); return; }
      out.append(townTable(t), UI.card('⚖️ מול כללית ביישוב', townGaps(t)),
        h('p', { class: 'fine' }, '✕ = אין ביישוב · ? = לא נאסף אצל המתחרה · כללית: מרפאות ראשוניות + עצמאיות. רופאים: שורות במאגר הקופה, לא מספר רופאים ייחודיים.'));
    };
    draw();
    return h('div', null, UI.townPicker(draw, 'cmp-town'), out);
  }

  /** רשימת הפערים במחוז, עם סינון */
  function gapList() {
    const list = h('div');
    const draw = (kind) => {
      DOM.clear(list);
      const items = FC().allGaps(kind);
      list.append(h('p', { class: 'muted' }, `${items.length} ממצאים`),
        h('ul', { class: 'fx-gaps' }, items.map((g) => {
          const b = h('button', { type: 'button', class: 'fund-link' }, g.town);
          b.addEventListener('click', () => { Store.set({ town: g.town }); Router.go('compare'); });
          return h('li', { class: g.text.startsWith('פער') ? 'gap' : g.text.startsWith('יתרון') ? 'adv' : 'note' }, b, ` · ${g.area} · `, g.text.replace(/^(פער|יתרון|הערה): /, ''));
        })));
    };
    let cur = 'פער';
    const chips = UI.chips({ items: [{ id: 'פער', name: 'פערים של כללית', icon: '⚠️' }, { id: 'יתרון', name: 'יתרונות של כללית', icon: '💪' }, { id: '', name: 'הכול' }],
      value: cur, label: 'סוג ממצא', onChange: (id) => { cur = id; chips.querySelectorAll('.chip').forEach((c, i) => c.setAttribute('aria-pressed', String(['פער', 'יתרון', ''][i] === id))); draw(id); } });
    draw(cur);
    return h('details', { class: 'card fx-details' }, h('summary', null, '🗺️ כל הפערים והיתרונות במחוז'), chips, list);
  }

  Router.register({
    id: 'compare', title: 'ארבע הקופות', icon: '🆚', color: 'violet',
    render(el) {
      el.append(
        UI.viewHead('🆚 השוואה · עדכון ' + FUNDS_REVIEW.date, 'כללית מול מכבי, מאוחדת ולאומית', 'מה יש לכל קופה ביישוב של המבוטח, ואיפה לכללית יש יתרון או פער.'),
        totalsGrid(), UI.card('🏘️ ביישוב של המבוטח', townSection()), gapList());
    }
  });
})();
