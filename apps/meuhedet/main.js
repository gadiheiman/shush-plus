/* main.js — חיבור הרכיבים לדף ולאירועים */
(function () {
  const { byName } = window.Core;
  const UI = window.UI, C = window.Content;
  const $ = id => document.getElementById(id);

  /* פאנל פירוט: נפתח בצד (מחשב) או מלמטה (טלפון) */
  const panel = $('panel'), panelBody = $('panelBody');
  function openDetail(name) {
    const r = byName(name); if (!r) return;
    panelBody.innerHTML = UI.detailHtml(r);
    panel.hidden = false; panel.classList.add('open');
    $('panelClose').focus();
  }
  function closeDetail() { panel.classList.remove('open'); panel.hidden = true; }
  $('panelClose').addEventListener('click', closeDetail);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDetail(); });

  /* מצב סינון הטבלה */
  const state = { q: '', sub: '', t: '' };
  const redraw = () => UI.renderExplorer($('tb'), $('count'), state, openDetail);
  $('q').addEventListener('input', e => { state.q = e.target.value.trim(); redraw(); });
  $('fs').addEventListener('change', e => { state.sub = e.target.value; redraw(); });
  $('fc').addEventListener('change', e => { state.t = e.target.value; redraw(); });

  /* ציור ראשוני */
  UI.renderKpis($('kpis'));
  UI.renderTiles($('tiles'), openDetail);
  UI.renderInsights($('insights'), C.insights);
  UI.renderInstitutes($('inst'), C.institutes);
  UI.renderWorkshops($('wb'));
  UI.renderPending($('pending'), C.pending);
  redraw();
})();
