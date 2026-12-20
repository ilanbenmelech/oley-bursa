"use client";

import { createBrowserClient } from "@supabase/ssr";

/**
 * לקוח Supabase לשימוש ברכיבי לקוח (client components) - כניסת מנהל בלבד.
 * משתמש במפתח anon הציבורי; ההרשאות בפועל נאכפות ע"י RLS + בדיקת allow-list בצד שרת.
 */
export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
