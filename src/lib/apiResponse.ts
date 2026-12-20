import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AdminAuthError } from "@/lib/adminAuth";

export function jsonError(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

/**
 * עוטף handler של Route Handler ומתרגם שגיאות נפוצות (ולידציה, הזדהות מנהל)
 * לתגובת JSON עקבית, כדי לא לחזור על try/catch בכל נתיב.
 */
export function handleApiError(err: unknown) {
  if (err instanceof AdminAuthError) {
    return jsonError(err.message, err.status);
  }
  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    return jsonError(firstIssue?.message || "קלט לא תקין", 400, {
      issues: err.issues,
    });
  }
  if (err instanceof Error) {
    console.error(err);
    return jsonError("אירעה שגיאה בשרת. נסו שוב.", 500);
  }
  console.error(err);
  return jsonError("אירעה שגיאה בלתי צפויה.", 500);
}
