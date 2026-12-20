import { z } from "zod";

/** קלט: POST /api/public/participants/resolve */
export const resolveParticipantSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "יש להזין שם"),
});

const attendanceCountSchema = z
  .number()
  .int("יש להזין מספר שלם")
  .min(0, "המספר לא יכול להיות שלילי")
  .max(999, "מספר גדול מדי")
  .optional();

/** קלט: PUT /api/public/responses */
export const upsertResponseSchema = z.object({
  participantId: z.string().uuid("מזהה משתתף לא תקין"),
  eventId: z.string().uuid("מזהה אירוע לא תקין"),
  status: z.enum(["attending", "not_attending", "undecided"], {
    message: "סטטוס לא תקין",
  }),
  /** רלוונטי רק כאשר status === "attending"; מתעלמים מהם עבור סטטוסים אחרים. */
  men: attendanceCountSchema,
  women: attendanceCountSchema,
  children: attendanceCountSchema,
  /**
   * true = קבע את הבחירה הזו (סטטוס + מספרים) כברירת מחדל של המשתתף, ותחיל
   * אותה מיידית על כל אירוע פתוח אחר שטרם נערך וללא תגובה מפורשת קודמת.
   */
  setAsDefault: z.boolean().optional(),
});

/** קלט: POST/PATCH /api/admin/events */
export const eventFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "כותרת האירוע היא שדה חובה")
    .max(160, "כותרת ארוכה מדי (עד 160 תווים)"),
  eventDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "תאריך לא תקין")
    .nullable()
    .optional(),
  startTime: z
    .string()
    .regex(/^\d{2}:\d{2}(:\d{2})?$/, "שעה לא תקינה")
    .nullable()
    .optional(),
  location: z.string().max(160, "מקום ארוך מדי (עד 160 תווים)").nullable().optional(),
  description: z
    .string()
    .max(1000, "תיאור ארוך מדי (עד 1000 תווים)")
    .nullable()
    .optional(),
  isOpen: z.boolean().optional(),
  displayOrder: z.number().int().optional(),
});

/** קלט: PATCH /api/admin/participants/{id} */
export const updateParticipantSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
});

/** קלט: POST /api/admin/participants/merge */
export const mergeParticipantsSchema = z.object({
  sourceParticipantId: z.string().uuid(),
  targetParticipantId: z.string().uuid(),
  /**
   * אם true - לא מבצע שינוי בפועל, רק מחזיר את רשימת האירועים בהם יש התנגשות
   * (שני הצדדים סימנו סטטוס), כדי שהמנהל יבחר איזו תגובה לשמור.
   */
  dryRun: z.boolean().optional(),
  /**
   * במקרה של התנגשות תגובה על אותו אירוע (שני הצדדים סימנו סטטוס),
   * מפה של eventId -> "source" | "target" הקובעת איזו תגובה תישאר.
   * אירועים שלא צוינו וקיימת בהם התנגשות - ברירת המחדל היא לשמור את תגובת ה-target.
   */
  conflictResolution: z.record(z.string(), z.enum(["source", "target"])).optional(),
});

/** קלט: PATCH /api/admin/responses/{id} */
export const updateResponseSchema = z.object({
  status: z.enum(["attending", "not_attending", "undecided"]),
  men: attendanceCountSchema,
  women: attendanceCountSchema,
  children: attendanceCountSchema,
});
