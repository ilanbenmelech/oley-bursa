import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export class AdminAuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

function getAllowedAdminEmails(): string[] {
  return (process.env.ADMIN_ALLOWED_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * מחזיר את משתמש המנהל המחובר אם קיימת session תקינה וכתובת הדוא"ל שלו
 * מופיעה ברשימת ADMIN_ALLOWED_EMAILS. אחרת מחזיר null.
 */
export async function getAdminUser() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) return null;

  const allowed = getAllowedAdminEmails();
  if (allowed.length === 0) {
    // אין רשימת אימייל מוגדרת - חוסם גישה כברירת מחדל בטוחה
    return null;
  }
  if (!allowed.includes(user.email.toLowerCase())) return null;

  return user;
}

/**
 * לשימוש בתוך Route Handlers של /api/admin/*: זורק AdminAuthError אם אין הזדהות מנהל תקינה.
 */
export async function requireAdminUser() {
  const user = await getAdminUser();
  if (!user) {
    throw new AdminAuthError("נדרשת הזדהות מנהל", 401);
  }
  return user;
}
