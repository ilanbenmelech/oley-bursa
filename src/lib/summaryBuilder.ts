import type {
  AttendingNameEntry,
  EventResponseNames,
  EventSummaryCounts,
  ResponseStatus,
} from "@/lib/types";

export interface ResponseLike {
  status: ResponseStatus;
  displayName: string | null;
  men?: number;
  women?: number;
  children?: number;
}

const hebrewCollator = new Intl.Collator("he");

/** מספר הגברים הנדרש למניין (תפילה במניין). ראו בקשת המשתמש: מונה הגברים
 * מסומן באדום כל עוד הוא מתחת לסף זה, ובירוק החל ממנו. */
export const MINYAN_THRESHOLD = 10;

export function hasMinyan(menCount: number): boolean {
  return menCount >= MINYAN_THRESHOLD;
}

export function sortHebrewNames(names: string[]): string[] {
  return [...names].sort((a, b) => hebrewCollator.compare(a, b));
}

/** כמו sortHebrewNames אבל עבור רשימת "אגיע" שכוללת גם את פירוט הכמויות לכל שם. */
function sortAttendingEntries(entries: AttendingNameEntry[]): AttendingNameEntry[] {
  return [...entries].sort((a, b) => hebrewCollator.compare(a.name, b.name));
}

/**
 * הופך רשימת תגובות גולמיות (סטטוס + שם משתתף + פירוט גברים/נשים/ילדים) למוני
 * סטטוס + רשימות שמות ממוינות אלפביתית בעברית לכל סטטוס. פונקציה טהורה -
 * נבדקת ביחידה ב-tests/. המונים מתייחסים לתגובה האחרונה והיחידה של כל משתתף
 * לאותו אירוע (constraint unique(participant_id, event_id) במסד הנתונים
 * מבטיח זאת מראש). עבור "אגיע" - הסכום הוא של מספרי הגברים/נשים/ילדים
 * שהוזנו (ולא מספר המשתתפים שנרשמו), ראו אפיון התכונה.
 */
export function buildSummaryAndNames(rows: ResponseLike[]): {
  summary: EventSummaryCounts;
  namesByStatus: EventResponseNames;
} {
  const summary: EventSummaryCounts = {
    attendingMen: 0,
    attendingWomen: 0,
    attendingChildren: 0,
    notAttending: 0,
    undecided: 0,
  };
  const names: EventResponseNames = { attending: [], notAttending: [], undecided: [] };

  for (const row of rows) {
    if (row.status === "attending") {
      summary.attendingMen += row.men ?? 0;
      summary.attendingWomen += row.women ?? 0;
      summary.attendingChildren += row.children ?? 0;
      if (row.displayName) {
        names.attending.push({
          name: row.displayName,
          men: row.men ?? 0,
          women: row.women ?? 0,
          children: row.children ?? 0,
        });
      }
    } else if (row.status === "not_attending") {
      summary.notAttending += 1;
      if (row.displayName) names.notAttending.push(row.displayName);
    } else if (row.status === "undecided") {
      summary.undecided += 1;
      if (row.displayName) names.undecided.push(row.displayName);
    }
  }

  return {
    summary,
    namesByStatus: {
      attending: sortAttendingEntries(names.attending),
      notAttending: sortHebrewNames(names.notAttending),
      undecided: sortHebrewNames(names.undecided),
    },
  };
}
