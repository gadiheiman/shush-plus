/* sales/msgs.js – טאב "הודעות מוכנות": שלוש הודעות לוואטסאפ או SMS, עם היישוב, המרפאה ומועד המעבר כבר בפנים */
K.router.add('sale-msgs', function (el) {
  const { esc, head } = K.dom;
  const M = K.model.M;
  const names = M.towns.map((t) => t.n).sort((a, b) => a.localeCompare(b, 'he'));
  el.innerHTML = head('הודעות מוכנות', 'ממלאים יישוב ושם מרפאה, ומקבלים שלוש הודעות מוכנות לשליחה. רק למי שנתן רשות לפנות אליו.') +
    '<div class="box filters"><label class="lbl">יישוב המבוטח<div class="combo"><input id="m-town" type="search" placeholder="יישוב…"></div></label>' +
    '<label class="lbl">שם המרפאה שלנו<input id="m-clinic" type="text" placeholder="למשל: מרפאת כללית שועלי"></label>' +
    '<label class="lbl">השם שלך<input id="m-me" type="text" placeholder="השם הפרטי"></label></div><div id="m-out" class="cards c3"></div>';

  /** שלוש ההודעות */
  function texts(town, clinic, me) {
    const w = K.model.window(), d = K.model.dmy;
    const t = K.model.town(town);
    const fact = t ? K.townLines.lines(t)[0] : '';
    const who = (me ? me + ' ' : '') + 'מ' + (clinic || 'מרפאת כללית') + (town ? ' ב' + town : '');
    return [
      ['פנייה ראשונה', 'שלום, כאן ' + who + '. ' + (fact ? fact + ' ' : '') + 'אצלנו המרפאה קרובה, עם רופאי משפחה, אחיות ומעבדה תחת קורת גג אחת. אשמח לספר בדקה מה יש לנו ביישוב – מתי נוח לדבר?'],
      ['תזכורת לפני מועד המעבר', 'שלום, כאן ' + who + ' שוב. רק תזכורת: מי שמגיש בקשת מעבר עד ' + d(w.to) + ' עובר לכללית ב-' + d(w.eff) + '. מגישים בכמה דקות באתר ביטוח לאומי, והוותק בביטוח המשלים נשמר אם מצטרפים תוך 90 יום. רוצה שנעבור על זה יחד?'],
      ['אחרי שיחה – איך עוברים', 'תודה על השיחה! איך עוברים: 1. מגישים בקשה באתר ביטוח לאומי (או בסניף הדואר עם תעודת זהות). 2. ב-' + d(w.eff) + ' מגיעים ל' + (clinic || 'מרפאה') + ' עם אישור הרישום ומקבלים כרטיס. 3. מצטרפים לביטוח המשלים תוך 90 יום. לכל שאלה – אני כאן.']
    ];
  }

  /** ציור */
  function draw() {
    const v = (id) => el.querySelector(id).value.trim();
    el.querySelector('#m-out').innerHTML = texts(v('#m-town'), v('#m-clinic'), v('#m-me')).map(([h, t]) => '<article class="box"><h3>' + esc(h) + '</h3><p class="msg">' + esc(t) + '</p>' + K.share.buttons(t) + '</article>').join('');
    K.share.bind(el.querySelector('#m-out'));
  }
  Combo.attach(el.querySelector('#m-town'), { items: () => names, onPick: draw });
  ['#m-town', '#m-clinic', '#m-me'].forEach((id) => el.querySelector(id).addEventListener('input', draw));
  draw();
});
