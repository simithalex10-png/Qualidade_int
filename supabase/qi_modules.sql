-- QI | Quality Intelligence
-- Migration idempotente para estrutura, acesso e políticas do sistema.
-- Execute no SQL Editor do projeto Supabase antes de testar os módulos.

create extension if not exists pgcrypto;

-- 1. Campos complementares do perfil (preserva os dados existentes).
alter table public.profiles
  add column if not exists full_name text,
  add column if not exists email text,
  add column if not exists corp_id text,
  add column if not exists sector text,
  add column if not exists requested_role text,
  add column if not exists role text,
  add column if not exists status text default 'pendente',
  add column if not exists approved_at timestamptz,
  add column if not exists approved_by uuid,
  add column if not exists created_at timestamptz default now();


-- 1.1. Cria/atualiza o perfil após o cadastro no Auth.
-- O nome zz_ faz este gatilho executar depois de gatilhos com nomes comuns,
-- aproveitando qualquer perfil que já tenha sido criado por uma rotina existente.
create or replace function public.qi_sync_profile_from_auth()
returns trigger
language plpgsql
security definer
set search_path = public
as $qi$
begin
  insert into public.profiles
    (id, full_name, email, corp_id, sector, requested_role, role, status, created_at)
  values
    (
      new.id,
      nullif(new.raw_user_meta_data ->> 'full_name',''),
      new.email,
      nullif(new.raw_user_meta_data ->> 'corp_id',''),
      nullif(new.raw_user_meta_data ->> 'sector',''),
      nullif(new.raw_user_meta_data ->> 'requested_role',''),
      'rep',
      'pendente',
      now()
    )
  on conflict (id) do update set
    full_name = coalesce(public.profiles.full_name, excluded.full_name),
    email = coalesce(public.profiles.email, excluded.email),
    corp_id = coalesce(public.profiles.corp_id, excluded.corp_id),
    sector = coalesce(public.profiles.sector, excluded.sector),
    requested_role = coalesce(public.profiles.requested_role, excluded.requested_role),
    role = coalesce(public.profiles.role, excluded.role),
    status = coalesce(public.profiles.status, excluded.status);
  return new;
end;
$qi$;

drop trigger if exists zz_qi_profile_sync on auth.users;
create trigger zz_qi_profile_sync
after insert on auth.users
for each row execute function public.qi_sync_profile_from_auth();

-- 2. Funções de autorização sem recursão de RLS.
create or replace function public.qi_is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and lower(coalesce(p.status,'')) = 'ativo'
  );
$$;

create or replace function public.qi_has_role(allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and lower(coalesce(p.status,'')) = 'ativo'
      and lower(coalesce(p.role,'')) = any(allowed_roles)
  );
$$;

create or replace function public.qi_is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.qi_has_role(array['administrador']);
$$;

revoke all on function public.qi_is_active_user() from public;
revoke all on function public.qi_has_role(text[]) from public;
revoke all on function public.qi_is_active_admin() from public;
grant execute on function public.qi_is_active_user() to authenticated;
grant execute on function public.qi_has_role(text[]) to authenticated;
grant execute on function public.qi_is_active_admin() to authenticated;

-- 3. Perfis: cada pessoa consulta o próprio perfil; administradores gerenciam usuários.
alter table public.profiles enable row level security;
drop policy if exists "qi_profile_read_self" on public.profiles;
create policy "qi_profile_read_self" on public.profiles
for select to authenticated using (id = auth.uid());
drop policy if exists "qi_admin_read_profiles" on public.profiles;
create policy "qi_admin_read_profiles" on public.profiles
for select to authenticated using (public.qi_is_active_admin());
drop policy if exists "qi_admin_update_profiles" on public.profiles;
create policy "qi_admin_update_profiles" on public.profiles
for update to authenticated
using (public.qi_is_active_admin())
with check (public.qi_is_active_admin());
grant select, update on public.profiles to authenticated;

-- 4. Ocorrências e planos de ação: acrescenta os campos utilizados pela interface.
alter table public.occurrences
  add column if not exists sector text,
  add column if not exists type text,
  add column if not exists description text,
  add column if not exists impact text,
  add column if not exists improvement_idea text,
  add column if not exists responsible text,
  add column if not exists status text not null default 'pendente',
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists created_by uuid default auth.uid();

alter table public.action_plans
  add column if not exists title text,
  add column if not exists sector text,
  add column if not exists description text,
  add column if not exists responsible text,
  add column if not exists due_date date,
  add column if not exists status text not null default 'pendente',
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists created_by uuid default auth.uid();

alter table public.occurrences enable row level security;
alter table public.action_plans enable row level security;

