import type { Metadata, Viewport } from "next";
import "./globals.css";

// משתמשים בגופני המערכת (ולא ב-next/font/google) כדי שהבנייה לא תהיה תלויה
// בגישת רשת ל-Google Fonts בזמן build - חשוב לפריסה אמינה ולסביבות CI/רשת מוגבלת.
// גופני המערכת (Segoe UI / Arial / Helvetica) תומכים היטב בעברית בכל הפלטפורמות.

const siteTitle =
  process.env.NEXT_PUBLIC_SITE_TITLE || "עולי בורסה - רישום הגעה לתפילות/אזכרות/אירועים";

export const metadata: Metadata = {
  title: siteTitle,
  description: "רישום הגעה לאירועים ותפילות - בחרו את שמכם וסמנו האם תגיעו",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="he" dir="rtl">
      <body className="font-sans text-[18px] leading-relaxed">
        {children}
      </body>
    </html>
  );
}
