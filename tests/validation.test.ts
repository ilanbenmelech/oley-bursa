import { describe, expect, it } from "vitest";
import {
  eventFormSchema,
  resolveParticipantSchema,
  upsertResponseSchema,
} from "@/lib/validation";

describe("upsertResponseSchema", () => {
  const validUuid = "11111111-1111-4111-8111-111111111111";

  it("מקבל קלט תקין", () => {
    const result = upsertResponseSchema.parse({
      participantId: validUuid,
      eventId: validUuid,
      status: "attending",
    });
    expect(result.status).toBe("attending");
  });

  it("דוחה סטטוס לא תקין", () => {
    expect(() =>
      upsertResponseSchema.parse({
        participantId: validUuid,
        eventId: validUuid,
        status: "maybe",
      })
    ).toThrow();
  });

  it("דוחה מזהה שאינו UUID", () => {
    expect(() =>
      upsertResponseSchema.parse({
        participantId: "not-a-uuid",
        eventId: validUuid,
        status: "attending",
      })
    ).toThrow();
  });

  it("מקבל קלט עם פירוט גברים/נשים/ילדים", () => {
    const result = upsertResponseSchema.parse({
      participantId: validUuid,
      eventId: validUuid,
      status: "attending",
      men: 3,
      women: 2,
      children: 1,
    });
    expect(result).toMatchObject({ men: 3, women: 2, children: 1 });
  });

  it("פירוט גברים/נשים/ילדים הוא אופציונלי (ברירת מחדל מוחלת בשרת)", () => {
    const result = upsertResponseSchema.parse({
      participantId: validUuid,
      eventId: validUuid,
      status: "attending",
    });
    expect(result.men).toBeUndefined();
  });

  it("דוחה מספר גברים שלילי", () => {
    expect(() =>
      upsertResponseSchema.parse({
        participantId: validUuid,
        eventId: validUuid,
        status: "attending",
        men: -1,
      })
    ).toThrow();
  });

  it("דוחה מספר שאינו שלם", () => {
    expect(() =>
      upsertResponseSchema.parse({
        participantId: validUuid,
        eventId: validUuid,
        status: "attending",
        women: 1.5,
      })
    ).toThrow();
  });

  it("מקבל setAsDefault כאופציונלי (true/false/חסר)", () => {
    expect(
      upsertResponseSchema.parse({
        participantId: validUuid,
        eventId: validUuid,
        status: "attending",
        setAsDefault: true,
      }).setAsDefault
    ).toBe(true);

    expect(
      upsertResponseSchema.parse({
        participantId: validUuid,
        eventId: validUuid,
        status: "attending",
      }).setAsDefault
    ).toBeUndefined();
  });
});

describe("resolveParticipantSchema", () => {
  it("דוחה שם ריק", () => {
    expect(() => resolveParticipantSchema.parse({ displayName: "" })).toThrow();
  });

  it("מקבל שם תקין", () => {
    expect(resolveParticipantSchema.parse({ displayName: "רות כהן" }).displayName).toBe(
      "רות כהן"
    );
  });
});

describe("eventFormSchema", () => {
  it("דוחה כותרת ארוכה מ-160 תווים", () => {
    expect(() => eventFormSchema.parse({ title: "א".repeat(161) })).toThrow();
  });

  it("דוחה כותרת ריקה", () => {
    expect(() => eventFormSchema.parse({ title: "   " })).toThrow();
  });

  it("מקבל אירוע מינימלי עם כותרת בלבד", () => {
    const result = eventFormSchema.parse({ title: "קבלת שבת" });
    expect(result.title).toBe("קבלת שבת");
  });
});
