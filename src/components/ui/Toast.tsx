"use client";

import { useEffect } from "react";
import clsx from "clsx";

export interface ToastMessage {
  id: number;
  kind: "success" | "error";
  text: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

/**
 * הודעת פידבק קצרה. הודעת הצלחה נעלמת אוטומטית אחרי כמה שניות;
 * הודעת שגיאה נשארת עד שהמשתמש סוגר אותה או פועל שוב. ראו אפיון סעיף 4.7.
 * aria-live="polite" כדי שקוראי מסך יכריזו על ההודעה.
 */
export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast || toast.kind !== "success") return;
    const timer = setTimeout(onDismiss, 4000);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  return (
    <div
      aria-live="polite"
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4"
    >
      {toast && (
        <div
          className={clsx(
            "fade-in pointer-events-auto flex max-w-content items-center gap-3 rounded-xl border px-4 py-3 text-base shadow-lg",
            toast.kind === "success" &&
              "border-attend-border bg-attend-bg text-attend",
            toast.kind === "error" && "border-notattend-border bg-notattend-bg text-notattend"
          )}
        >
          <span className="flex-1">{toast.text}</span>
          {toast.kind === "error" && (
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-md px-2 py-1 text-sm font-bold underline underline-offset-2"
            >
              סגירה
            </button>
          )}
        </div>
      )}
    </div>
  );
}
