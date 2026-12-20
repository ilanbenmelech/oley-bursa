"use client";

import { useId, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { cleanDisplayName, isValidDisplayName } from "@/lib/normalizeName";

export interface ParticipantOption {
  id: string;
  displayName: string;
}

interface NameSelectorProps {
  participants: ParticipantOption[];
  onSelectExisting: (participant: ParticipantOption) => void;
  onCreateNew: (displayName: string) => void;
  disabled?: boolean;
}

const hebrewCollator = new Intl.Collator("he");

/**
 * שדה "השם שלי" - combobox נגיש (לא dropdown רגיל):
 * מציג שמות קיימים ממוינים אלפביתית, מסנן בזמן הקלדה, מאפשר בחירה עם מקלדת
 * (חצים, Enter, Escape) ותמיכה מלאה במגע. מאפשר גם הקלדת שם חדש.
 * ראו אפיון סעיפים 4.3 ו-10.
 */
export function NameSelector({
  participants,
  onSelectExisting,
  onCreateNew,
  disabled,
}: NameSelectorProps) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();
  const inputId = useId();

  const sortedParticipants = useMemo(
    () =>
      [...participants].sort((a, b) =>
        hebrewCollator.compare(a.displayName, b.displayName)
      ),
    [participants]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sortedParticipants;
    return sortedParticipants.filter((p) =>
      p.displayName.toLowerCase().includes(q)
    );
  }, [sortedParticipants, query]);

  const trimmedQuery = query.trim();
  const hasExactMatch = filtered.some(
    (p) => p.displayName.toLowerCase() === trimmedQuery.toLowerCase()
  );
  const canOfferCreate =
    trimmedQuery.length > 0 && !hasExactMatch && isValidDisplayName(trimmedQuery);

  // רשימת אופציות מאוחדת: שמות קיימים + "השתמש בשם..." בסוף, אם רלוונטי
  type Option =
    | { kind: "existing"; participant: ParticipantOption }
    | { kind: "create"; label: string };

  const options: Option[] = [
    ...filtered.map((p) => ({ kind: "existing" as const, participant: p })),
    ...(canOfferCreate
      ? [{ kind: "create" as const, label: trimmedQuery }]
      : []),
  ];

  function openList() {
    if (disabled) return;
    setIsOpen(true);
    setActiveIndex(0);
  }

  function closeList() {
    setIsOpen(false);
  }

  function toggleList() {
    if (disabled) return;
    if (isOpen) {
      closeList();
    } else {
      openList();
    }
    inputRef.current?.focus();
  }

  function selectOption(option: Option) {
    if (option.kind === "existing") {
      setQuery(option.participant.displayName);
      onSelectExisting(option.participant);
    } else {
      const cleaned = cleanDisplayName(option.label);
      setQuery(cleaned);
      onCreateNew(cleaned);
    }
    closeList();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (disabled) return;
    if (!isOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      openList();
      e.preventDefault();
      return;
    }
    if (!isOpen) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const option = options[activeIndex] ?? options[0];
      if (option) selectOption(option);
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeList();
    }
  }

  return (
    <div className="relative">
      <label htmlFor={inputId} className="mb-2 block text-lg font-bold text-slate-800">
        השם שלי <span className="text-notattend">*</span>
      </label>
      <input
        id={inputId}
        ref={inputRef}
        type="text"
        role="combobox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={
          isOpen && options[activeIndex]
            ? `${listboxId}-option-${activeIndex}`
            : undefined
        }
        autoComplete="off"
        disabled={disabled}
        placeholder="הקלידו או בחרו את שמכם"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          openList();
        }}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          // מאפשר ללחיצה על אופציה להירשם לפני סגירת הרשימה
          window.setTimeout(closeList, 120);
        }}
        className="w-full rounded-xl border-2 border-slate-300 bg-white px-4 py-3 pe-11 text-lg text-slate-900 shadow-sm disabled:opacity-60"
      />

      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        disabled={disabled}
        onMouseDown={(e) => {
          // onMouseDown (לא onClick) כדי להקדים את אירוע ה-blur של השדה
          e.preventDefault();
          toggleList();
        }}
        className="absolute end-2 top-[38px] flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 disabled:opacity-60"
      >
        <svg
          viewBox="0 0 20 20"
          fill="none"
          className={clsx(
            "h-5 w-5 transition-transform",
            isOpen && "rotate-180"
          )}
          aria-hidden="true"
        >
          <path
            d="M5 7.5L10 12.5L15 7.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {isOpen && options.length > 0 && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="רשימת שמות"
          className="absolute z-40 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-slate-200 bg-white py-1 text-lg shadow-xl"
        >
          {options.map((option, index) => {
            const isActive = index === activeIndex;
            const key =
              option.kind === "existing" ? option.participant.id : "create-new";
            const label =
              option.kind === "existing"
                ? option.participant.displayName
                : `השתמש בשם "${option.label}"`;
            return (
              <li
                key={key}
                id={`${listboxId}-option-${index}`}
                role="option"
                aria-selected={isActive}
                onMouseDown={(e) => {
                  // onMouseDown (לא onClick) כדי להקדים את אירוע ה-blur
                  e.preventDefault();
                  selectOption(option);
                }}
                onMouseEnter={() => setActiveIndex(index)}
                className={clsx(
                  "cursor-pointer px-4 py-3",
                  isActive && "bg-brand-50",
                  option.kind === "create" && "font-bold text-brand-700"
                )}
              >
                {label}
              </li>
            );
          })}
        </ul>
      )}

      {isOpen && options.length === 0 && (
        <div className="absolute z-40 mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-500 shadow-xl">
          לא נמצאו שמות תואמים. אפשר להקליד שם חדש (לפחות 2 תווים).
        </div>
      )}
    </div>
  );
}
