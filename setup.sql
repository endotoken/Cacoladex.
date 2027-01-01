-- MUHIMMI: canza YOUR_EMAIL@example.com (a kasa, sau daya) zuwa email dinka kafin ka danna Run.

create table public.tokens (
  id bigint generated always as identity primary key,
  chain text not null check (chain in ('solana','ethereum','bsc','base')),
  address text not null check (address ~ '^(0x[0-9a-fA-F]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$'),
  website text check (website ~* '^https?://' and length(website) <= 200),
  social text check (social ~* '^https?://' and length(social) <= 200),
  status text not null default 'pending' check (status in ('pending','approved')),
  created_at timestamptz not null default now()
);
create unique index tokens_unique on public.tokens
  (chain, (case when address like '0x%' then lower(address) else address end));

create table public.admins (email text primary key);
insert into public.admins values (lower('YOUR_EMAIL@example.com'));

create table public.visits (
  day date not null default current_date,
  visitor uuid not null,
  primary key (day, visitor)
);

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where email = lower(auth.jwt() ->> 'email'))
$$;

alter table public.tokens enable row level security;
alter table public.admins enable row level security;
alter table public.visits enable row level security;

create policy "public reads approved" on public.tokens for select using (status = 'approved' or public.is_admin());
create policy "anyone submits pending" on public.tokens for insert with check (status = 'pending');
create policy "admin updates" on public.tokens for update using (public.is_admin()) with check (public.is_admin());
create policy "admin deletes" on public.tokens for delete using (public.is_admin());
grant select, insert, update, delete on public.tokens to anon, authenticated;

create function public.log_visit(v uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.visits (visitor) values (v) on conflict do nothing
$$;

create function public.admin_stats() returns json
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return (select json_build_object(
    'today', count(distinct visitor) filter (where day = current_date),
    'week',  count(distinct visitor) filter (where day > current_date - 7),
    'total', count(distinct visitor)) from public.visits);
end $$;

grant execute on function public.log_visit(uuid), public.admin_stats(), public.is_admin() to anon, authenticated;
