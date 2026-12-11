
# Схема базы данных MedCare

База данных реализована в Supabase (PostgreSQL). Схема содержит три основные таблицы: профили пользователей, врачи и записи на приём.

| Таблица | Назначение | Поля и типы | Связи | Миграция |
|---|---|---|---|---|
| `profiles` | Профили пользователей и хранение ролей | `id` — uuid (PK); `full_name` — text; `role` — text; `created_at` — timestamptz | `id` связан с `auth.users(id)` | `20261209191710_create_medcare_schema.sql` |
| `doctors` | Каталог врачей | `id` — bigint (PK); `full_name` — text; `specialty` — text; `experience_years` — integer; `rating` — numeric(2,1); `price` — numeric(10,2); `clinic` — text; `created_at` — timestamptz | Связана с `appointments` через `doctors.id` | `20261209191710_create_medcare_schema.sql` |
| `appointments` | Записи пациентов на приём | `id` — bigint (PK); `patient_id` — uuid; `doctor_id` — bigint; `appointment_date` — date; `appointment_time` — time; `status` — text; `created_at` — timestamptz | `patient_id` → `profiles.id`; `doctor_id` → `doctors.id` | `20261209191710_create_medcare_schema.sql` |

## Ограничения и индексы

- `profiles.role`: допускает значения `patient` и `admin`. По умолчанию — `patient`.
- `doctors.experience_years`: не может быть отрицательным.
- `doctors.rating`: от 0 до 5.
- `doctors.price`: не может быть отрицательной.
- `appointments.status`: допускает `pending`, `confirmed`, `completed`, `cancelled`.
- Для одной комбинации врача, даты и времени предусмотрена уникальность записи.
- Для `appointments.patient_id` и `appointments.doctor_id` созданы индексы.

## Дополнительные механизмы

- `handle_new_user()` — автоматически создаёт профиль при регистрации пользователя.
- `is_admin()` — проверяет, имеет ли пользователь роль администратора.
- `validate_appointment()` — проверяет права пользователя и корректность даты и времени записи.
- Row Level Security (RLS) включён для всех трёх таблиц.
