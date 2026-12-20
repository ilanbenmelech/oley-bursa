-- ============================================================================
-- 0003_default_response.sql
-- "ברירת מחדל" למשתתף: סטטוס + פירוט גברים/נשים/ילדים שחלים אוטומטית על כל
-- אירוע פתוח שטרם נערך (event_date is null או עתידי) שהמשתתף לא ענה עליו
-- במפורש, כולל אירועים שייווספו בעתיד. ראו בקשת המשתמש (דצמבר 2026).
-- ============================================================================

alter table participants
  add column if not exists default_status text
    check (default_status in ('attending', 'not_attending', 'undecided')),
  add column if not exists default_men_count integer not null default 1,
  add column if not exists default_women_count integer not null default 0,
  add column if not exists default_children_count integer not null default 0;

alter table participants
  drop constraint if exists participants_default_men_count_nonneg,
  add constraint participants_default_men_count_nonneg check (default_men_count >= 0);

alter table participants
  drop constraint if exists participants_default_women_count_nonneg,
  add constraint participants_default_women_count_nonneg check (default_women_count >= 0);

alter table participants
  drop constraint if exists participants_default_children_count_nonneg,
  add constraint participants_default_children_count_nonneg check (default_children_count >= 0);

comment on column participants.default_status is
  'סטטוס ברירת מחדל שהמשתתף קבע ("קבע כברירת מחדל"). null = אין ברירת מחדל. '
  'חל אוטומטית (ראו src/lib/defaultResponse.ts) על כל אירוע פתוח שטרם נערך '
  'וללא תגובה מפורשת (responses.is_default = false) מאותו משתתף.';

-- ----------------------------------------------------------------------------
-- responses.is_default: true כאשר הרשומה הוחלה אוטומטית מברירת המחדל של
-- המשתתף (ולכן תתעדכן שוב אם ברירת המחדל תשתנה); false כאשר המשתתף ענה
-- במפורש לאותו אירוע ספציפי - רשומה כזו "מוגנת" ולא נדרסת ע"י שינוי עתידי
-- בברירת המחדל (לפי בקשת המשתמש: "האדם יוכל לשנות אירוע בודד").
-- ----------------------------------------------------------------------------
alter table responses
  add column if not exists is_default boolean not null default false;

comment on column responses.is_default is
  'true = הרשומה הוחלה אוטומטית מברירת המחדל של המשתתף, ותתעדכן שוב אם '
  'ברירת המחדל תשתנה. false = המשתתף ענה במפורש על אירוע זה - אינה נדרסת.';
