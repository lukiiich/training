
-- =====================================================
-- MEDCARE: схема базы данных
-- Основная сущность: appointments (запись на приём)
-- =====================================================

-- 1. ПРОФИЛИ ПОЛЬЗОВАТЕЛЕЙ
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null default 'patient'
    check (role in ('patient', 'admin')),
  created_at timestamptz not null default now()
);

-- 2. ВРАЧИ
create table public.doctors (
  id bigint generated always as identity primary key,
  full_name text not null,
  specialty text not null,
  experience_years integer not null default 0
    check (experience_years >= 0),
  rating numeric(2,1) not null default 0
    check (rating >= 0 and rating <= 5),
  price numeric(10,2) not null
    check (price >= 0),
  clinic text not null,
  created_at timestamptz not null default now()
);

-- 3. ЗАПИСИ НА ПРИЁМ — ОСНОВНАЯ СУЩНОСТЬ
create table public.appointments (
  id bigint generated always as identity primary key,
  patient_id uuid not null
    references public.profiles(id) on delete cascade,
  doctor_id bigint not null
    references public.doctors(id) on delete restrict,
  appointment_date date not null,
  appointment_time time not null,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  unique (doctor_id, appointment_date, appointment_time)
);

-- Индексы для поиска записей
create index appointments_patient_id_idx
  on public.appointments(patient_id);

create index appointments_doctor_id_idx
  on public.appointments(doctor_id);

-- 4. АВТОМАТИЧЕСКОЕ СОЗДАНИЕ ПРОФИЛЯ
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', 'Пациент'),
    'patient'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 5. ПРОВЕРКА РОЛИ АДМИНИСТРАТОРА
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

revoke all on function public.handle_new_user()
from public, anon, authenticated;

-- 6. СЕРВЕРНАЯ ПРОВЕРКА ЗАПИСИ
create or replace function public.validate_appointment()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- Проверки прав пациента
  if auth.uid() is not null
     and not (select public.is_admin()) then

    if tg_op = 'INSERT' then
      if new.patient_id <> (select auth.uid()) then
        raise exception 'Нельзя создать запись для другого пользователя';
      end if;

      if new.status <> 'pending' then
        raise exception 'Новая запись должна иметь статус pending';
      end if;
    end if;

    if tg_op = 'UPDATE' then
      if new.id is distinct from old.id
         or new.patient_id is distinct from old.patient_id
         or new.doctor_id is distinct from old.doctor_id
         or new.created_at is distinct from old.created_at then
        raise exception 'Нельзя изменять идентификаторы и владельца записи';
      end if;

      if new.status is distinct from old.status then
        raise exception 'Изменять статус записи может только администратор';
      end if;
    end if;
  end if;

  -- Проверка даты и времени при создании или переносе записи
  if tg_op = 'INSERT' then
    if new.appointment_date < current_date then
      raise exception 'Дата приёма не может быть в прошлом';
    end if;

    if new.appointment_date = current_date
       and new.appointment_time <= localtime then
      raise exception 'Время приёма уже прошло';
    end if;

  elsif tg_op = 'UPDATE' then
    if new.appointment_date is distinct from old.appointment_date
       or new.appointment_time is distinct from old.appointment_time then

      if new.appointment_date < current_date then
        raise exception 'Дата приёма не может быть в прошлом';
      end if;

      if new.appointment_date = current_date
         and new.appointment_time <= localtime then
        raise exception 'Время приёма уже прошло';
      end if;
    end if;
  end if;

  return new;
end;
$$;

create trigger validate_appointment_before_save
  before insert or update on public.appointments
  for each row execute procedure public.validate_appointment();

-- 7. ВКЛЮЧЕНИЕ RLS
alter table public.profiles enable row level security;
alter table public.doctors enable row level security;
alter table public.appointments enable row level security;

-- 8. ПРАВА НА ТАБЛИЦЫ
revoke all on public.profiles from anon, authenticated;
revoke all on public.doctors from anon, authenticated;
revoke all on public.appointments from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

grant select, insert, update, delete
  on public.doctors to authenticated;

grant select, insert, update, delete
  on public.appointments to authenticated;

grant usage, select on sequence public.doctors_id_seq to authenticated;
grant usage, select on sequence public.appointments_id_seq to authenticated;

-- 9. RLS: ПРОФИЛИ
create policy "Users read own profile or admin reads all"
on public.profiles for select
to authenticated
using (id = (select auth.uid()) or (select public.is_admin()));

create policy "Users update own profile or admin updates all"
on public.profiles for update
to authenticated
using (id = (select auth.uid()) or (select public.is_admin()))
with check (id = (select auth.uid()) or (select public.is_admin()));

-- 10. RLS: ВРАЧИ
create policy "Authenticated users read doctors"
on public.doctors for select
to authenticated
using (true);

create policy "Admins insert doctors"
on public.doctors for insert
to authenticated
with check ((select public.is_admin()));

create policy "Admins update doctors"
on public.doctors for update
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy "Admins delete doctors"
on public.doctors for delete
to authenticated
using ((select public.is_admin()));

-- 11. RLS: ЗАПИСИ НА ПРИЁМ

create policy "Patients read own appointments, admins read all"
on public.appointments for select
to authenticated
using (
  patient_id = (select auth.uid())
  or (select public.is_admin())
);

create policy "Patients create own appointments"
on public.appointments for insert
to authenticated
with check (
  patient_id = (select auth.uid())
  and not (select public.is_admin())
);

create policy "Patients update own appointments, admins update all"
on public.appointments for update
to authenticated
using (
  patient_id = (select auth.uid())
  or (select public.is_admin())
)
with check (
  (
    patient_id = (select auth.uid())
    and patient_id = (select auth.uid())
  )
  or (select public.is_admin())
);

create policy "Patients delete own appointments, admins delete all"
on public.appointments for delete
to authenticated
using (
  patient_id = (select auth.uid())
  or (select public.is_admin())
);
