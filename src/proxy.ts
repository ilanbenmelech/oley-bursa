import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * middleware אחראי על שני דברים:
 * 1. רענון (refresh) עוגיית ה-session של Supabase Auth בכל בקשה.
 * 2. חסימת גישה לנתיבי /admin ו-/api/admin (למעט התחברות) ממשתמש שאינו מחובר.
 *    בדיקת allow-list הדוא"ל המדויקת מתבצעת בכל Route Handler בנפרד (adminAuth.ts),
 *    כאן זהו רק שכבת הגנה ראשונה שמפנה למסך התחברות / מחזירה 401.
 */
export async function proxy(request: NextRequest) {
  const response = NextResponse.next({ request: { headers: request.headers } });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          response.cookies.set({ name, value: "", ...options });
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  const isAdminAuthRoute =
    pathname === "/admin/login" || pathname.startsWith("/api/admin/auth");

  if (!isAdminAuthRoute) {
    if (pathname.startsWith("/api/admin") && !user) {
      return NextResponse.json({ error: "נדרשת הזדהות מנהל" }, { status: 401 });
    }
    if (pathname.startsWith("/admin") && !user) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
