"use client";

import { useEffect, useState, useTransition } from "react";
import type { AdminEventListItem, ResponseStatus } from "@/lib/types";
import {
  AdminApiError,
  deleteAdminResponse,
  fetchAdminEventResponses,
  fetchAdminEvents,
  updateAdminResponse,
  type AdminEventResponses,
  type AdminResponseRow,
} from "@/lib/adminApiClient";

const COLUMNS: { key: keyof AdminEventResponses; label: string; status: ResponseStatus; colorClass: string }[] = [
  { key: "attending", label: "אגיע", status: "attending", colorClass: "text-attend" },
  { key: "notAttending", label: "לא אגיע", status: "not_attending", colorClass: "text-notattend" },
  { key: "undecided", label: "לא יודע", status: "undecided", colorClass: "text-undecided" },
];

const COUNT_FIELDS = [
  { key: "men" as const, label: "גברים" },
  { key: "women" as const, label: "נשים" },
  { key: "children" as const, label: "ילדים" },
];

function clampCount(value: string): number {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) return 0;
  return Math.max(0, Math.min(999, parsed));
}

function AttendanceCountsEditor({
  row,
  disabled,
  onCommit,
}: {
  row: AdminResponseRow;
  disabled: boolean;
  onCommit: (counts: { men: number; women: number; children: number }) => void;
}) {
  // מתאימים את ה-state המקומי כש-row משתנה (למשל רענון אחרי שמירה), תוך כדי
  // רינדור ולא ב-effect, כדי להימנע מרינדור מדורג מיותר.
  const [syncedRow, setSyncedRow] = useState(row);
  const [local, setLocal] = useState({ men: row.men, women: row.women, children: row.children });

  if (
    syncedRow.men !== row.men ||
    syncedRow.women !== row.women ||
    syncedRow.children !== row.children
  ) {
    setSyncedRow(row);
    setLocal({ men: row.men, women: row.women, children: row.children });
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
      {COUNT_FIELDS.map((field) => (
        <label key={field.key} className="flex items-center gap-1">
          {field.label}
          <input
            type="number"
            min={0}
            max={999}
            disabled={disabled}
            value={local[field.key]}
            onChange={(e) =>
              setLocal((prev) => ({ ...prev, [field.key]: clampCount(e.target.value) }))
            }
            onBlur={() => onCommit(local)}
            className="w-14 rounded border border-slate-300 px-1 py-0.5 text-center disabled:bg-slate-100"
          />
        </label>
      ))}
    </div>
  );
}

export default function ResponsesManagerPage() {
  const [events, setEvents] = useState<AdminEventListItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [responses, setResponses] = useState<AdminEventResponses | null>(null);
  const [isLoadingEvents, setIsLoadingEvents] = useState(true);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [busyResponseId, setBusyResponseId] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminEvents()
      .then((data) => {
        setEvents(data.events);
        if (data.events.length > 0) setSelectedEventId(data.events[0].id);
      })
      .catch((err) =>
        setError(err instanceof AdminApiError ? err.message : "שגיאה בטעינת האירועים.")
      )
      .finally(() => setIsLoadingEvents(false));
  }, []);

  function refreshResponses(eventId: string) {
    if (!eventId) return;
    startTransition(async () => {
      try {
        const data = await fetchAdminEventResponses(eventId);
        setResponses(data);
        setError(null);
      } catch (err) {
        setError(err instanceof AdminApiError ? err.message : "שגיאה בטעינת התגובות.");
      }
    });
  }

  useEffect(() => {
    if (selectedEventId) refreshResponses(selectedEventId);
  }, [selectedEventId]);

  async function handleChangeStatus(row: AdminResponseRow, newStatus: ResponseStatus) {
    setBusyResponseId(row.responseId);
    try {
      await updateAdminResponse(
        row.responseId,
        newStatus,
        newStatus === "attending"
          ? { men: row.men, women: row.women, children: row.children }
          : undefined
      );
      refreshResponses(selectedEventId);
    } catch (err) {
      alert(err instanceof AdminApiError ? err.message : "העדכון נכשל.");
    } finally {
      setBusyResponseId(null);
    }
  }

  async function handleChangeCounts(
    row: AdminResponseRow,
    counts: { men: number; women: number; children: number }
  ) {
    setBusyResponseId(row.responseId);
    try {
      await updateAdminResponse(row.responseId, "attending", counts);
      refreshResponses(selectedEventId);
    } catch (err) {
      alert(err instanceof AdminApiError ? err.message : "העדכון נכשל.");
    } finally {
      setBusyResponseId(null);
    }
  }

  async function handleDelete(row: AdminResponseRow) {
    if (!confirm(`למחוק את התגובה של ${row.displayName}?`)) return;
    setBusyResponseId(row.responseId);
    try {
      await deleteAdminResponse(row.responseId);
      refreshResponses(selectedEventId);
    } catch (err) {
      alert(err instanceof AdminApiError ? err.message : "המחיקה נכשלה.");
    } finally {
      setBusyResponseId(null);
    }
  }

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold text-slate-900">תגובות</h1>

      {isLoadingEvents ? (
        <p className="text-slate-500">טוען אירועים...</p>
      ) : events.length === 0 ? (
        <p className="text-slate-500">עדיין לא נוספו אירועים.</p>
      ) : (
        <>
          <label className="mb-4 block max-w-sm text-sm font-medium text-slate-700">
            בחרו אירוע
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="mt-1 w-full rounded-lg border-2 border-slate-300 px-3 py-2 text-base"
            >
              {events.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title}
                </option>
              ))}
            </select>
          </label>

          {error && <p className="text-notattend">{error}</p>}
          {isPending && <p className="text-slate-500">טוען תגובות...</p>}

          {!isPending && responses && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {COLUMNS.map((col) => (
                <div
                  key={col.key}
                  className="rounded-xl border border-slate-200 bg-white p-3"
                >
                  <h2 className={`mb-2 text-lg font-bold ${col.colorClass}`}>
                    {col.label} ({responses[col.key].length})
                  </h2>
                  <ul className="flex flex-col gap-2">
                    {responses[col.key].map((row) => (
                      <li
                        key={row.responseId}
                        className="flex flex-col gap-1.5 rounded-lg border border-slate-100 px-2 py-1.5 text-sm"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-800">{row.displayName}</span>
                          <div className="flex items-center gap-1">
                            <select
                              aria-label={`שינוי סטטוס עבור ${row.displayName}`}
                              value={col.status}
                              disabled={busyResponseId === row.responseId}
                              onChange={(e) =>
                                handleChangeStatus(row, e.target.value as ResponseStatus)
                              }
                              className="rounded border border-slate-300 px-1 py-1 text-xs"
                            >
                              <option value="attending">אגיע</option>
                              <option value="not_attending">לא אגיע</option>
                              <option value="undecided">לא יודע</option>
                            </select>
                            <button
                              type="button"
                              disabled={busyResponseId === row.responseId}
                              onClick={() => handleDelete(row)}
                              className="rounded border border-notattend-border px-2 py-1 text-xs font-medium text-notattend"
                            >
                              מחק
                            </button>
                          </div>
                        </div>
                        {col.key === "attending" && (
                          <AttendanceCountsEditor
                            row={row}
                            disabled={busyResponseId === row.responseId}
                            onCommit={(counts) => handleChangeCounts(row, counts)}
                          />
                        )}
                      </li>
                    ))}
                    {responses[col.key].length === 0 && (
                      <li className="text-sm text-slate-400">אין תגובות</li>
                    )}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
