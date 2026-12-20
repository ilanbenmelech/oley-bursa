"use client";

import * as Dialog from "@radix-ui/react-dialog";

interface ConfirmDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  isBusy?: boolean;
  onConfirm: () => void;
}

/**
 * חלון אישור מפורש לפני כל פעולה בלתי הפיכה (מחיקת אירוע/משתתף/תגובה, מיזוג).
 * ראו אפיון סעיף 5.2 ו-14 ("בדיקה שאין פעולה בלתי הפיכה בלי אישור").
 */
export function ConfirmDeleteDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "מחיקה",
  isBusy,
  onConfirm,
}: ConfirmDeleteDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content className="fixed start-1/2 top-1/2 z-50 w-[92vw] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-5 shadow-2xl focus:outline-none">
          <Dialog.Title className="text-lg font-bold text-slate-900">
            {title}
          </Dialog.Title>
          <Dialog.Description className="mt-2 text-base text-slate-600">
            {description}
          </Dialog.Description>
          <div className="mt-5 flex justify-end gap-2">
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700"
              >
                ביטול
              </button>
            </Dialog.Close>
            <button
              type="button"
              disabled={isBusy}
              onClick={onConfirm}
              className="rounded-lg bg-notattend px-4 py-2 font-bold text-white disabled:opacity-60"
            >
              {confirmLabel}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
