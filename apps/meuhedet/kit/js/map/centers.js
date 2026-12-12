/* map/centers.js – טאב "מרכזים ושעות": ריבועים קטנים לכל מרכז, עם סימון "פתוח עכשיו", ערבים, שישי ושבת.
   סינון מהיר לפי זמינות וחיפוש לפי שם או יישוב. לחיצה על ריבוע פותחת שעות ושירותים. */
K.router.add('map-centers', function (el) {
  const { esc, head } = K.dom;
  const M = K.model.M;
  const rows = M.centers.map((c) => ({ c, s: K.hours.summary(c.h) })).sort((a, b) => a.c.t.localeCompare(b.c.t, 'he') || a.c.n.localeCompare(b.c.n, 'he'));
  const FILTERS = [['', 'הכול'], ['open', 'פתוח עכשיו'], ['eve', 'פתוח בערב'], ['fri', 'פתוח בשישי'], ['sat', 'פתוח בשבת']];
  const st = { q: '', f: '' };
  const cnt = (k) => rows.filter((r) => pass(r, k)).length;

  /** האם מרכז עובר את הסינון */
  function pass(r, f) {
    if (f === 'open') return r.s.open === true;
    if (f === 'eve') return r.s.eve > 0;
    if (f === 'fri') return r.s.fri;
    if (f === 'sat') return r.s.sat;
    return true;
  }

  /** תגיות זמינות קטנות */
  function badges(s) {
    if (!s.known) return '<span class="bd off">שעות לא פורסמו</span>';
    return (s.eve ? '<span class="bd">ערב ×' + s.eve + '</span>' : '') + (s.fri ? '<span class="bd">שישי</span>' : '') + (s.sat ? '<span class="bd sat">שבת</span>' : '');
  }

  /** ריבוע אחד */
  function tile(r, i) {
    const { c, s } = r;
    const live = s.open === true ? '<span class="live on">פתוח עכשיו</span>' : s.open === false ? '<span class="live">סגור עכשיו</span>' : '';
    return '<button type="button" class="ctile' + (s.open ? ' is-open' : '') + '" data-i="' + i + '" aria-haspopup="dialog">' +
      '<span class="ct-town">' + esc(c.t) + '</span><b class="ct-name">' + esc(c.n) + '</b>' + live +
      '<span class="ct-meta">' + (c.dr ? '<span>👩‍⚕️ ' + c.dr + '</span>' : '') + (c.s && c.s.length ? '<span>🧩 ' + c.s.length + ' שירותים</span>' : '') + '</span>' +
      '<span class="ct-badges">' + badges(s) + '</span></button>';
  }

  /** חלון פרטי המרכז */
  function open(r) {
    const { c, s } = r;
    let d = document.getElementById('ct-dlg');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'ct-dlg'; d.className = 'dlg'; document.body.appendChild(d);
      d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
    }
    const today = new Date().getDay();
    d.innerHTML = '<div class="dlg-in"><div class="townhead"><div><h3>' + esc(c.n) + '</h3><span class="note">' + esc(c.t) + (c.a ? ', ' + esc(c.a) : '') + '</span></div><button type="button" class="x" data-close aria-label="סגירה">✕</button></div>' +
      (c.p ? '<p><a href="tel:' + esc(c.p.replace(/[^\d*]/g, '')) + '">☎ <bdi dir="ltr">' + esc(c.p) + '</bdi></a></p>' : '') +
      '<table class="week"><tbody>' + K.hours.DAYS.map((dd, i) => {
        const rg = s.h[i].map(([f, t]) => [f, t % 1440].map((m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')).join('–')).map((x) => '<bdi dir="ltr">' + x + '</bdi>').join(' · ');
        return '<tr' + (i === today ? ' class="hl"' : '') + '><th>' + dd + "'</th><td>" + (s.known ? (rg || 'סגור') : '–') + '</td></tr>';
      }).join('') + '</tbody></table>' + (!s.known ? '<p class="note">' + esc(c.h || 'שעות לא פורסמו') + '</p>' : '') +
      (c.s && c.s.length ? '<h4>שירותים במרכז</h4><div class="chips">' + c.s.map((x) => '<span>' + esc(x) + '</span>').join('') + '</div>' : '') + '</div>';
    d.showModal();
  }

  el.innerHTML = head('מרכזים ושעות', M.centers.length + ' מרפאות ומרכזים של ' + M.name + ' במחוז. ירוק = פתוח עכשיו. לחיצה על ריבוע פותחת שעות ושירותים.') +
    '<div class="filters"><input id="c-q" type="search" placeholder="חיפוש מרכז או יישוב…" aria-label="חיפוש מרכז או יישוב"></div>' +
    '<div class="fchips" role="group" aria-label="סינון לפי זמינות">' + FILTERS.map(([k, t]) => '<button type="button" data-f="' + k + '" aria-pressed="' + (k === '') + '">' + t + ' <small>' + cnt(k) + '</small></button>').join('') + '</div>' +
    '<div id="c-grid" class="cgrid"></div>';

  /** ציור הרשת */
  function draw() {
    const q = st.q;
    const list = rows.map((r, i) => [r, i]).filter(([r]) => pass(r, st.f) && (!q || r.c.n.includes(q) || r.c.t.includes(q) || (r.c.a || '').includes(q)));
    el.querySelector('#c-grid').innerHTML = list.length ? list.map(([r, i]) => tile(r, i)).join('') : '<p class="empty">אין מרכזים שעונים על הסינון.</p>';
  }
  el.querySelector('#c-q').addEventListener('input', (e) => { st.q = e.target.value.trim(); draw(); });
  el.querySelector('.fchips').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    st.f = b.dataset.f; el.querySelectorAll('.fchips button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); draw();
  });
  el.querySelector('#c-grid').addEventListener('click', (e) => { const b = e.target.closest('.ctile'); if (b) open(rows[+b.dataset.i]); });
  draw();
});
