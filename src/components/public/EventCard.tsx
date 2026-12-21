"use client";

import { useState } from "react";
import clsx from "clsx";
import type { AttendanceCounts, PublicEvent, ResponseStatus } from "@/lib/types";
import { formatEventDateTime } from "@/lib/dateFormat";
import { StatusButtonGroup } from "./StatusButtonGroup";
import { AttendanceCountsFields } from "./AttendanceCountsFields";
import { EventSummary } from "./EventSummary";
import { ParticipantsDialog } from "./ParticipantsDialog";

interface EventCardProps {
  event: PublicEvent;
  currentStatus: ResponseStatus | null;
  currentCounts: AttendanceCounts;
  canRespond: boolean;
  savingStatus: ResponseStatus | null;
  isHighlighted?: boolean;
  onSelectStatus: (eventId: string, status: ResponseStatus) => void;
  onChangeCounts: (eventId: string, counts: AttendanceCounts) => void;
  onSetDefault: (eventId: string) => void;
}

/**
 * כרטיס אירוע בודד: כותרת, תאריך/שעה/מקום/תיאור, כפתורי סטטוס, שדות מספר
 * משתתפים (רק כשנבחר "אגיע"), תיבת "קבע כברירת מחדל", שורת מונים, ופתיחת
 * פירוט שמי. אירוע סגור מוצג לקריאה בלבד עם הודעה מתאימה. ראו אפיון 4.4, 6.
 */
export function EventCard({
  event,
  currentStatus,
  currentCounts,
  canRespond,
  savingStatus,
  isHighlighted = false,
  onSelectStatus,
  onChangeCounts,
  onSetDefault,
}: EventCardProps) {
  const [isDetailsOpen, setDetailsOpen] = useState(false);
  const dateTimeText = formatEventDateTime(event.eventDate, event.startTime);
  const isDisabled = !canRespond || !event.isOpen;

  return (
    <div
      id={`event-${event.id}`}
      className={clsx(
        "rounded-2xl border bg-white p-4 shadow-sm transition-shadow sm:p-5",
        isHighlighted
          ? "border-brand-600 ring-2 ring-brand-500 ring-offset-2"
          : "border-slate-200"
      )}
    >
      <h2 className="text-[22px] font-extrabold leading-tight text-slate-900 sm:text-[26px]">
        {event.title}
      </h2>

      <div className="mt-1 space-y-0.5 text-base text-slate-600">
        {dateTimeText && <p>{dateTimeText}</p>}
        {event.location && <p>{event.location}</p>}
        {event.description && (
          <p className="pt-1 text-slate-700">{event.description}</p>
        )}
      </div>

      {!event.isOpen && (
        <p className="mt-3 rounded-lg bg-slate-100 px-3 py-2 text-base font-medium text-slate-600">
          ההרשמה לאירוע זה נסגרה.
        </p>
      )}

      <div className="mt-4">
        <StatusButtonGroup
          currentStatus={currentStatus}
          disabled={isDisabled}
          saving={savingStatus !== null}
          onSelect={(status) => onSelectStatus(event.id, status)}
        />
      </div>

      {currentStatus === "attending" && (
        <AttendanceCountsFields
          counts={currentCounts}
          disabled={isDisabled || savingStatus !== null}
          onChange={(counts) => onChangeCounts(event.id, counts)}
        />
      )}

      {currentStatus !== null && (
        <label className="mt-3 flex cursor-pointer items-start gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={false}
            disabled={isDisabled || savingStatus !== null}
            onChange={(e) => {
              if (e.target.checked) onSetDefault(event.id);
            }}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300"
          />
          <span>
            קבע את הבחירה הזו כברירת מחדל - תחול אוטומטית גם על אירועים פתוחים
            אחרים (כולל עתידיים) שעוד לא ענית עליהם ישירות
          </span>
        </label>
      )}

      <EventSummary
        summary={event.summary}
        onOpenDetails={() => setDetailsOpen(true)}
      />

      <ParticipantsDialog
        open={isDetailsOpen}
        onOpenChange={setDetailsOpen}
        eventTitle={event.title}
        namesByStatus={event.namesByStatus}
      />
    </div>
  );
}
