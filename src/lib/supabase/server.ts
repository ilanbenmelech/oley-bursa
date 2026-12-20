import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * לקוח Supabase לשימוש ב-Server Components / Route Handlers, הפועל בהקשר
 * המשתמש המחובר (קורא/כותב עוגיית session). משמש לבדיקת/ניהול הזדהות מנהל.
 * לא משמש לקריאה/כתיבה ציבורית - לכך יש להשתמש ב-service role client.
 *
 * אסינכרוני כי `cookies()` מ-next/headers היא Async Request API (חובה מ-Next.js 15/16).
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          try {
            cookieStore.set({ name, value, ...options });
          } catch {
            // set() נכשל כשקורה מתוך Server Component טהור (לא Route Handler/Action);
            // ה-middleware אחראי לרענון העוגיה במקרה הזה.
          }
        },
        remove(name: string, options: CookieOptions) {
          try {
            cookieStore.set({ name, value: "", ...options });
          } catch {
            // ראו הערה למעלה
          }
        },
      },
    }
  );
}
