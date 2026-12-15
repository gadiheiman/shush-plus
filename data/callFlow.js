/* callFlow.js – "קוקפיט שיחה": לוח התשובות של המבוטח.
   כל תשובה היא אריח בלוח. סדר האריחים = מקשי המקלדת 1–9 (האריחים אחרי התשיעי בלי מקש).
   type: move = מעבר בשיחה, pain = מה שמפריע למבוטח, obj = התנגדות (התשובה מתוך OBJECTIONS לפי says).
   התוכן עצמו (מה להגיד וכרטיס הנתונים) נבנה מנתוני היישוב ב-js/logic/callFlow.js */
window.CALL_FLOW = {
  replies: [
    { id: 'open', type: 'move', name: 'פתיחה', icon: '👋' },
    { id: 'wait', type: 'pain', name: 'תורים ארוכים', icon: '⏳' },
    { id: 'far', type: 'pain', name: 'נוסע רחוק', icon: '🚗' },
    { id: 'night', type: 'pain', name: 'ערב ושבת', icon: '🌙' },
    { id: 'price', type: 'pain', name: 'מחיר הביטוח', icon: '💰' },
    { id: 'hosp', type: 'pain', name: 'בית חולים', icon: '🏥' },
    { id: 'happy', type: 'obj', name: 'אני מרוצה', icon: '🙂', says: 'אני מרוצה מהקופה שלי' },
    { id: 'think', type: 'obj', name: 'אחשוב על זה', icon: '🤔', says: 'אני אחשוב על זה' },
    { id: 'close', type: 'move', name: 'סגירה', icon: '✅' },
    { id: 'doctor', type: 'obj', name: 'הרופא שלי מעולה', icon: '🩺', says: 'רופא המשפחה שלי מעולה, אני לא רוצה לעזוב אותו' },
    { id: 'bureau', type: 'obj', name: 'מסובך לעבור', icon: '📄', says: 'זה מסובך, אין לי כוח לבירוקרטיה' },
    { id: 'spouse', type: 'obj', name: 'צריך להתייעץ', icon: '👫', says: 'אני צריך להתייעץ עם בן/בת הזוג' },
    { id: 'digital', type: 'pain', name: 'אפליקציה', icon: '📱' },
    { id: 'later', type: 'move', name: 'לא עכשיו', icon: '⏰' },
    { id: 'notint', type: 'obj', name: 'לא מעוניין', icon: '✋', says: 'לא מעוניין, תוריד אותי מהרשימה' }
  ],

  /* הכלים המלאים בתחתית – נפתחים בלשונית חדשה: [מסך, סמל, שם] */
  dock: [
    ['calc', '🧮', 'מחשבון שב״ן'],
    ['clinic', '📍', 'שיוך למרפאה'],
    ['town', '🏘️', 'כל נתוני [יישוב]'],
    ['objections', '🛡️', 'כל ההתנגדויות'],
    ['switch', '📅', 'איך עוברים']
  ]
};
