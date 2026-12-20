"use client";

import { useEffect, useRef, useState } from "react";
import type { AttendanceCounts } from "@/lib/types";

interface AttendanceCountsFieldsProps {
  counts: AttendanceCounts;
  disabled: boolean;
  onChange: (counts: AttendanceCounts) => void;
}

const FIELDS: { key: keyof AttendanceCounts; label: string }[] = [
  { key: "men", label: "גברים" },
  { key: "women", label: "נשים" },
  { key: "children", label: "ילדים" },
];

const MAX_COUNT = 999;
const COMMIT_DELAY_MS = 500;

function clamp(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(MAX_COUNT, Math.max(0, Math.trunc(value)));
}

/**
 * שלושה שדות מספריים (גברים/נשים/ילדים) המוצגים ליד כל אירוע רק כאשר נבחר
 * "אגיע" (לפי בקשת המשתמש). שינוי נשמר אוטומטית מעט לאחר ההקלדה האחרונה,
 * כדי לא לשלוח בקשת שמירה על כל תו.
 */
export function AttendanceCountsFields({
  counts,
  disabled,
  onChange,
}: AttendanceCountsFieldsProps) {
  // "מתאים state כאשר prop משתנה" (ללא useEffect) - ראו תיעוד React: כשה-counts
  // שמגיעים מבחוץ (מהשרת / מעבר בין משתתפים) משתנים, מסנכרנים את ה-state המקומי
  // תוך כדי רינדור, במקום ב-effect נפרד (שהיה גורם ל-render מדורג מיותר).
  const [syncedCounts, setSyncedCounts] = useState(counts);
  const [local, setLocal] = useState<AttendanceCounts>(counts);
  const commitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (
    syncedCounts.men !== counts.men ||
    syncedCounts.women !== counts.women ||
    syncedCounts.children !== counts.children
  ) {
    setSyncedCounts(counts);
    setLocal(counts);
  }

  useEffect(() => {
    return () => {
      if (commitTimer.current) clearTimeout(commitTimer.current);
    };
  }, []);

  function handleFieldChange(key: keyof AttendanceCounts, rawValue: string) {
    const parsed = clamp(Number.parseInt(rawValue, 10));
    const next = { ...local, [key]: parsed };
    setLocal(next);
    if (commitTimer.current) clearTimeout(commitTimer.current);
    commitTimer.current = setTimeout(() => onChange(next), COMMIT_DELAY_MS);
  }

  return (
    <div
      className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3"
      role="group"
      aria-label="מספר משתתפים מגיעים"
    >
      {FIELDS.map((field) => (
        <label
          key={field.key}
          className="flex flex-col items-center gap-1 text-sm font-medium text-slate-600"
        >
          {field.label}
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_COUNT}
            disabled={disabled}
            value={local[field.key]}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            className="w-full rounded-lg border-2 border-slate-300 px-2 py-1.5 text-center text-base disabled:bg-slate-100 disabled:text-slate-400"
          />
        </label>
      ))}
    </div>
  );
}
