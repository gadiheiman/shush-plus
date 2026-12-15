/* compareAll.js – מסך "ארבע הקופות": סיכום המחוז, השוואה ביישוב שנבחר ופערים מול כללית.
   כל המספרים מ-data/fundsMap.js, באותן הגדרות לכל הקופות. לחיצה על מספר פותחת את רשימת המקומות. */
(function () {
  const { h } = DOM;
  const FC = () => window.FundsCompare;
  const OWN_TAG = ['בהסדר', '', 'משרד הבריאות'];

  /** חלון קופץ: איפה השירות נמצא */
  function showPlaces(town, fund, row) {
    const items = FC().list(town, fund.id, row.k);
    const mine = items.filter((x) => x[2] === 1 || row.k === 'clin'), other = items.filter((x) => !(x[2] === 1 || row.k === 'clin'));
    const li = (x) => h('li', null, h('strong', null, x[0]), x[1] ? h('span', { class: 'fine' }, ' · ', x[1]) : null,
      row.k === 'clin' && x[2] === 0 ? h('span', { class: 'pill pill-warm' }, ' מופעלת בהסדר') : null);
    Modal.open(`${row.label.replace(/^\S+\s/, '')} של ${fund.name} ב${town}`,
      h('p', { class: 'fine' }, row.def),
      mine.length ? h('ul', { class: 'fx-places' }, mine.map(li)) : h('p', null, `אין ל${fund.name} ${row.label.replace(/^\S+\s/, '')} משלה ב${town}.`),
      other.length ? h('div', null, h('h3', { class: 'fx-places-t' }, `${OWN_TAG[other[0][2]] || 'בהסדר'} (${other.length})`), h('ul', { class: 'fx-places' }, other.map(li))) : null,
      h('p', { class: 'fine' }, 'מקור: אתר הקופה, ', FUNDS_MAP.sourceDate || 'דצמבר 2026', '. יש לאמת לפני שימוש.'));
    Analytics.event('compare-places', `${fund.id}/${row.k}`);
  }

  /** ארבעה כרטיסי סיכום מחוזיים */
  function totalsGrid() {
    return h('div', { class: 'fx-grid' }, FC().districtTotals().map((f) =>
      h('article', { class: 'fx-card', style: { '--c': `var(--${f.color})` } },
        h('h3', null, f.name),
        h('div', { class: 'fx-big' }, h('b', null, f.towns), h('span', null, ` מתוך ${TOWNS.length} יישובים עם מרפאה או מרכז רפואי`)),
        h('ul', { class: 'fx-list' },
          h('li', null, `${f.clinics} מרפאות ומרכזים רפואיים`),
          h('li', null, `${f.pharm} בתי מרקחת של הקופה`, f.pharmPrv ? h('span', { class: 'fine' }, ` (+${f.pharmPrv} בהסדר)`) : null),
          h('li', null, `${f.urgent} מוקדים של הקופה`, f.urgentPrv ? h('span', { class: 'fine' }, ` (+${f.urgentPrv} בהסדר)`) : null)))));
  }

  /** טבלת השוואה ליישוב אחד – כל מספר הוא כפתור */
  function townTable(town) {
    const rows = FC().townRows(town);
    return h('div', { class: 'table-wrap' }, h('table', { class: 'fx-table' },
      h('thead', null, h('tr', null, h('th', null, town), FC().FUNDS.map((f) => h('th', { style: { '--c': `var(--${f.color})` } }, f.name)))),
      h('tbody', null, rows.map((r) => {
        const best = Math.max(...r.cells.map((c) => c.own));
        return h('tr', null, h('th', { scope: 'row' }, r.label),
          r.cells.map((c, i) => {
            const f = FC().FUNDS[i];
            const cls = [c.own === 0 ? 'zero' : '', c.own === best && best > 0 ? 'top' : '', i === 0 ? 'cl' : ''].join(' ');
            if (!c.items.length) return h('td', { class: cls }, h('span', { 'aria-label': 'אין' }, '✕'));
            const b = h('button', { type: 'button', class: 'fx-num', 'aria-label': `${r.label.replace(/^\S+\s/, '')} של ${f.name} ב${town}: ${c.own}. לחיצה לרשימה` },
              c.own === 0 ? '✕' : String(c.own), c.other ? h('small', null, `+${c.other} ${c.otherLabel}`) : null);
            b.addEventListener('click', () => showPlaces(town, f, r));
            return h('td', { class: cls }, b);
          }));
      }))));
  }

  /** פערים ויתרונות ביישוב */
  function townGaps(town) {
    const g = FC().gaps(town);
    if (!g.length) return h('p', { class: 'muted' }, 'אין פער בולט: לכללית יש שירות ביישוב כמו למתחרות, או שאף קופה לא נמצאת בו.');
    return h('ul', { class: 'fx-gaps' }, g.map((x) => h('li', { class: x.startsWith('פער') ? 'gap' : 'adv' }, x)));
  }

  /** אזור היישוב: בורר + טבלה + פערים */
  function townSection() {
    const out = h('div', { class: 'fx-town' });
    const draw = () => {
      DOM.clear(out);
      const t = TownInsights.findTown(Store.get('town'));
      if (!t) { out.append(h('p', { class: 'muted' }, 'בחרו יישוב כדי לראות את ארבע הקופות זו לצד זו.')); return; }
      out.append(townTable(t.n), UI.card('⚖️ מול כללית ביישוב', townGaps(t.n)),
        h('p', { class: 'fine' }, 'לוחצים על מספר כדי לראות איפה השירות נמצא. ✕ = אין ביישוב. המספר הגדול = של הקופה; "+ בהסדר" = מקומות שאינם של הקופה (סופר-פארם, ביקורופא וכו\'), "+ משרד הבריאות" = טיפות חלב שמפעיל משרד הבריאות.'));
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
          b.addEventListener('click', () => { Store.set({ town: g.town }); Router.go('compare'); scrollTo(0, 0); });
          return h('li', { class: g.text.startsWith('פער') ? 'gap' : 'adv' }, b, ` · ${g.area} · `, g.text.replace(/^(פער|יתרון): /, ''));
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
        UI.viewHead('🆚 השוואה · נתונים מאתרי הקופות, ' + (FUNDS_MAP.sourceDate || 'דצמבר 2026'), 'כללית מול מכבי, מאוחדת ולאומית', 'מה יש לכל קופה ביישוב של המבוטח, באותן הגדרות לכל הקופות. לוחצים על מספר לרשימת המקומות.'),
        totalsGrid(), UI.card('🏘️ ביישוב של המבוטח', townSection()), gapList(),
        h('details', { class: 'card fx-details' }, h('summary', null, 'ℹ️ איך נספר'),
          h('ul', { class: 'fx-list' }, FC().ROWS.map((r) => h('li', null, h('strong', null, r.label + ': '), r.def)),
            h('li', null, 'שייכות יחידות כללית (של כללית / בהסדר / משרד הבריאות) – לפי השדה "שייכות" בדף כל יחידה באתר כללית.'),
            h('li', null, 'מכבי – serguide.maccabi4u.co.il · מאוחדת – meuhedet.co.il · לאומית – leumit.co.il. רופאים עצמאיים ומכונים לא נספרים כמרפאות.'))));
    }
  });
})();
