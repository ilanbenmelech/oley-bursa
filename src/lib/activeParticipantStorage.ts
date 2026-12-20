"use client";

/**
 * שמירת מזהה המשתתף הפעיל ב-localStorage לנוחות בלבד (לא כמקור אמת - הנתונים
 * האמיתיים תמיד בשרת). ראו אפיון סעיף 11 "קווים מנחים ל-frontend".
 */
const STORAGE_KEY = "activeParticipantId";

export function getStoredActiveParticipantId(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredActiveParticipantId(id: string | null): void {
  try {
    if (id) window.localStorage.setItem(STORAGE_KEY, id);
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // localStorage לא זמין (מצב פרטי וכו') - לא קריטי, ממשיכים בלעדיו
  }
}