drop policy if exists "qi_occurrences_read_active" on public.occurrences;
create policy "qi_occurrences_read_active" on public.occurrences
for select to authenticated using (public.qi_is_active_user());
drop policy if exists "qi_occurrences_insert_active" on public.occurrences;
create policy "qi_occurrences_insert_active" on public.occurrences
for insert to authenticated with check (public.qi_is_active_user());
drop policy if exists "qi_occurrences_update_active" on public.occurrences;
create policy "qi_occurrences_update_active" on public.occurrences
for update to authenticated using (public.qi_is_active_user())
with check (public.qi_is_active_user());
drop policy if exists "qi_occurrences_delete_admin" on public.occurrences;
create policy "qi_occurrences_delete_admin" on public.occurrences
for delete to authenticated using (public.qi_has_role(array['gestor','administrador']));

drop policy if exists "qi_plans_read_active" on public.action_plans;
create policy "qi_plans_read_active" on public.action_plans
for select to authenticated using (public.qi_is_active_user());
drop policy if exists "qi_plans_insert_staff" on public.action_plans;
create policy "qi_plans_insert_staff" on public.action_plans
for insert to authenticated with check (public.qi_has_role(array['ps','tl','rep','gestor','qualidade','administrador']));
drop policy if exists "qi_plans_update_staff" on public.action_plans;
create policy "qi_plans_update_staff" on public.action_plans
for update to authenticated
using (public.qi_has_role(array['ps','tl','rep','gestor','qualidade','administrador']))
with check (public.qi_has_role(array['ps','tl','rep','gestor','qualidade','administrador']));
drop policy if exists "qi_plans_delete_admin" on public.action_plans;
create policy "qi_plans_delete_admin" on public.action_plans
for delete to authenticated using (public.qi_has_role(array['gestor','administrador']));

grant select, insert, update, delete on public.occurrences to authenticated;
grant select, insert, update, delete on public.action_plans to authenticated;

-- 5. Auditorias.
create table if not exists public.quality_audits (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  sector text not null,
  auditor text not null,
  findings text not null,
  score numeric(5,2) check (score between 0 and 100),
  status text not null default 'planejada',
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users(id)
);
alter table public.quality_audits enable row level security;
drop policy if exists "qi_audits_read_active" on public.quality_audits;
create policy "qi_audits_read_active" on public.quality_audits
for select to authenticated using (public.qi_is_active_user());
drop policy if exists "qi_audits_insert_active" on public.quality_audits;
create policy "qi_audits_insert_active" on public.quality_audits
for insert to authenticated with check (created_by = auth.uid() and public.qi_is_active_user());
drop policy if exists "qi_audits_update_quality" on public.quality_audits;
create policy "qi_audits_update_quality" on public.quality_audits
for update to authenticated
using (public.qi_has_role(array['qualidade','gestor','administrador']))
with check (public.qi_has_role(array['qualidade','gestor','administrador']));
drop policy if exists "qi_audits_delete_admin" on public.quality_audits;
create policy "qi_audits_delete_admin" on public.quality_audits
for delete to authenticated using (public.qi_has_role(array['gestor','administrador']));
grant select, insert, update, delete on public.quality_audits to authenticated;

-- 6. Melhoria contínua.
create table if not exists public.continuous_improvements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  sector text not null,
  problem text not null,
  proposal text not null,
  expected_impact text not null,
  responsible text not null,
  status text not null default 'pendente',
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users(id)
);
alter table public.continuous_improvements enable row level security;
drop policy if exists "qi_improvements_read_active" on public.continuous_improvements;
create policy "qi_improvements_read_active" on public.continuous_improvements
for select to authenticated using (public.qi_is_active_user());
drop policy if exists "qi_improvements_insert_active" on public.continuous_improvements;
create policy "qi_improvements_insert_active" on public.continuous_improvements
for insert to authenticated
with check (created_by = auth.uid() and public.qi_is_active_user());
drop policy if exists "qi_improvements_update_quality" on public.continuous_improvements;
create policy "qi_improvements_update_quality" on public.continuous_improvements
for update to authenticated
using (public.qi_has_role(array['qualidade','gestor','administrador']))
with check (public.qi_has_role(array['qualidade','gestor','administrador']));
drop policy if exists "qi_improvements_delete_admin" on public.continuous_improvements;
create policy "qi_improvements_delete_admin" on public.continuous_improvements
for delete to authenticated using (public.qi_has_role(array['gestor','administrador']));
grant select, insert, update, delete on public.continuous_improvements to authenticated;

-- 7. Índices para filtros e painéis.
create index if not exists qi_occurrences_created_at_idx on public.occurrences(created_at desc);
create index if not exists qi_occurrences_sector_idx on public.occurrences(sector);
create index if not exists qi_occurrences_status_idx on public.occurrences(status);
create index if not exists qi_plans_due_date_idx on public.action_plans(due_date);
create index if not exists qi_audits_created_at_idx on public.quality_audits(created_at desc);
create index if not exists qi_improvements_created_at_idx on public.continuous_improvements(created_at desc);

-- Fim da migração QI.
