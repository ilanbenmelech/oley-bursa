import { HDate, ParshaEvent, getHolidaysOnDate, getSedra } from "@hebcal/core";

/**
 * תאריך עברי קצר וקריא לתצוגה בתא יומי בלוח שנה: יום+חודש בגימטריה, בלי
 * ניקוד ובלי שנה (השנה מוצגת פעם אחת בכותרת החודש). לדוגמה: "ט״ו בכסלו".
 */
export function formatHebrewDateShort(date: Date): string {
  const hd = new HDate(date);
  return hd.renderGematriya(true, true);
}

/**
 * שמות החגים/המועדים היהודיים והישראליים החלים בתאריך הלועזי הנתון (לוח
 * ישראל - בלי ימי יו"ט שני של גלויות), בלי ניקוד. בדרך כלל ריק; יכול להכיל
 * כמה ערכים באותו יום (לדוגמה חנוכה + ראש חודש).
 */
export function getHolidayNames(date: Date): string[] {
  const hd = new HDate(date);
  const events = getHolidaysOnDate(hd, true) ?? [];
  return events.map((ev) => ev.render("he-x-NoNikud"));
}

/**
 * שם פרשת השבוע (לוח ישראל) כאשר התאריך הנתון חל בשבת וזו קריאת פרשה רגילה
 * (לא קריאה מיוחדת של חג שדוחה את סדר הפרשות). מחזיר null בכל יום אחר.
 */
export function getParshaName(date: Date): string | null {
  if (date.getDay() !== 6) return null;
  const hd = new HDate(date);
  const sedra = getSedra(hd.getFullYear(), true);
  const result = sedra.lookup(hd);
  if (result.chag) return null;
  return new ParshaEvent(result).render("he-x-NoNikud");
}
