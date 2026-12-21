import { formatHebrewDateFull, getParshaOrHolidayLabel } from "./hebrewDate";

const WEEKDAY_NAMES = [
  "יום ראשון",
  "יום שני",
  "יום שלישי",
  "יום רביעי",
  "יום חמישי",
  "יום שישי",
  "יום שבת",
];

/**
 * מעצב תאריך (YYYY-MM-DD) + שעה (HH:MM) לפורמט קריא בעברית, כולל פרשת
 * השבוע/חג שחל באותו יום (מיד אחרי היום בשבוע) והתאריך העברי המקביל (מיד
 * אחרי התאריך הלועזי):
 * "יום שלישי, 14.10.2026 (ג׳ בחשון תשפ״ז), 09:00"
 * "יום שבת (פרשת וישב), 12.12.2026 (ב׳ בטבת תשפ״ז)"
 */
export function formatEventDateTime(
  eventDate: string | null,
  startTime: string | null
): string | null {
  if (!eventDate) return null;

  const [year, month, day] = eventDate.split("-").map(Number);
  if (!year || !month || !day) return null;

  const dateObj = new Date(Date.UTC(year, month - 1, day));
  const weekday = WEEKDAY_NAMES[dateObj.getUTCDay()];
  const dd = String(day).padStart(2, "0");
  const mm = String(month).padStart(2, "0");

  // תאריך לפי רכיבי השנה/חודש/יום המקומיים שנבחרו (לא תלוי אזור זמן של
  // השרת) - משמש לחישובי הלוח העברי/חג/פרשה עבור אותו יום קלנדרי בדיוק.
  const calendarDate = new Date(year, month - 1, day);
  const parshaOrHoliday = getParshaOrHolidayLabel(calendarDate);
  const hebrewDate = formatHebrewDateFull(calendarDate);

  let result = weekday;
  if (parshaOrHoliday) result += ` (${parshaOrHoliday})`;
  result += `, ${dd}.${mm}.${year} (${hebrewDate})`;
  if (startTime) {
    const [hh, min] = startTime.split(":");
    if (hh && min) result += `, ${hh}:${min}`;
  }
  return result;
}
