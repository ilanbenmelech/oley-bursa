"use client";

import * as Dialog from "@radix-ui/react-dialog";
import type { EventResponseNames } from "@/lib/types";

interface ParticipantsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eventTitle: string;
  namesByStatus: EventResponseNames;
}

function NameGroup({
  title,
  colorClass,
  names,
}: {
  title: string;
  colorClass: string;
  names: string[];
}) {
  return (
    <div className="mb-4 last:mb-0">
      <h3 className={`mb-1 text-lg font-bold ${colorClass}`}>
        {title} ({names.length})
      </h3>
      {names.length > 0 ? (
        <p className="text-base leading-loose text-slate-700">
          {names.join(", ")}
        </p>
      ) : (
        <p className="text-base text-slate-400">אין עדיין משתתפים בקבוצה זו</p>
      )}
    </div>
  );
}

/**
 * חלון פירוט שמי (modal) - שלושת הסטטוסים גלויים לכולם, כולל שמות.
 * במסכים קטנים: modal בגובה מותאם עם גלילה פנימית, כפתור סגירה תמיד גלוי.
 * ראו אפיון סעיף 4.6.
 */
export function ParticipantsDialog({
  open,
  onOpenChange,
  eventTitle,
  namesByStatus,
}: ParticipantsDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col rounded-t-2xl bg-white p-5 shadow-2xl focus:outline-none sm:inset-x-auto sm:start-1/2 sm:top-1/2 sm:bottom-auto sm:w-full sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl"
          aria-describedby={undefined}
        >
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="text-xl font-bold text-slate-900">
                {eventTitle}
              </Dialog.Title>
              <p className="text-sm text-slate-500">סיכום ההרשמה</p>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="סגור"
                className="rounded-lg border border-slate-300 px-3 py-2 text-base font-bold text-slate-700 hover:bg-slate-50"
              >
                סגור
              </button>
            </Dialog.Close>
          </div>

          <div className="overflow-y-auto pe-1">
            <NameGroup
              title="אגיע"
              colorClass="text-attend"
              names={namesByStatus.attending.map(
                (entry) => `${entry.name} (${entry.men}, ${entry.women}, ${entry.children})`
              )}
            />
            <NameGroup
              title="לא אגיע"
              colorClass="text-notattend"
              names={namesByStatus.notAttending}
            />
            <NameGroup
              title="לא יודע"
              colorClass="text-undecided"
              names={namesByStatus.undecided}
            />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
