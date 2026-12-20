/**
 * לוגיקה טהורה (ללא תלות ב-DB) סביב "זכאות" אירוע לברירת מחדל - מופרדת
 * מ-defaultResponse.ts (שם server-only) כדי שתהיה ניתנת לבדיקת יחידה, בדומה
 * ליחס בין summaryBuilder.ts (טהור) ל-publicData.ts (server-only).
 */

/**
 * תאריך "היום" בפורמט YYYY-MM-DD (תואם את העמודה event_date, מסוג date).
 * מקבל referenceDate אופציונלי כדי לאפשר בדיקת יחידה דטרמיניסטית.
 */
export function todayDateString(referenceDate: Date = new Date()): string {
  return referenceDate.toISOString().slice(0, 10);
}
