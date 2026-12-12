// מסרי שיחה והתנגדויות
window.LM = window.LM || {};

/** כרטיסי מסר: שאלה פותחת, עובדה מהמיפוי, ומה להראות מכללית */
LM.renderPitches = function (root) {
  root.appendChild(LM.h('div.pitches', window.SALES.pitches.map((p) =>
    LM.h('article.card.pitch',
      LM.h('span.k', p.k),
      LM.h('p.q', p.q),
      LM.h('p.fact', p.fact),
      LM.h('p.ask', 'מה להראות: ' + p.ask)))));
};

/** אקורדיון התנגדויות */
LM.renderObjections = function (root) {
  root.appendChild(LM.h('div.objections', window.SALES.objections.map((o, i) =>
    LM.h('details', i === 0 ? { open: true } : null, LM.h('summary', o.o), LM.h('p', o.a)))));
};
