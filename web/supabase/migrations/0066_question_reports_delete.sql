-- Staff can clear a report out of the queue once it's resolved/dismissed
-- (the admin UI only offers this after a report is no longer "open").
create policy question_reports_delete on question_reports for delete
  using (is_staff_or_above());
