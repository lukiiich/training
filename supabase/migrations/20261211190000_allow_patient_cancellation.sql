create or replace function public.validate_appointment()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $func$
begin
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

      if new.status is distinct from old.status
         and not (old.status = 'pending' and new.status = 'cancelled') then
        raise exception 'Пациент может только отменить ожидающую запись';
      end if;
    end if;
  end if;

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
$func$;
