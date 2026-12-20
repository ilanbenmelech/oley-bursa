"use client";

import { useEffect, useState, useTransition } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import type { AdminParticipantListItem } from "@/lib/types";
import {
  AdminApiError,
  deleteAdminParticipant,
  fetchAdminParticipants,
  updateAdminParticipant,
} from "@/lib/adminApiClient";
import { ConfirmDeleteDialog } from "@/components/admin/ConfirmDeleteDialog";
import { ParticipantMergeDialog } from "@/components/admin/ParticipantMergeDialog";

function EditNameDialog({
  participant,
  onClose,
  onSaved,
}: {
  participant: AdminParticipantListItem;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(participant.displayName);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    setIsSaving(true);
    setError(null);
    try {
      await updateAdminParticipant(participant.id, name);
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "השמירה נכשלה.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog.Root open onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content className="fixed start-1/2 top-1/2 z-50 w-[92vw] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-5 shadow-2xl focus:outline-none">
          <Dialog.Title className="text-lg font-bold text-slate-900">
            עריכת שם משתתף
          </Dialog.Title>
          <label className="mt-3 block text-sm font-medium text-slate-700">
            שם
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              className="mt-1 w-full rounded-lg border-2 border-slate-300 px-3 py-2 text-base"
            />
          </label>
          {error && <p className="mt-2 text-sm text-notattend">{error}</p>}
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700"
            >
              ביטול
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={handleSave}
              className="rounded-lg bg-brand-600 px-4 py-2 font-bold text-white disabled:opacity-60"
            >
              שמירה
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default function ParticipantsManagerPage() {
  const [participants, setParticipants] = useState<AdminParticipantListItem[]>([]);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");

  const [editingParticipant, setEditingParticipant] =
    useState<AdminParticipantListItem | null>(null);
  const [deletingParticipant, setDeletingParticipant] =
    useState<AdminParticipantListItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isMergeOpen, setIsMergeOpen] = useState(false);

  function refresh(query?: string) {
    startTransition(async () => {
      try {
        const data = await fetchAdminParticipants(query);
        setParticipants(data.participants);
        setError(null);
      } catch (err) {
        setError(err instanceof AdminApiError ? err.message : "שגיאה בטעינת המשתתפים.");
      }
    });
  }

  useEffect(() => {
    refresh();
  }, []);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    refresh(searchInput.trim() || undefined);
  }

  function toggleSelected(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(-2)
    );
  }

  async function handleConfirmDelete() {
    if (!deletingParticipant) return;
    setIsDeleting(true);
    try {
      await deleteAdminParticipant(deletingParticipant.id);
      setDeletingParticipant(null);
      setSelectedIds((prev) => prev.filter((id) => id !== deletingParticipant.id));
      refresh(searchInput.trim() || undefined);
    } catch (err) {
      alert(err instanceof AdminApiError ? err.message : "המחיקה נכשלה.");
    } finally {
      setIsDeleting(false);
    }
  }

  const selectedParticipants = participants.filter((p) => selectedIds.includes(p.id));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-900">משתתפים</h1>
        {selectedParticipants.length === 2 && (
          <button
            type="button"
            onClick={() => setIsMergeOpen(true)}
            className="rounded-lg bg-brand-600 px-4 py-2 font-bold text-white"
          >
            מיזוג שני המשתתפים שנבחרו
          </button>
        )}
      </div>

      <form onSubmit={handleSearchSubmit} className="mb-4 flex gap-2">
        <input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="חיפוש לפי שם"
          className="w-full max-w-xs rounded-lg border-2 border-slate-300 px-3 py-2 text-base"
        />
        <button
          type="submit"
          className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700"
        >
          חיפוש
        </button>
      </form>

      {isPending && <p className="text-slate-500">טוען...</p>}
      {error && <p className="text-notattend">{error}</p>}

      {!isPending && !error && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-start text-base">
            <thead className="border-b border-slate-200 bg-slate-50 text-sm text-slate-500">
              <tr>
                <th className="px-3 py-2 font-medium">בחירה למיזוג</th>
                <th className="px-3 py-2 font-medium">שם</th>
                <th className="px-3 py-2 font-medium">נוצר בתאריך</th>
                <th className="px-3 py-2 font-medium">מס&apos; תגובות</th>
                <th className="px-3 py-2 font-medium">פעולות</th>
              </tr>
            </thead>
            <tbody>
              {participants.map((p) => (
                <tr key={p.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(p.id)}
                      onChange={() => toggleSelected(p.id)}
                      className="h-5 w-5"
                    />
                  </td>
                  <td className="px-3 py-2 font-medium text-slate-900">{p.displayName}</td>
                  <td className="px-3 py-2 text-slate-500">
                    {new Date(p.createdAt).toLocaleDateString("he-IL")}
                  </td>
                  <td className="px-3 py-2 text-slate-500">{p.responseCount}</td>
                  <td className="px-3 py-2">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingParticipant(p)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium"
                      >
                        ערוך שם
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingParticipant(p)}
                        className="rounded-lg border border-notattend-border px-3 py-1.5 text-sm font-medium text-notattend"
                      >
                        מחק
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {participants.length === 0 && (
            <p className="p-6 text-center text-slate-500">לא נמצאו משתתפים.</p>
          )}
        </div>
      )}

      {editingParticipant && (
        <EditNameDialog
          participant={editingParticipant}
          onClose={() => setEditingParticipant(null)}
          onSaved={() => refresh(searchInput.trim() || undefined)}
        />
      )}

      <ConfirmDeleteDialog
        open={deletingParticipant !== null}
        onOpenChange={(open) => !open && setDeletingParticipant(null)}
        title={`מחיקת המשתתף/ת "${deletingParticipant?.displayName ?? ""}"`}
        description="פעולה זו תמחק גם את כל התגובות של המשתתף/ת לכל האירועים. הפעולה אינה הפיכה."
        isBusy={isDeleting}
        onConfirm={handleConfirmDelete}
      />

      {selectedParticipants.length === 2 && (
        <ParticipantMergeDialog
          open={isMergeOpen}
          onOpenChange={setIsMergeOpen}
          participants={[selectedParticipants[0], selectedParticipants[1]]}
          onMerged={() => {
            setSelectedIds([]);
            refresh(searchInput.trim() || undefined);
          }}
        />
      )}
    </div>
  );
}
