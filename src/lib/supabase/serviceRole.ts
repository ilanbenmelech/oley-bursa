import { createClient } from "@supabase/supabase-js";

/**
 * לקוח Supabase עם מפתח service_role - עוקף RLS לחלוטין.
 * שימוש בצד שרת בלבד (Route Handlers)! אסור לייבא קובץ זה לרכיב לקוח (client component).
 * כל הכתיבות הציבוריות (יצירת/עדכון משתתף, upsert תגובה) עוברות דרך לקוח זה
 * לאחר ולידציה + rate limiting בצד השרת - ראו אפיון סעיף 11 "קווים מנחים ל-Supabase/RLS".
 */
export function createServiceRoleClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "חסרים משתני סביבה: NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY"
    );
  }

  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
