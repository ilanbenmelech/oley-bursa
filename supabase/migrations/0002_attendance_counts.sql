-- ============================================================================
-- 0002_attendance_counts.sql
-- הוספת פירוט מספר משתתפים (גברים/נשים/ילדים) לכל תגובת "אגיע".
-- ברירות מחדל: גבר אחד (1), אישה אחת (0), ילד אחד (0) - תואם לשדות הטופס הציבורי.
-- ============================================================================

alter table responses
  add column if not exists men_count integer not null default 1,
  add column if not exists women_count integer not null default 0,
  add column if not exists children_count integer not null default 0;

alter table responses
  drop constraint if exists responses_men_count_nonneg,
  add constraint responses_men_count_nonneg check (men_count >= 0);

alter table responses
  drop constraint if exists responses_women_count_nonneg,
  add constraint responses_women_count_nonneg check (women_count >= 0);

alter table responses
  drop constraint if exists responses_children_count_nonneg,
  add constraint responses_children_count_nonneg check (children_count >= 0);

comment on column responses.men_count is 'מספר גברים שמגיעים (רלוונטי רק כאשר status=attending; אחרת 0). קובע את חישוב המניין (10 ומעלה).';
comment on column responses.women_count is 'מספר נשים שמגיעות (רלוונטי רק כאשר status=attending; אחרת 0).';
comment on column responses.children_count is 'מספר ילדים שמגיעים (רלוונטי רק כאשר status=attending; אחרת 0).';
