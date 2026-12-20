/**
 * נרמול שם משתתף למניעת כפילויות מיותרות.
 * ראו אפיון סעיף 4.3 "נרמול שמות":
 *  - הסרת רווחים בתחילת ובסוף הטקסט
 *  - החלפת רצף רווחים לרווח אחד
 *  - השוואה שאינה רגישה לרישיות (לועזית)
 *
 * שימו לב: normalizeName משמש *רק* לזיהוי כפילויות (normalized_name).
 * אין להשתמש בערך המנורמל לתצוגה - יש לשמור ולהציג תמיד את display_name
 * בדיוק כפי שהוזן/נבחר ע"י המשתמש.
 */
export function normalizeName(rawName: string): string {
  return rawName
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

/**
 * ולידציה בסיסית לשם: לאחר קיצוץ רווחים - בין 2 ל-80 תווים.
 */
export function isValidDisplayName(rawName: string): boolean {
  const trimmed = rawName.trim().replace(/\s+/g, " ");
  return trimmed.length >= 2 && trimmed.length <= 80;
}

/**
 * מזהה שם המורכב אך ורק מספרות ו/או תווים לא-אלפביתיים - אזהרה רכה בלבד (לא חוסם).
 */
export function looksLikeSuspiciousName(rawName: string): boolean {
  const trimmed = rawName.trim();
  if (trimmed.length === 0) return false;
  // אין אפילו אות אחת (עברית או לועזית) בשם
  return !/[a-zA-Zא-ת]/.test(trimmed);
}

/**
 * מחזיר שם מנוקה להצגה: קיצוץ רווחים מיותרים, ללא שינוי איות.
 */
export function cleanDisplayName(rawName: string): string {
  return rawName.trim().replace(/\s+/g, " ");
}
