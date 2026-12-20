"use client";

import clsx from "clsx";
import type { EventSummaryCounts } from "@/lib/types";
import { hasMinyan } from "@/lib/summaryBuilder";

interface EventSummaryProps {
  summary: EventSummaryCounts;
  onOpenDetails: () => void;
}

/**
 * שורת המונים + כפתור לפתיחת הפירוט השמי. "אגיע" מוצג כשלושה מונים נפרדים
 * (גברים/נשים/ילדים) - סכום המספרים שהוזנו על ידי המשתתפים שבחרו "אגיע".
 * מונה הגברים מסומן באדום כל עוד הוא מתחת למניין (10), ובירוק החל ממנו,
 * לפי בקשת המשתמש. ראו אפיון סעיף 4.4/4.5 ובקשת ההרחבה.
 */
export function EventSummary({ summary, onOpenDetails }: EventSummaryProps) {
  const minyanReached = hasMinyan(summary.attendingMen);

  return (
    <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={clsx(
            "rounded-lg px-2.5 py-1 text-base font-bold",
            minyanReached ? "bg-attend text-white" : "bg-notattend text-white"
          )}
          title={
            minyanReached
              ? "יש מניין (10 גברים ומעלה)"
              : "אין עדיין מניין (פחות מ-10 גברים)"
          }
        >
          גברים: {summary.attendingMen}
        </span>
        <span className="rounded-lg bg-attend-bg px-2.5 py-1 text-base font-bold text-attend">
          נשים: {summary.attendingWomen}
        </span>
        <span className="rounded-lg bg-attend-bg px-2.5 py-1 text-base font-bold text-attend">
          ילדים: {summary.attendingChildren}
        </span>
      </div>

      <p className="text-base text-slate-600">
        <span className="font-bold text-notattend">
          לא אגיע: {summary.notAttending}
        </span>
        {" | "}
        <span className="font-bold text-undecided">
          לא יודע: {summary.undecided}
        </span>
      </p>

      <button
        type="button"
        onClick={onOpenDetails}
        className="self-start text-base font-medium text-brand-700 underline underline-offset-2 hover:text-brand-600"
      >
        לחצו כאן להצגת שמות המשתתפים
      </button>
    </div>
  );
}
