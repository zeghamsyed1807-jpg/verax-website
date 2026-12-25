-- ============================================================
-- VÉRAX Genève — security hardening addendum (run AFTER setup.sql)
-- Admin access is email + password only (owner decision 2026-12-25);
-- no MFA/AAL2 condition anywhere in these policies.
-- Safe to re-run (idempotent).
-- ============================================================

-- force RLS even for table owners via API roles
alter table public.profiles force row level security;
alter table public.orders   force row level security;

-- data integrity / input limits at the database (last line of defence)
alter table public.orders drop constraint if exists orders_total_nonneg;
alter table public.orders add constraint orders_total_nonneg check (total >= 0 and total <= 10000000);
alter table public.orders drop constraint if exists orders_status_valid;
alter table public.orders add constraint orders_status_valid
  check (status in ('Processing','Confirmed','Shipped','Delivered','Cancelled','Refunded'));
alter table public.profiles drop constraint if exists profiles_lengths;
alter table public.profiles add constraint profiles_lengths
  check (char_length(coalesce(full_name,'')) <= 120
     and char_length(coalesce(phone,'')) <= 40
     and char_length(coalesce(email,'')) <= 254);

drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all" on public.profiles
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'zeghamsyed1807@gmail.com'
)
  with check ((auth.jwt() ->> 'email') = 'zeghamsyed1807@gmail.com'
);

drop policy if exists "orders_admin_all" on public.orders;
create policy "orders_admin_all" on public.orders
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'zeghamsyed1807@gmail.com'
)
  with check ((auth.jwt() ->> 'email') = 'zeghamsyed1807@gmail.com'
);

create table if not exists public.audit_logs (
  id         bigint generated always as identity primary key,
  table_name text not null,
  action     text not null,
  row_id     text,
  actor_id   uuid,
  actor_email text,
  created_at timestamptz not null default now()
);
alter table public.audit_logs enable row level security;
alter table public.audit_logs force row level security;
revoke all on public.audit_logs from anon, authenticated;
grant select on public.audit_logs to authenticated;
drop policy if exists "audit_admin_read" on public.audit_logs;
create policy "audit_admin_read" on public.audit_logs
  for select to authenticated
  using ((auth.jwt() ->> 'email') = 'zeghamsyed1807@gmail.com'
);

create or replace function public.log_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_logs(table_name, action, row_id, actor_id, actor_email)
  values (TG_TABLE_NAME, TG_OP,
          coalesce((case when TG_OP='DELETE' then old.id else new.id end)::text,''),
          auth.uid(), auth.jwt() ->> 'email');
  return coalesce(new, old);
end; $$;
drop trigger if exists audit_orders on public.orders;
create trigger audit_orders after insert or update or delete on public.orders
  for each row execute function public.log_change();
drop trigger if exists audit_profiles on public.profiles;
create trigger audit_profiles after insert or update or delete on public.profiles
  for each row execute function public.log_change();

select 'security hardening applied' as status;
