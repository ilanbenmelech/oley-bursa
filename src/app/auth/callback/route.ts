import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * נקודת הנחיתה של קישור ההתחברות (magic link) שנשלח למייל.
 *
 * supabase-js (@supabase/ssr) משתמש כברירת מחדל ב-flow מסוג PKCE: הקישור
 * שנשלח במייל מפנה לכתובת הזו עם פרמטר ?code=..., ויש "להחליף" אותו
 * בסשן אמיתי בצד השרת לפני שאפשר להמשיך לעמוד המנוהל. בלי הקריאה הזו
 * ל-exchangeCodeForSession, לחיצה על הקישור לא יוצרת session בפועל
 * (ה-middleware ימשיך לראות משתמש לא מחובר ויחזיר חזרה למסך ההתחברות).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") || "/admin/events";

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  const loginUrl = new URL("/admin/login", origin);
  loginUrl.searchParams.set("next", next);
  loginUrl.searchParams.set("error", "auth_callback_failed");
  return NextResponse.redirect(loginUrl);
}
