/* townPage.js – דף יישוב: מאזן היישוב, המרפאות שלו (כרטיס לכל מרפאה), SWOT, נתח שוק והשוואת קופות */
window.TownPage = (() => {
  /** נתח שוק לפי ביטוח לאומי */
  function market(t) {
    if (!t || !t.market) return '';
    const [pop, cl, mac, meu, leu] = t.market;
    const sw = t.switch ? `<p class="fine">נתח כללית ${t.switch[0]}% ב-2023 → ${t.switch[1]}% ב-2025 (${Fmt.signed(t.switch[2])} מבוטחים)${t.switch[3] ? ', מי שהרוויחה: ' + t.switch[3] : ''}</p>` : '';
    return `<div class="card"><h2>נתח שוק (ביטוח לאומי)</h2><div class="scroll"><table class="t"><thead><tr><th>תושבים</th><th>כללית</th><th>מכבי</th><th>מאוחדת</th><th>לאומית</th></tr></thead>
      <tbody><tr><td>${Fmt.num(pop)}</td><td class="cl">${cl}%</td><td>${mac}%</td><td>${meu}%</td><td>${leu}%</td></tr></tbody></table></div>${sw}</div>`;
  }
  /** השוואת מתקנים בין הקופות ביישוב */
  function compare(t) {
    if (!t || !t.cmp) return '';
    const v = x => x === null || x === undefined ? '–' : x;
    return `<div class="card"><h2>מה יש לכל קופה ביישוב</h2><div class="scroll"><table class="t"><thead><tr><th></th><th>כללית</th><th>מכבי</th><th>מאוחדת</th><th>לאומית</th></tr></thead>
      <tbody>${t.cmp.map(r => `<tr><td>${r[0]}</td><td class="cl">${v(r[1])}</td><td>${v(r[2])}</td><td>${v(r[3])}</td><td>${v(r[4])}</td></tr>`).join('')}</tbody></table></div>
      <p class="fine">לפי סבב האימות של 11.12.2026.</p></div>`;
  }
  /** כרטיסי המרפאות ביישוב, ממוינים מהמאזן הנמוך לגבוה בתקופה הנבחרת */
  function drawClinics(name) {
    const per = Store.state.per;
    const cs = Store.clinicsOfTown(name).filter(c => PeriodBar.passes(c.flow && c.flow[per])).sort((a, b) => (a.flow?.[per]?.b ?? 1e9) - (b.flow?.[per]?.b ?? 1e9));
    document.getElementById('tp-list').innerHTML = cs.map(ClinicList.row).join('') || '<p class="empty">אין מרפאות בניתוח ביישוב הזה.</p>';
  }
  function render(root, name) {
    const t = Store.town(name), tf = Store.townFlow(name);
    if (!t && !tf && !Store.clinicsOfTown(name).length) { root.innerHTML = '<p class="empty">היישוב לא נמצא. <a href="#towns">חזרה</a></p>'; return; }
    const meta = tf ? `${tf.pop ? Fmt.num(tf.pop) + ' תושבים · ' : ''}${tf.share != null ? 'כללית ' + tf.share + '% · ' : ''}${Store.clinicsOfTown(name).length} מרפאות ומרכזים` : '';
    root.innerHTML = `<nav class="crumbs no-print"><a href="#towns">יישובים</a><span>/</span><span>${Fmt.esc(name)}</span></nav>
      <header class="phead"><h1>${Fmt.esc(name)}</h1><p>${meta}</p></header>
      ${FlowStats.card(root, tf && tf.flow, 'מאזן היישוב')}
      <section class="panel"><div class="ph"><h2>המרפאות ביישוב</h2><span class="fine">מהמאזן הנמוך לגבוה</span></div><div class="ledger" id="tp-list"></div></section>
      ${t ? `<h2 class="sec">SWOT של ${Fmt.esc(name)}</h2>${SwotGrid.action(t.act)}${SwotGrid.render(t)}<div class="grid">${market(t)}${compare(t)}</div>` : ''}`;
    FlowStats.bind(root, tf && tf.flow);
    drawClinics(name);
  }
  return { render };
})();
