import { describe, expect, it } from "vitest";
import { todayDateString } from "@/lib/eventEligibility";

describe("todayDateString", () => {
  it("מחזיר תאריך בפורמט YYYY-MM-DD (תואם את עמודת event_date)", () => {
    expect(todayDateString(new Date("2026-12-20T15:30:00.000Z"))).toBe("2026-12-20");
  });

  it("לא תלוי בשעה - רק בתאריך", () => {
    expect(todayDateString(new Date("2026-01-05T00:00:00.000Z"))).toBe("2026-01-05");
    expect(todayDateString(new Date("2026-01-05T23:59:59.000Z"))).toBe("2026-01-05");
  });

  it("משווה כמחרוזות עובד נכון לסדר כרונולוגי (אירוע מחר >= היום)", () => {
    const today = todayDateString(new Date("2026-06-15T10:00:00.000Z"));
    const tomorrow = todayDateString(new Date("2026-06-16T10:00:00.000Z"));
    const yesterday = todayDateString(new Date("2026-06-14T10:00:00.000Z"));
    expect(tomorrow >= today).toBe(true);
    expect(yesterday >= today).toBe(false);
  });
});
