import { describe, expect, it } from "vitest";
import {
  cleanDisplayName,
  isValidDisplayName,
  looksLikeSuspiciousName,
  normalizeName,
} from "@/lib/normalizeName";

describe("normalizeName", () => {
  it("מסיר רווחים מיותרים בתחילה ובסוף", () => {
    expect(normalizeName("   רות כהן   ")).toBe("רות כהן");
  });

  it("מכווץ רצף רווחים לרווח אחד", () => {
    expect(normalizeName("רות    כהן")).toBe("רות כהן");
  });

  it("לא רגיש לרישיות באנגלית", () => {
    expect(normalizeName("David Levi")).toBe(normalizeName("david levi"));
    expect(normalizeName("DAVID LEVI")).toBe("david levi");
  });

  it("שני קלטים שונים בכתיב אך זהים לאחר נרמול מניבים אותה תוצאה (תרחיש 2 באפיון)", () => {
    expect(normalizeName("אבי לוי")).toBe(normalizeName("  אבי   לוי  "));
  });

  it("שני שמות שונים באמת נשארים שונים לאחר נרמול", () => {
    expect(normalizeName("רות כהן")).not.toBe(normalizeName("רות לוי"));
  });
});

describe("cleanDisplayName", () => {
  it("שומר על האיות המקורי, רק מקצץ רווחים מיותרים", () => {
    expect(cleanDisplayName("  Ruth  Cohen  ")).toBe("Ruth Cohen");
  });
});

describe("isValidDisplayName", () => {
  it("דוחה שם קצר מדי", () => {
    expect(isValidDisplayName("א")).toBe(false);
    expect(isValidDisplayName(" א ")).toBe(false);
  });

  it("דוחה שם ארוך מ-80 תווים", () => {
    expect(isValidDisplayName("א".repeat(81))).toBe(false);
  });

  it("מקבל שם בטווח התקין", () => {
    expect(isValidDisplayName("רות כהן")).toBe(true);
    expect(isValidDisplayName("אב")).toBe(true);
    expect(isValidDisplayName("א".repeat(80))).toBe(true);
  });
});

describe("looksLikeSuspiciousName", () => {
  it("מזהה שם שמורכב אך ורק מספרות", () => {
    expect(looksLikeSuspiciousName("12345")).toBe(true);
  });

  it("לא מסמן שם רגיל כחשוד", () => {
    expect(looksLikeSuspiciousName("רות כהן")).toBe(false);
    expect(looksLikeSuspiciousName("David 2")).toBe(false);
  });
});
