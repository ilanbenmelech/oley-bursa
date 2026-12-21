"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import type { PublicEvent } from "@/lib/types";
import { formatHebrewDateShort, getHolidayNames, getParshaName } from "@/lib/hebrewDate";
import { todayDateString } from "@/lib/eventEligibility";

interface MonthlyCalendarProps {
  events: PublicEvent[];
  onSelectEvent: (eventId: string) => void;
}

interface CalendarDayCell {
  dateStr: string;
  dayOfMonth: number;
  hebrewDate: string;
  holidayNames: string[];
  parshaName: string | null;
  events: PublicEvent[];
}

const WEEKDAY_LETTERS = ["א", "ב", "ג", "ד", "ה", "ו", "ש"];

function toDateStr(year: number, monthIndex0: number, day: number): string {
  const mm = String(monthIndex0 + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

/**
 * לוח שנה חודשי (תצוגה נוספת מעל רשימת האירועים הרגילה): לכל יום בחודש
 * מוצג התאריך הלועזי, התאריך העברי המקביל, חגים/מועדים יהודיים-ישראליים
 * החלים בו (אם יש), פרשת השבוע (בשבתות), ואם יש אירוע/ים פתוחים/סגורים
 * באותו יום - רשימה קצרה שלהם (בלי שעה - זו מוצגת בכרטיס המלא שאליו
 * מגלגלים). לחיצה על אירוע ברשימה "מגלגלת" את הדף לכרטיס המלא שלו ברשימה
 * הרגילה (דרך onSelectEvent, ראו src/app/page.tsx). אירועים ללא event_date
 * לא יכולים להופיע כאן (אין להם תא לשבץ אותם בו) - הם ממשיכים להופיע כרגיל
 * רק ברשימה שמתחת ללוח. גובה כל שורה (שבוע) נקבע אוטומטית לפי התא "העמוס"
 * ביותר בה (ברירת המחדל של CSS Grid - אין צורך בקוד נוסף לכך).
 */
export function MonthlyCalendar({ events, onSelectEvent }: MonthlyCalendarProps) {
  const now = new Date();
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() });

  const eventsByDate = useMemo(() => {
    const map = new Map<string, PublicEvent[]>();
    for (const event of events) {
      if (!event.eventDate) continue;
      const list = map.get(event.eventDate) ?? [];
      list.push(event);
      map.set(event.eventDate, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.startTime ?? "").localeCompare(b.startTime ?? ""));
    }
    return map;
  }, [events]);

  const { year, month } = cursor;
  const monthLabel = new Date(year, month, 1).toLocaleDateString("he-IL", {
    month: "long",
    year: "numeric",
  });

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = new Date(year, month, 1).getDay(); // 0=ראשון

  const cells: (CalendarDayCell | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = toDateStr(year, month, day);
    const dateObj = new Date(year, month, day);
    cells.push({
      dateStr,
      dayOfMonth: day,
      hebrewDate: formatHebrewDateShort(dateObj),
      holidayNames: getHolidayNames(dateObj),
      parshaName: getParshaName(dateObj),
      events: eventsByDate.get(dateStr) ?? [],
    });
  }
  while (cells.length % 7 !== 0) cells.push(null);

  const today = todayDateString();

  function goToMonth(delta: number) {
    setCursor((prev) => {
      const total = prev.year * 12 + prev.month + delta;
      return { year: Math.floor(total / 12), month: ((total % 12) + 12) % 12 };
    });
  }

  return (
    <div className="mx-auto mb-6 max-w-content rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => goToMonth(-1)}
          aria-label="חודש קודם"
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-lg font-bold text-slate-700 hover:bg-slate-50"
        >
          ‹
        </button>
        <h2 className="text-lg font-extrabold text-slate-900">{monthLabel}</h2>
        <button
          type="button"
          onClick={() => goToMonth(1)}
          aria-label="חודש הבא"
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-lg font-bold text-slate-700 hover:bg-slate-50"
        >
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-slate-500">
        {WEEKDAY_LETTERS.map((letter) => (
          <div key={letter} className="py-1">
            {letter}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, idx) => {
          if (!cell) return <div key={`empty-${idx}`} />;
          const isToday = cell.dateStr === today;
          return (
            <div
              key={cell.dateStr}
              className={clsx(
                "flex min-h-[64px] flex-col items-center rounded-lg border px-0.5 py-1 sm:min-h-[80px]",
                isToday
                  ? "border-brand-600 bg-brand-50"
                  : "border-slate-100 bg-slate-50/50"
              )}
            >
              <span
                className={clsx(
                  "text-sm font-bold",
                  isToday ? "text-brand-700" : "text-slate-800"
                )}
              >
                {cell.dayOfMonth}
              </span>
              <span className="text-[10px] leading-tight text-slate-400">
                {cell.hebrewDate}
              </span>

              {cell.holidayNames.length > 0 && (
                <div className="mt-0.5 flex w-full flex-col gap-0.5">
                  {cell.holidayNames.map((name) => (
                    <span
                      key={name}
                      className="line-clamp-2 w-full text-center text-[9px] font-medium leading-tight text-amber-700 sm:text-[10px]"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              )}

              {cell.parshaName && (
                <span className="mt-0.5 line-clamp-1 w-full text-center text-[9px] font-medium leading-tight text-indigo-700 sm:text-[10px]">
                  {cell.parshaName}
                </span>
              )}

              <div className="mt-0.5 flex w-full flex-1 flex-col gap-0.5">
                {cell.events.map((event) => (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() => onSelectEvent(event.id)}
                    title={event.title}
                    className={clsx(
                      "line-clamp-2 w-full rounded px-1 py-0.5 text-start text-[9px] font-medium leading-tight sm:text-[10px]",
                      event.isOpen
                        ? "bg-brand-100 text-brand-700 hover:bg-brand-500 hover:text-white"
                        : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                    )}
                  >
                    {event.title}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
