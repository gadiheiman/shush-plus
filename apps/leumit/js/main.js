// נקודת כניסה: מרכיבה את מקטעי הדוח לפי הסדר
(function () {
  const mount = (id, fn) => { const el = document.getElementById(id); if (el) fn(el); };
  mount('kpis', LM.renderKpis);
  mount('insights', LM.renderInsights);
  mount('explorer', LM.renderExplorer);
  mount('coverage', LM.renderCoverageMap);
  mount('centers', LM.renderCenters);
  mount('urgent', LM.renderUrgent);
  mount('services', LM.renderServiceIndex);
  mount('workshops', LM.renderWorkshops);
})();
