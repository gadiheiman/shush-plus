/* townList.js – כל היישובים במחוז לפי גודל, עם המאזן בתקופה הנבחרת */
window.TownList = (() => {
  function row(t) {
    const meta = `${t.pop ? Fmt.num(t.pop) + ' תושבים' : ''}${t.share != null ? ' · כללית ' + t.share + '%' : ''} · ${t.n} מרפאות`;
    return FlowStats.row({ href: '#town/' + encodeURIComponent(t.town), title: Fmt.esc(t.town), meta, f: t.flow && t.flow[Store.state.per] });
  }
  function render(root) {
    const list = Store.townsBySize();
    const D = Store.data;
    root.innerHTML = `<section class="panel district"><h1>מאזן מחוז שרון-שומרון</h1>${FlowStats.hero(D.dflow)}<p class="fine">כולל מאגרי המנהלות · ${D.balance_label}, נכון ל-${D.balance_date}</p></section>
      <section class="panel"><div class="ph"><h1>היישובים לפי גודל</h1><input id="t-q" class="search" type="search" placeholder="חיפוש יישוב"></div>
      <div class="ledger" id="t-list">${list.map(row).join('')}</div></section>`;
    document.getElementById('t-q').addEventListener('input', e => {
      const q = e.target.value.trim();
      document.getElementById('t-list').innerHTML = list.filter(t => t.town.includes(q)).map(row).join('') || '<p class="empty">לא נמצא יישוב</p>';
    });
  }
  return { render };
})();
