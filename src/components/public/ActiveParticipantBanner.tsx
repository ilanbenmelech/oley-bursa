"use client";

interface ActiveParticipantBannerProps {
  displayName: string;
  onChangeName: () => void;
}

/**
 * "את/ה מעדכן/ת את הבחירות של: X" - חייב להיות ברור תמיד עבור איזה שם
 * נשמרת הבחירה הנוכחית (אין אימות משתמשים - ראו אפיון סעיפים 4.3, 9, 18).
 */
export function ActiveParticipantBanner({
  displayName,
  onChangeName,
}: ActiveParticipantBannerProps) {
  return (
    <div className="mx-auto flex max-w-content flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-100 bg-brand-50 px-4 py-3">
      <p className="text-lg font-bold text-brand-700">
        את/ה מעדכן/ת את הבחירות של: {displayName}
      </p>
      <button
        type="button"
        onClick={onChangeName}
        className="rounded-lg border border-brand-500 bg-white px-3 py-2 text-base font-medium text-brand-700 hover:bg-brand-50"
      >
        החלפת שם
      </button>
    </div>
  );
}
