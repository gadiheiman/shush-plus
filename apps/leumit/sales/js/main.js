// נקודת כניסה לדף המכירתי
(function () {
  const mount = (id, fn) => { const el = document.getElementById(id); if (el) fn(el); };
  mount('targets', LM.renderTargets);
  mount('pitches', LM.renderPitches);
  mount('objections', LM.renderObjections);
  mount('window', LM.renderSwitchWindow);
  mount('script', LM.renderScript);
  mount('fair', LM.renderFairPlay);
})();
