-- QI Quality Intelligence: tabelas complementares para Auditorias e Melhoria Contínua.
-- Libera consulta e atualização de perfis somente para administradores ativos.
-- A função SECURITY DEFINER evita recursão da política ao consultar profiles.
create or replace function public.qi_is_active_admin()
returns boolean
language sql
security definer
set search_path = public
as $
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and status = 'ativo'
      and role = 'administrador'
  );
$;
revoke all on function public.qi_is_active_admin() from public;
grant execute on function public.qi_is_active_admin() to authenticated;

drop policy if exists "qi_admin_read_profiles" on public.profiles;
create policy "qi_admin_read_profiles" on public.profiles
for select to authenticated
using (public.qi_is_active_admin());

drop policy if exists "qi_admin_update_profiles" on public.profiles;
create policy "qi_admin_update_profiles" on public.profiles
for update to authenticated
using (public.qi_is_active_admin())
with check (public.qi_is_active_admin());

-- Completa apenas as colunas usadas pela interface nos módulos já existentes.
-- ADD COLUMN IF NOT EXISTS preserva os registros e as colunas atuais.
alter table public.occurrences
  add column if not exists sector text,
  add column if not exists type text,
  add column if not exists description text,
  add column if not exists impact text,
  add column if not exists improvement_idea text,
  add column if not exists responsible text,
  add column if not exists status text not null default 'pendente',
  add column if not exists created_at timestamptz not null default now();

alter table public.action_plans
  add column if not exists title text,
  add column if not exists description text,
  add column if not exists responsible text,
  add column if not exists due_date date,
  add column if not exists status text not null default 'pendente',
  add column if not exists created_at timestamptz not null default now();

-- Execute no SQL Editor do Supabase. Não altera profiles, occurrences ou action_plans existentes.
create table if not exists public.quality_audits (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  sector text not null,
  auditor text not null,
  findings text not null,
  score numeric(5,2) check (score between 0 and 100),
  status text not null default 'planejada',
  created_at timestamptz not null default now(),
  created_by uuid not null default auth.uid() references auth.users(id)
);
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
  created_by uuid not null default auth.uid() references auth.users(id)
);
alter table public.quality_audits enable row level security;
alter table public.continuous_improvements enable row level security;
drop policy if exists "qi_audits_read_active" on public.quality_audits;
create policy "qi_audits_read_active" on public.quality_audits for select to authenticated
using (exists (select 1 from public.profiles p where p.id=auth.uid() and p.status='ativo'));
drop policy if exists "qi_audits_insert_active" on public.quality_audits;
create policy "qi_audits_insert_active" on public.quality_audits for insert to authenticated
with check (created_by=auth.uid() and exists (select 1 from public.profiles p where p.id=auth.uid() and p.status='ativo'));
drop policy if exists "qi_audits_update_quality" on public.quality_audits;
create policy "qi_audits_update_quality" on public.quality_audits for update to authenticated
using (exists (select 1 from public.profiles p where p.id=auth.uid() and p.status='ativo' and p.role in ('qualidade','gestor','administrador')))
with check (exists (select 1 from public.profiles p where p.id=auth.uid() and p.status='ativo' and p.role in ('qualidade','gestor','administrador')));
drop policy if exists "qi_audits_delete_admin" on public.quality_audits;
create policy "qi_audits_delete_admin" on public.quality_audits for delete to authenticated
using (exists (select 1 from public.profiles p where p.id=auth.uid() and p.status='ativo' and p.role in ('gestor','administrador')));
drop policy if exists "qi_improvements_read_active" on public.continuous_improvements;
create policy "qi_improvements_read_active" on public.continuous_improvements for select to authenticated
using (exists (select 1 from public.profiles p where p.id=auth.uid() and p.status='ativo'));
drop policy if exists "qi_improvements_insert_active" on public.continuous_improvements;
create policy "qi_improvements_insert_active" on public.continuous_improvements for insert to authenticated
with check (created_by=auth.uid() and exists (select 1 from public.profiles p where p.id=auth.uid() and p.status='ativo'));
drop policy if exists "qi_improvements_update_quality" on public.continuous_improvements;
create policy "qi_improvements_update_quality" on public.continuous_improvements for update to authenticated
using (exists (select 1 from public.profiles p where p.id=auth.uid() and p.status='ativo' and p.role in ('qualidade','gestor','administrador')))
with check (exists (select 1 from public.profiles p where p.id=auth.uid() and p.status='ativo' and p.role in ('qualidade','gestor','administrador')));
drop policy if exists "qi_improvements_delete_admin" on public.continuous_improvements;
create policy "qi_improvements_delete_admin" on public.continuous_improvements for delete to authenticated
using (exists (select 1 from public.profiles p where p.id=auth.uid() and p.status='ativo' and p.role in ('gestor','administrador')));
grant select,insert,update,delete on public.quality_audits to authenticated;
grant select,insert,update,delete on public.continuous_improvements to authenticated;
