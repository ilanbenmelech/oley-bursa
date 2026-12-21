"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import type { AdminEventListItem } from "@/lib/types";
import type { EventFormInput } from "@/lib/adminApiClient";
import { formatEventDateTime } from "@/lib/dateFormat";

interface EventFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialEvent?: AdminEventListItem | null;
  isSaving: boolean;
  onSubmit: (input: EventFormInput) => Promise<void> | void;
}

/**
 * טופס יצירה/עריכה של אירוע. שדות ודרישות אורך לפי אפיון סעיף 5.2.
 */
export function EventForm({
  open,
  onOpenChange,
  initialEvent,
  isSaving,
  onSubmit,
}: EventFormProps) {
  const [title, setTitle] = useState(initialEvent?.title ?? "");
  const [eventDate, setEventDate] = useState(initialEvent?.eventDate ?? "");
  const [startTime, setStartTime] = useState(initialEvent?.startTime ?? "");
  const [location, setLocation] = useState(initialEvent?.location ?? "");
  const [description, setDescription] = useState(initialEvent?.description ?? "");
  const [isOpen, setIsOpen] = useState(initialEvent?.isOpen ?? true);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("כותרת האירוע היא שדה חובה.");
      return;
    }
    if (trimmedTitle.length > 160) {
      setError("כותרת ארוכה מדי (עד 160 תווים).");
      return;
    }
    setError(null);
    await onSubmit({
      title: trimmedTitle,
      eventDate: eventDate || null,
      startTime: startTime || null,
      location: location.trim() || null,
      description: description.trim() || null,
      isOpen,
    });
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content className="fixed start-1/2 top-1/2 z-50 max-h-[90dvh] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl focus:outline-none">
          <Dialog.Title className="mb-4 text-lg font-bold text-slate-900">
            {initialEvent ? "עריכת אירוע" : "הוספת אירוע"}
          </Dialog.Title>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <label className="text-sm font-medium text-slate-700">
              כותרת *
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={160}
                required
                className="mt-1 w-full rounded-lg border-2 border-slate-300 px-3 py-2 text-base"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm font-medium text-slate-700">
                תאריך
                <input
                  type="date"
                  value={eventDate ?? ""}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border-2 border-slate-300 px-3 py-2 text-base"
                />
                {eventDate && (
                  <span className="mt-1 block text-xs font-normal text-slate-500">
                    {formatEventDateTime(eventDate, null)}
                  </span>
                )}
              </label>
              <label className="text-sm font-medium text-slate-700">
                שעת התחלה
                <input
                  type="time"
                  value={startTime ?? ""}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="mt-1 w-full rounded-lg border-2 border-slate-300 px-3 py-2 text-base"
                />
              </label>
            </div>

            <label className="text-sm font-medium text-slate-700">
              מקום
              <input
                value={location ?? ""}
                onChange={(e) => setLocation(e.target.value)}
                maxLength={160}
                className="mt-1 w-full rounded-lg border-2 border-slate-300 px-3 py-2 text-base"
              />
            </label>

            <label className="text-sm font-medium text-slate-700">
              תיאור קצר
              <textarea
                value={description ?? ""}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={1000}
                rows={3}
                className="mt-1 w-full rounded-lg border-2 border-slate-300 px-3 py-2 text-base"
              />
            </label>

            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={isOpen}
                onChange={(e) => setIsOpen(e.target.checked)}
                className="h-5 w-5"
              />
              האירוע פתוח להרשמה
            </label>

            {error && (
              <p className="rounded-lg border border-notattend-border bg-notattend-bg px-3 py-2 text-sm text-notattend">
                {error}
              </p>
            )}

            <div className="mt-2 flex justify-end gap-2">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700"
                >
                  ביטול
                </button>
              </Dialog.Close>
              <button
                type="submit"
                disabled={isSaving}
                className="rounded-lg bg-brand-600 px-4 py-2 font-bold text-white disabled:opacity-60"
              >
                {isSaving ? "שומר..." : "שמירה"}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
