-- תיקון: בפרויקט Supabase Cloud הזה, תפקיד service_role לא קיבל אוטומטית
-- הרשאות על טבלאות שנוצרו דרך migrations (שגיאת "permission denied for
-- table events" בייצור). כל הגישה לטבלאות ה-public מתבצעת אך ורק דרך
-- service role client בצד שרת (ראו src/lib/supabase/serviceRole.ts), ולכן
-- התפקיד הזה בלבד צריך הרשאות מפורשות כאן.
grant usage on schema public to service_role;

grant select, insert, update, delete on public.participants to service_role;
grant select, insert, update, delete on public.events to service_role;
grant select, insert, update, delete on public.responses to service_role;
grant select, insert, update, delete on public.admin_audit_log to service_role;

-- כדי שגם טבלאות שייווצרו ב-migrations עתידיות יקבלו את ההרשאה אוטומטית,
-- בלי לחזור על הבאג הזה בכל פעם.
alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;
