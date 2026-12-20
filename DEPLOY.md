# פריסה לאינטרנט (Deployment)

מדריך שלב-אחר-שלב להעלות את האתר לרשת, כך שיהיה נגיש מכל דפדפן/מכשיר, בלי
שהמחשב שלכם יצטרך להיות דלוק. שלושה שירותים חינמיים (ברמת השימוש של הפרויקט
הזה) נדרשים: **GitHub** (אחסון הקוד), **Supabase Cloud** (מסד נתונים + הזדהות
בענן, במקום ה-Docker המקומי), ו-**Vercel** (הרצת האתר עצמו). הקוד כבר מוכן
לפריסה (Git אותחל, migrations ו-`.env.example` קיימים) - מה שנשאר הוא יצירת
שלושת החשבונות/הפרויקטים וחיבור ביניהם.

> כל שלב כאן דורש התחברות לחשבון שלכם (GitHub / Supabase / Vercel) ולכן אי
> אפשר לבצע אותו באופן אוטומטי מכאן - יש לבצע את הצעדים האלה בעצמכם, לפי
> ההוראות המדויקות בכל שלב.

## שלב 1: יצירת ריפוזיטורי ב-GitHub והעלאת הקוד

1. אם אין לכם חשבון GitHub - הירשמו בחינם ב-https://github.com/signup.
2. ב-https://github.com/new צרו ריפוזיטורי **ריק** (בלי README, בלי .gitignore,
   בלי license - יש לנו כבר הכל) בשם לבחירתכם, לדוגמה `oley-bursa`. אפשר
   Private או Public - אין בקוד סודות (מפתחות ה-API נשארים ב-`.env.local`
   שלא עולה לגיטהאב).
3. GitHub יציג לכם פקודות להרצה. בטרמינל האמיתי שלכם (לא כאן), בתוך תיקיית
   הפרויקט `C:\projects\oley_bursa`, הריצו (ה-git כבר מאותחל עם commit ראשון,
   אז רק צריך לחבר את ה-remote ולדחוף):
   ```
   git remote add origin https://github.com/<שם-המשתמש-שלכם>/oley-bursa.git
   git push -u origin main
   ```

## שלב 2: יצירת פרויקט Supabase בענן

1. הירשמו/התחברו ב-https://supabase.com/dashboard (אפשר עם חשבון GitHub).
2. צרו פרויקט חדש (New Project): בחרו שם, סיסמת מסד נתונים חזקה (שמרו אותה
   במקום בטוח - לא תצטרכו אותה שוב ברוב המקרים, אבל אם תאבדו תצטרכו לאפס),
   ואזור (Region) קרוב אליכם (למשל `eu-central-1` לישראל). ההקמה לוקחת
   כדקה-שתיים.
3. אחרי שהפרויקט מוכן, כנסו ל-**Project Settings -> API** והעתיקו שלושה
   ערכים שישמשו אתכם בשלב 3:
   - **Project URL** (`NEXT_PUBLIC_SUPABASE_URL`)
   - **anon public key** (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - **service_role key** (`SUPABASE_SERVICE_ROLE_KEY`) - סודי! לא לחשוף בקוד
     לקוח ולא לשתף.
4. חברו את ה-CLI המקומי לפרויקט החדש והעלו אליו את מבנה מסד הנתונים
   (migrations + seed, אותו דבר שרץ אצלכם מקומית ב-Docker):
   ```
   npx supabase login
   npx supabase link --project-ref <project-ref-מתוך-כתובת-ה-URL>
   npx supabase db push
   ```
   (`<project-ref>` הוא המזהה שמופיע ב-Project URL, לדוגמה
   `https://abcdefghijk.supabase.co` -> ה-ref הוא `abcdefghijk`.)
   אם תרצו גם את נתוני הדוגמה (seed) - בשלב זה עדיף **לא** להריץ אותם על
   סביבת ייצור אמיתית (הם פיקטיביים), אז דלגו על seed.sql בענן.
5. ב-**Authentication -> URL Configuration** הגדירו זמנית (עד שתקבלו כתובת
   מ-Vercel בשלב 3):
   - **Site URL**: `http://localhost:3000` (אפשר לעדכן בהמשך)
   - תשאירו את זה לעדכן שוב אחרי שלב 3 - זה קריטי כדי שקישור ההתחברות של
     המנהל יעבוד נכון באתר החי (בדיוק כמו התיקון שעשינו לסביבה המקומית).

## שלב 3: פריסת האתר ב-Vercel

1. הירשמו/התחברו ב-https://vercel.com עם חשבון ה-GitHub שלכם.
2. **Add New -> Project**, בחרו את הריפוזיטורי `oley-bursa` שיצרתם בשלב 1.
   Vercel מזהה אוטומטית שזה פרויקט Next.js - אין צורך לשנות הגדרות build.
3. לפני הלחיצה על Deploy, תחת **Environment Variables** הוסיפו את 4 המשתנים
   מתוך `.env.example` עם הערכים האמיתיים מהפרויקט ב-Supabase (שלב 2.3):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_ALLOWED_EMAILS` (למשל `ilanbenmelech@gmail.com`)
   - אפשר גם `NEXT_PUBLIC_SITE_TITLE` אם רוצים לשנות את הכותרת מהברירת מחדל.
4. לחצו **Deploy**. אחרי דקה-שתיים תקבלו כתובת חיה, לדוגמה
   `https://oley-bursa.vercel.app` - זו הכתובת שתשתפו עם כולם.

## שלב 4: חיבור הכתובת החיה בחזרה ל-Supabase (קריטי!)

בלי זה, הכניסה כמנהל (קישור התחברות למייל) תיכשל בדיוק כמו הבאג שתיקנו
מקומית - כי Supabase יחסום הפניה לכתובת שלא ברשימה המורשית.

ב-Supabase Dashboard -> **Authentication -> URL Configuration**:
- **Site URL**: הכתובת שקיבלתם מ-Vercel, למשל `https://oley-bursa.vercel.app`
- **Redirect URLs**: הוסיפו `https://oley-bursa.vercel.app/**`

אם בהמשך תחברו דומיין אישי (שלב 5), חזרו לכאן והוסיפו גם אותו.

## שלב 5 (אופציונלי): דומיין אישי

אם יש לכם דומיין משלכם (למשל `oleybursa.org.il`) - ב-Vercel, תחת הפרויקט ->
**Settings -> Domains**, הוסיפו אותו ועקבו אחר ההוראות (בדרך כלל הוספת רשומת
DNS אצל ספק הדומיין). אל תשכחו לעדכן גם את זה ב-Supabase (שלב 4).

## אחרי הפריסה

- כל `git push` לענף `main` ב-GitHub יגרום ל-Vercel לבנות ולפרוס גרסה חדשה
  אוטומטית - כך יעבדו כל העדכונים העתידיים.
- שליחת מיילים (קישורי התחברות) ב-Supabase Cloud בחינם מוגבלת (כמה מיילים
  בשעה) - מספיק בהחלט לשימוש של מנהל בודד/מספר מנהלים, אך אם זה יהיה בעייתי
  אפשר לעבור במסך הכניסה למצב "דוא״ל וסיסמה" (קיים כבר כברירת מחדל בעמוד
  ההתחברות) ולהגדיר סיסמה למנהל ישירות ב-Supabase Dashboard -> Authentication
  -> Users.
- הסביבה המקומית (Docker + `npm run dev`) ממשיכה לעבוד בדיוק כמו קודם ולא
  מושפעת מהפריסה - שתי הסביבות נפרדות לגמרי (קבצי `.env.local` מול משתני
  הסביבה שהגדרתם ב-Vercel).
