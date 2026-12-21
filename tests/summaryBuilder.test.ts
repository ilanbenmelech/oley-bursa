import { describe, expect, it } from "vitest";
import { buildSummaryAndNames, hasMinyan, sortHebrewNames } from "@/lib/summaryBuilder";

describe("buildSummaryAndNames", () => {
  it("עבור 'אגיע' סוכם את מספרי הגברים/נשים/ילדים (לא את מספר המשתתפים)", () => {
    const { summary } = buildSummaryAndNames([
      { status: "attending", displayName: "א", men: 2, women: 1, children: 0 },
      { status: "attending", displayName: "ב", men: 1, women: 0, children: 3 },
      { status: "not_attending", displayName: "ג" },
      { status: "undecided", displayName: "ד" },
    ]);
    expect(summary).toEqual({
      attendingMen: 3,
      attendingWomen: 1,
      attendingChildren: 3,
      notAttending: 1,
      undecided: 1,
    });
  });

  it("משתתף ללא תגובה לא נספר באף סטטוס (רשימה ריקה => הכל אפס)", () => {
    const { summary, namesByStatus } = buildSummaryAndNames([]);
    expect(summary).toEqual({
      attendingMen: 0,
      attendingWomen: 0,
      attendingChildren: 0,
      notAttending: 0,
      undecided: 0,
    });
    expect(namesByStatus).toEqual({ attending: [], notAttending: [], undecided: [] });
  });

  it("רשימת השמות לכל סטטוס תואמת את מספר המשתתפים שבחרו בו (לא את סכום הגברים/נשים/ילדים)", () => {
    const rows = [
      { status: "attending" as const, displayName: "רות", men: 0, women: 1, children: 0 },
      { status: "attending" as const, displayName: "דני", men: 1, women: 0, children: 2 },
      { status: "undecided" as const, displayName: "נעמי" },
    ];
    const { namesByStatus } = buildSummaryAndNames(rows);
    expect(namesByStatus.attending).toEqual([
      { name: "דני", men: 1, women: 0, children: 2 },
      { name: "רות", men: 0, women: 1, children: 0 },
    ]);
    expect(namesByStatus.undecided).toEqual(["נעמי"]);
  });

  it("שדות גברים/נשים/ילדים חסרים נספרים כ-0 (ברירת מחדל בטוחה)", () => {
    const { summary } = buildSummaryAndNames([{ status: "attending", displayName: "א" }]);
    expect(summary).toEqual({
      attendingMen: 0,
      attendingWomen: 0,
      attendingChildren: 0,
      notAttending: 0,
      undecided: 0,
    });
  });

  it("ממיין שמות בסדר אלפביתי עברי", () => {
    const sorted = sortHebrewNames(["תמר", "אבי", "משה", "בועז"]);
    expect(sorted).toEqual(["אבי", "בועז", "משה", "תמר"]);
  });
});

describe("hasMinyan (סף מניין - 10 גברים ומעלה)", () => {
  it("מתחת ל-10 גברים - אין מניין", () => {
    expect(hasMinyan(0)).toBe(false);
    expect(hasMinyan(9)).toBe(false);
  });

  it("10 גברים ומעלה - יש מניין", () => {
    expect(hasMinyan(10)).toBe(true);
    expect(hasMinyan(15)).toBe(true);
  });
});
