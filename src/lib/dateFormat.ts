const WEEKDAY_NAMES = [
  "יום ראשון",
  "יום שני",
  "יום שלישי",
  "יום רביעי",
  "יום חמישי",
  "יום שישי",
  "יום שבת",
];

/**
 * מעצב תאריך (YYYY-MM-DD) + שעה (HH:MM) לפורמט קריא בעברית:
 * "יום שלישי, 14.10.2026, 09:00"
 */
export function formatEventDateTime(
  eventDate: string | null,
  startTime: string | null
): string | null {
  if (!eventDate) return null;

  const [year, month, day] = eventDate.split("-").map(Number);
  if (!year || !month || !day) return null;

  const dateObj = new Date(Date.UTC(year, month - 1, day));
  const weekday = WEEKDAY_NAMES[dateObj.getUTCDay()];
  const dd = String(day).padStart(2, "0");
  const mm = String(month).padStart(2, "0");

  let result = `${weekday}, ${dd}.${mm}.${year}`;
  if (startTime) {
    const [hh, min] = startTime.split(":");
    if (hh && min) result += `, ${hh}:${min}`;
  }
  return result;
}
