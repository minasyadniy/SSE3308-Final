
begin;

-- ==========================================
-- 1. PRIVATE REALTIME CHANNEL SECURITY
-- ==========================================

drop policy if exists "Students receive their own task updates"
on realtime.messages;

create policy "Students receive their own task updates"
on realtime.messages
for select
to authenticated
using (
    realtime.messages.extension = 'broadcast'
    and
    (select realtime.topic()) =
        'tasks:' || (select auth.uid())::text
);


-- ==========================================
-- 2. BROADCAST DATABASE CHANGES
-- ==========================================

create or replace function public.broadcast_task_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    owner_id uuid;
begin

    if tg_op = 'DELETE' then
        owner_id := old.user_id;
    else
        owner_id := new.user_id;
    end if;

    perform realtime.send(
        '{}'::jsonb,
        'tasks_changed',
        'tasks:' || owner_id::text,
        true
    );

    return null;

end;
$$;


-- ==========================================
-- 3. TASK REALTIME TRIGGER
-- ==========================================

drop trigger if exists broadcast_tasks_trigger
on public.tasks;

create trigger broadcast_tasks_trigger
after insert or update or delete
on public.tasks
for each row
execute function public.broadcast_task_changes();


-- ==========================================
-- 4. COMPLETION HISTORY REALTIME TRIGGER
-- ==========================================

drop trigger if exists broadcast_completion_trigger
on public.task_completion_events;

create trigger broadcast_completion_trigger
after insert or update or delete
on public.task_completion_events
for each row
execute function public.broadcast_task_changes();


-- ==========================================
-- 5. RESTRICT DIRECT FUNCTION EXECUTION
-- ==========================================

revoke execute
on function public.broadcast_task_changes()
from public, anon, authenticated;

commit;
