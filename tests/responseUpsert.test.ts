import { describe, expect, it } from "vitest";

/**
 * מדמה את סמנטיקת ה-upsert (insert ... on conflict (participant_id, event_id)
 * do update) המתוארת באפיון סעיף 8.3, בלי תלות במסד נתונים אמיתי - כדי לוודא
 * שהחוק העסקי "לכל היותר תגובה אחת לכל שילוב משתתף/אירוע" נשמר (אפיון סעיף 6).
 */
interface ResponseRecord {
  participantId: string;
  eventId: string;
  status: "attending" | "not_attending" | "undecided";
}

function upsertResponse(
  table: ResponseRecord[],
  next: ResponseRecord
): ResponseRecord[] {
  const index = table.findIndex(
    (r) => r.participantId === next.participantId && r.eventId === next.eventId
  );
  if (index === -1) return [...table, next];
  const copy = [...table];
  copy[index] = next;
  return copy;
}

describe("upsertResponse (simulated on-conflict upsert)", () => {
  it("יוצר רשומה חדשה כשאין תגובה קודמת", () => {
    const table = upsertResponse([], {
      participantId: "p1",
      eventId: "e1",
      status: "attending",
    });
    expect(table).toHaveLength(1);
  });

  it("עדכון סטטוס לאותו שילוב מעדכן את הרשומה הקיימת ולא יוצר רשומה נוספת (תרחיש 3)", () => {
    let table: ResponseRecord[] = [];
    table = upsertResponse(table, { participantId: "p1", eventId: "e1", status: "undecided" });
    table = upsertResponse(table, { participantId: "p1", eventId: "e1", status: "attending" });

    expect(table).toHaveLength(1);
    expect(table[0].status).toBe("attending");
  });

  it("משתתפים שונים על אותו אירוע נשמרים כרשומות נפרדות", () => {
    let table: ResponseRecord[] = [];
    table = upsertResponse(table, { participantId: "p1", eventId: "e1", status: "attending" });
    table = upsertResponse(table, { participantId: "p2", eventId: "e1", status: "not_attending" });
    expect(table).toHaveLength(2);
  });

  it("אותו משתתף על אירועים שונים נשמר כרשומות נפרדות", () => {
    let table: ResponseRecord[] = [];
    table = upsertResponse(table, { participantId: "p1", eventId: "e1", status: "attending" });
    table = upsertResponse(table, { participantId: "p1", eventId: "e2", status: "undecided" });
    expect(table).toHaveLength(2);
  });
});
