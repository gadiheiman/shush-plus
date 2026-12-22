/* main.js – הפעלת האפליקציה */
document.getElementById('foot').textContent = `נתונים נכונים ל-${Store.data.date}, מאזן ל-${Store.data.balance_date} · לשימוש פנימי של צוותי המרפאות ונציגי הגיוס והשימור · יש לאמת לפני שימוש מול מבוטח`;
document.getElementById('logo').innerHTML = Logo.html();
Logo.setFavicon();
/** גובה הכותרת, כדי שסרגל הסינון יידבק בדיוק מתחתיה */
const setTopH = () => document.documentElement.style.setProperty('--top-h', document.querySelector('.top').offsetHeight + 'px');
window.addEventListener('resize', setTopH); setTopH();
Router.start();
