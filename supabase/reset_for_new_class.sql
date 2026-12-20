-- Wipes everything a class produced so the project can be reused or the repo shared.
-- Keeps: the `users` table rows (delete those by hand if you want), templates, schema.
-- Run in the Supabase SQL editor. IRREVERSIBLE.

delete from team_submissions;

update team_code
   set code = null, html_code = null, css_code = null,
       lock_user_id = null, lock_username = null,
       lock_acquired_at = null, lock_heartbeat_at = null, lock_expires_at = null,
       updated_at = now();

update phase_control
   set demo_code = '', demo_html = '', demo_css = '', demo_pushed = false
 where id = 1;

-- Remove every account except the teacher(s):
-- delete from users where role <> 'teacher';

-- Uploaded files (student ZIPs and images) are NOT removed by SQL: Supabase blocks direct
-- deletes on storage.objects. Empty the `team-submissions` and `student-images` buckets from
-- Dashboard → Storage → (bucket) → select all → Delete, or use the Storage API.
