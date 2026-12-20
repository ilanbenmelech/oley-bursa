-- ============================================================================
-- seed.sql - נתוני דוגמה להרצה מקומית / לבדיקות
-- הרצה: psql "$DATABASE_URL" -f supabase/seed.sql
-- או דרך Supabase CLI: supabase db reset (מריץ migrations + seed אוטומטית)
-- ============================================================================

insert into participants (display_name, normalized_name) values
  ('רות כהן', 'רות כהן'),
  ('דני לוי', 'דני לוי'),
  ('יוסי אברהם', 'יוסי אברהם'),
  ('נעמי לוי', 'נעמי לוי'),
  ('שלמה פרידמן', 'שלמה פרידמן'),
  ('גילה כהן', 'גילה כהן')
on conflict (normalized_name) do nothing;

insert into events (title, event_date, start_time, location, description, is_open, display_order) values
  ('קבלת שבת', current_date + interval '3 days', '18:30', 'בית הכנסת - אולם ראשי', 'תפילת קבלת שבת ואירוח קל אחריה', true, 1),
  ('שיעור תורה שבועי', current_date + interval '5 days', '20:00', 'חדר בית המדרש', null, true, 2),
  ('סעודת מלווה מלכה', current_date + interval '10 days', '19:00', 'אולם האירועים', 'סעודה חגיגית לכל הקהילה, מוזמנים גם בני משפחה', true, 3)
on conflict do nothing;

-- כמה תגובות לדוגמה, על סמך השמות והאירועים שנוצרו לעיל.
-- עבור "attending" כוללים גם פירוט גברים/נשים/ילדים לדוגמה (ראו 0002_attendance_counts.sql);
-- עבור סטטוסים אחרים המספרים הם 0 (לא רלוונטי).
insert into responses (participant_id, event_id, status, men_count, women_count, children_count)
select p.id, e.id, v.status, v.men_count, v.women_count, v.children_count
from (values
  ('רות כהן', 'קבלת שבת', 'attending', 0, 1, 0),
  ('דני לוי', 'קבלת שבת', 'attending', 1, 0, 2),
  ('יוסי אברהם', 'קבלת שבת', 'not_attending', 0, 0, 0),
  ('נעמי לוי', 'קבלת שבת', 'undecided', 0, 0, 0),
  ('רות כהן', 'שיעור תורה שבועי', 'attending', 0, 1, 0),
  ('גילה כהן', 'שיעור תורה שבועי', 'undecided', 0, 0, 0)
) as v(participant_name, event_title, status, men_count, women_count, children_count)
join participants p on p.display_name = v.participant_name
join events e on e.title = v.event_title
on conflict (participant_id, event_id) do nothing;
