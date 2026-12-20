"use client";

import { useEffect, useState, useTransition } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import type { AdminParticipantListItem } from "@/lib/types";
import {
  AdminApiError,
  mergeParticipants,
  previewMergeParticipants,
  type MergeConflict,
} from "@/lib/adminApiClient";

const STATUS_LABEL: Record<string, string> = {
  attending: "אגיע",
  not_attending: "לא אגיע",
  undecided: "לא יודע",
};

interface ParticipantMergeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  participants: [AdminParticipantListItem, AdminParticipantListItem];
  onMerged: () => void;
}

/**
 * כלי מיזוג משתתפים כפולים: בוחרים מי "מקור" ומי "יעד", המערכת מציגה
 * התנגשויות (אותו אירוע, סטטוס שונה) והמנהל בוחר איזו תגובה תישאר.
 * ראו אפיון סעיף 5.3 + תרחיש 5.
 */
export function ParticipantMergeDialog({
  open,
  onOpenChange,
  participants,
  onMerged,
}: ParticipantMergeDialogProps) {
  const [targetId, setTargetId] = useState(participants[0].id);
  const [conflicts, setConflicts] = useState<MergeConflict[]>([]);
  const [resolutions, setResolutions] = useState<Record<string, "source" | "target">>({});
  const [isPending, startTransition] = useTransition();
  const [isMerging, setIsMerging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sourceId = participants.find((p) => p.id !== targetId)?.id ?? participants[1].id;
  const target = participants.find((p) => p.id === targetId)!;
  const source = participants.find((p) => p.id === sourceId)!;

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    startTransition(async () => {
      try {
        const res = await previewMergeParticipants(sourceId, targetId);
        if (cancelled) return;
        setConflicts(res.conflicts);
        setResolutions(
          Object.fromEntries(res.conflicts.map((c) => [c.eventId, "target" as const]))
        );
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof AdminApiError ? err.message : "טעינת ההתנגשויות נכשלה.");
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open, sourceId, targetId]);

  async function handleConfirmMerge() {
    setIsMerging(true);
    setError(null);
    try {
      await mergeParticipants(sourceId, targetId, resolutions);
      onMerged();
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "המיזוג נכשל.");
    } finally {
      setIsMerging(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content className="fixed start-1/2 top-1/2 z-50 max-h-[90dvh] w-[92vw] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl focus:outline-none">
          <Dialog.Title className="text-lg font-bold text-slate-900">
            מיזוג משתתפים כפולים
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-slate-500">
            כל התגובות של משתתף המקור יועברו למשתתף היעד. משתתף המקור יימחק בסיום.
          </Dialog.Description>

          <fieldset className="mt-4 flex flex-col gap-2">
            <legend className="text-sm font-bold text-slate-700">מי היעד שנשאר?</legend>
            {participants.map((p) => (
              <label
                key={p.id}
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-base"
              >
                <input
                  type="radio"
                  name="target"
                  checked={targetId === p.id}
                  onChange={() => setTargetId(p.id)}
                />
                {p.displayName}
                <span className="text-sm text-slate-400">
                  ({p.responseCount} תגובות)
                </span>
              </label>
            ))}
          </fieldset>

          <p className="mt-3 text-sm text-slate-600">
            מקור (יימחק): <span className="font-bold">{source.displayName}</span> ·
            יעד (יישאר): <span className="font-bold">{target.displayName}</span>
          </p>

          {isPending && (
            <p className="mt-3 text-sm text-slate-500">בודק התנגשויות...</p>
          )}

          {!isPending && conflicts.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-sm font-bold text-undecided">
                נמצאו {conflicts.length} התנגשויות (אותו אירוע, סטטוס שונה) - בחרו איזו תגובה לשמור:
              </p>
              <div className="flex flex-col gap-2">
                {conflicts.map((c) => (
                  <div
                    key={c.eventId}
                    className="rounded-lg border border-undecided-border bg-undecided-bg p-3 text-sm"
                  >
                    <p className="mb-1 font-bold text-slate-800">{c.eventTitle}</p>
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`resolve-${c.eventId}`}
                        checked={resolutions[c.eventId] === "target"}
                        onChange={() =>
                          setResolutions((r) => ({ ...r, [c.eventId]: "target" }))
                        }
                      />
                      השאר את תגובת {target.displayName}: {STATUS_LABEL[c.targetStatus]}
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`resolve-${c.eventId}`}
                        checked={resolutions[c.eventId] === "source"}
                        onChange={() =>
                          setResolutions((r) => ({ ...r, [c.eventId]: "source" }))
                        }
                      />
                      השתמש בתגובת {source.displayName}: {STATUS_LABEL[c.sourceStatus]}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {error && (
            <p className="mt-3 rounded-lg border border-notattend-border bg-notattend-bg px-3 py-2 text-sm text-notattend">
              {error}
            </p>
          )}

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
              disabled={isMerging || isPending}
              onClick={handleConfirmMerge}
              className="rounded-lg bg-brand-600 px-4 py-2 font-bold text-white disabled:opacity-60"
            >
              {isMerging ? "ממזג..." : "בצע מיזוג"}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
