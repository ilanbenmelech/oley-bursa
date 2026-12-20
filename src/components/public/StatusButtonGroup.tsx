"use client";

import clsx from "clsx";
import type { ResponseStatus } from "@/lib/types";

interface StatusButtonGroupProps {
  currentStatus: ResponseStatus | null;
  disabled: boolean;
  saving: boolean;
  onSelect: (status: ResponseStatus) => void;
}

const OPTIONS: {
  status: ResponseStatus;
  label: string;
  icon: string;
  selectedClasses: string;
  unselectedClasses: string;
}[] = [
  {
    status: "attending",
    label: "אגיע",
    icon: "✓",
    selectedClasses: "border-attend-border bg-attend text-white",
    unselectedClasses:
      "border-attend-border bg-white text-attend hover:bg-attend-bg",
  },
  {
    status: "not_attending",
    label: "לא אגיע",
    icon: "×",
    selectedClasses: "border-notattend-border bg-notattend text-white",
    unselectedClasses:
      "border-notattend-border bg-white text-notattend hover:bg-notattend-bg",
  },
  {
    status: "undecided",
    label: "לא יודע",
    icon: "?",
    selectedClasses: "border-undecided-border bg-undecided text-white",
    unselectedClasses:
      "border-undecided-border bg-white text-undecided hover:bg-undecided-bg",
  },
];

/**
 * שלושה כפתורי סטטוס גדולים (לא תפריט נפתח). כפתור נבחר מסומן ברקע צבעוני,
 * מסגרת בולטת וסמל - בנוסף לטקסט, כדי לא להסתמך על צבע בלבד. ראו אפיון סעיף 4.4.
 */
export function StatusButtonGroup({
  currentStatus,
  disabled,
  saving,
  onSelect,
}: StatusButtonGroupProps) {
  return (
    <div
      role="group"
      aria-label="בחירת סטטוס הגעה"
      className="grid grid-cols-3 gap-2 min-[420px]:gap-3"
    >
      {OPTIONS.map((opt) => {
        const isSelected = currentStatus === opt.status;
        return (
          <button
            key={opt.status}
            type="button"
            aria-pressed={isSelected}
            aria-label={opt.label}
            disabled={disabled || saving}
            onClick={() => onSelect(opt.status)}
            className={clsx(
              "flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-1 py-2 text-base font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
              isSelected ? opt.selectedClasses : opt.unselectedClasses
            )}
          >
            <span className="text-xl leading-none" aria-hidden="true">
              {opt.icon}
            </span>
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
