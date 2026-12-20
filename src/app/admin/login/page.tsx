"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/admin/events";

  const [mode, setMode] = useState<"password" | "magic-link">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    searchParams.get("error") === "auth_callback_failed"
      ? "קישור ההתחברות אינו תקין או שפג תוקפו. שלחו קישור חדש ונסו שוב."
      : null
  );
  const [magicLinkSent, setMagicLinkSent] = useState(false);

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) {
        setError("דוא\"ל או סיסמה שגויים.");
        return;
      }
      router.push(nextPath);
      router.refresh();
    } catch {
      setError("לא הצלחנו להתחבר כרגע. נסו שוב.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });
      if (otpError) {
        setError("לא הצלחנו לשלוח קישור התחברות. בדקו את כתובת הדוא\"ל.");
        return;
      }
      setMagicLinkSent(true);
    } catch {
      setError("לא הצלחנו לשלוח קישור התחברות. נסו שוב.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-10">
      <h1 className="mb-6 text-center text-2xl font-extrabold text-slate-900">
        כניסת מנהל
      </h1>

      <div className="mb-4 flex gap-2 text-sm">
        <button
          type="button"
          onClick={() => setMode("password")}
          className={`flex-1 rounded-lg border px-3 py-2 font-medium ${
            mode === "password"
              ? "border-brand-600 bg-brand-50 text-brand-700"
              : "border-slate-300 text-slate-600"
          }`}
        >
          דוא&quot;ל וסיסמה
        </button>
        <button
          type="button"
          onClick={() => setMode("magic-link")}
          className={`flex-1 rounded-lg border px-3 py-2 font-medium ${
            mode === "magic-link"
              ? "border-brand-600 bg-brand-50 text-brand-700"
              : "border-slate-300 text-slate-600"
          }`}
        >
          קישור התחברות למייל
        </button>
      </div>

      {magicLinkSent ? (
        <p className="rounded-xl border border-attend-border bg-attend-bg px-4 py-3 text-attend">
          נשלח קישור התחברות לכתובת {email}. פתחו את המייל ולחצו על הקישור.
        </p>
      ) : (
        <form
          onSubmit={mode === "password" ? handlePasswordLogin : handleMagicLink}
          className="flex flex-col gap-3"
        >
          <label className="text-base font-medium text-slate-700">
            דוא&quot;ל
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border-2 border-slate-300 px-3 py-2 text-base"
            />
          </label>

          {mode === "password" && (
            <label className="text-base font-medium text-slate-700">
              סיסמה
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border-2 border-slate-300 px-3 py-2 text-base"
              />
            </label>
          )}

          {error && (
            <p className="rounded-lg border border-notattend-border bg-notattend-bg px-3 py-2 text-notattend">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 rounded-lg bg-brand-600 px-4 py-3 text-lg font-bold text-white disabled:opacity-60"
          >
            {mode === "password" ? "כניסה" : "שליחת קישור התחברות"}
          </button>
        </form>
      )}
    </main>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={null}>
      <AdminLoginForm />
    </Suspense>
  );
}
