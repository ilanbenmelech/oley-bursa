"use client";

import { useEffect, useState, useTransition } from "react";
import clsx from "clsx";
import { formatEventDateTime } from "@/lib/dateFormat";
import { hasMinyan } from "@/lib/summaryBuilder";
import type { AdminEventListItem } from "@/lib/types";
import {
  AdminApiError,
  createAdminEvent,
  deleteAdminEvent,
  fetchAdminEvents,
  updateAdminEvent,
  type EventFormInput,
} from "@/lib/adminApiClient";
import { EventForm } from "@/components/admin/EventForm";
import { ConfirmDeleteDialog } from "@/components/admin/ConfirmDeleteDialog";

export default function EventsManagerPage() {
  const [events, setEvents] = useState<AdminEventListItem[]>([]);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [isFormOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<AdminEventListItem | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [deletingEvent, setDeletingEvent] = useState<AdminEventListItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  function refresh() {
    startTransition(async () => {
      try {
        const data = await fetchAdminEvents();
        setEvents(data.events);
        setError(null);
      } catch (err) {
        setError(err instanceof AdminApiError ? err.message : "שגיאה בטעינת האירועים.");
      }
    });
  }

  useEffect(() => {
    refresh();
  }, []);

  function openCreateForm() {
    setEditingEvent(null);
    setFormOpen(true);
  }

  function openEditForm(event: AdminEventListItem) {
    setEditingEvent(event);
    setFormOpen(true);
  }

  async function handleSubmitForm(input: EventFormInput) {
    setIsSaving(true);
    try {
      if (editingEvent) {
        await updateAdminEvent(editingEvent.id, input);
      } else {
        await createAdminEvent(input);
      }
      setFormOpen(false);
      refresh();
    } catch (err) {
      alert(err instanceof AdminApiError ? err.message : "שמירה נכשלה.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggleOpen(event: AdminEventListItem) {
    try {
      await updateAdminEvent(event.id, { isOpen: !event.isOpen });
      refresh();
    } catch (err) {
      alert(err instanceof AdminApiError ? err.message : "העדכון נכשל.");
    }
  }

  async function handleConfirmDelete() {
    if (!deletingEvent) return;
    setIsDeleting(true);
    try {
      await deleteAdminEvent(deletingEvent.id);
      setDeletingEvent(null);
      refresh();
    } catch (err) {
      alert(err instanceof AdminApiError ? err.message : "המחיקה נכשלה.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">אירועים</h1>
        <button
          type="button"
          onClick={openCreateForm}
          className="rounded-lg bg-brand-600 px-4 py-2 font-bold text-white"
        >
          הוסף אירוע
        </button>
      </div>
      <p className="mb-4 text-sm text-slate-500">
        האירועים ממוינים אוטומטית לפי תאריך ושעה (אירועים ללא תאריך מוצגים אחרונים).
      </p>

      {isPending && <p className="text-slate-500">טוען...</p>}
      {error && <p className="text-notattend">{error}</p>}

      {!isPending && !error && events.length === 0 && (
        <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-500">
          עדיין לא נוספו אירועים.
        </p>
      )}

      <div className="flex flex-col gap-3">
        {events.map((event) => (
          <div
            key={event.id}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{event.title}</h2>
                <p className="text-sm text-slate-500">
                  {formatEventDateTime(event.eventDate, event.startTime) ||
                    "ללא תאריך"}
                  {event.location ? ` · ${event.location}` : ""}
                </p>
                <p className="mt-1 text-sm">
                  <span
                    className={
                      event.isOpen
                        ? "font-bold text-attend"
                        : "font-bold text-slate-500"
                    }
                  >
                    {event.isOpen ? "פתוח להרשמה" : "סגור"}
                  </span>
                  </p>
                <p className="mt-1 flex flex-wrap gap-1.5 text-sm">
                  <span
                    className={clsx(
                      "rounded px-2 py-0.5 font-bold",
                      hasMinyan(event.attendingMen)
                        ? "bg-attend text-white"
                        : "bg-notattend text-white"
                    )}
                  >
                    גברים: {event.attendingMen}
                  </span>
                  <span className="rounded bg-attend-bg px-2 py-0.5 font-bold text-attend">
                    נשים: {event.attendingWomen}
                  </span>
                  <span className="rounded bg-attend-bg px-2 py-0.5 font-bold text-attend">
                    ילדים: {event.attendingChildren}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleToggleOpen(event)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium"
                >
                  {event.isOpen ? "סגור להרשמה" : "פתח להרשמה"}
                </button>
                <button
                  type="button"
                  onClick={() => openEditForm(event)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium"
                >
                  ערוך
                </button>
                <button
                  type="button"
                  onClick={() => setDeletingEvent(event)}
                  className="rounded-lg border border-notattend-border px-3 py-1.5 text-sm font-medium text-notattend"
                >
                  מחק
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <EventForm
        key={editingEvent?.id ?? "new"}
        open={isFormOpen}
        onOpenChange={setFormOpen}
        initialEvent={editingEvent}
        isSaving={isSaving}
        onSubmit={handleSubmitForm}
      />

      <ConfirmDeleteDialog
        open={deletingEvent !== null}
        onOpenChange={(open) => !open && setDeletingEvent(null)}
        title={`מחיקת האירוע "${deletingEvent?.title ?? ""}"`}
        description="האירוע יוסתר סופית מהדף הציבורי, וכל הבחירות שנרשמו עבורו לא יוצגו עוד. הפעולה אינה הפיכה דרך הממשק."
        isBusy={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
