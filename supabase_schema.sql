-- Supabase Schema & RLS for ระบบยืม-คืนอุปกรณ์โสตทัศนศึกษา รพ.สมเด็จพระเจ้าตากสินมหาราช
-- Tables: users, categories, equipment, borrow_records

create extension if not exists pgcrypto;

-- 1. Users table (linked to Supabase Auth auth.users)
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  department text not null default '',
  phone text not null default '',
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'users' and column_name = 'name'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'users' and column_name = 'full_name'
  ) then
    alter table public.users rename column name to full_name;
  end if;
end $$;

-- 2. Categories table
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text default '',
  created_at timestamptz not null default now()
);

-- 3. Equipment table
create table if not exists public.equipment (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  category_id uuid not null references public.categories(id) on delete restrict,
  location text not null,
  status text not null default 'available' check (status in ('available', 'borrowed', 'maintenance', 'damaged')),
  description text not null default '',
  accessories text not null default '',
  created_at timestamptz not null default now()
);

-- 4. Borrow Records table
create table if not exists public.borrow_records (
  id uuid primary key default gen_random_uuid(),
  request_code text not null unique,
  equipment_id uuid not null references public.equipment(id) on delete restrict,
  borrower_id uuid not null references public.users(id) on delete cascade,
  usage_location text not null,
  borrow_date date not null,
  due_date date not null,
  returned_date date,
  purpose text not null,
  status text not null default 'pending' check (status in ('pending', 'active', 'return_pending', 'returned', 'rejected')),
  user_return_note text,
  return_condition text,
  return_note text,
  approved_by text,
  created_at timestamptz not null default now()
);

-- Seed default categories
insert into public.categories (name, description) values
  ('โปรเจกเตอร์', 'เครื่องฉายภาพโปรเจกเตอร์และอุปกรณ์นำเสนอ'),
  ('ไมโครโฟน', 'ไมโครโฟนไร้สายและไมโครโฟนสายสำหรับห้องประชุม'),
  ('กล้องถ่ายภาพและวิดีทัศน์', 'กล้อง DSLR กล้องวิดีโอ และขาตั้งกล้อง'),
  ('ชุดเครื่องเสียงเคลื่อนที่', 'ลำโพงพกพาและเครื่องผสมสัญญาณเสียง'),
  ('ระบบประชุมทางไกล', 'ชุดกล้องและไมโครโฟน Video Conference')
on conflict (name) do nothing;

-- Helper function to check Admin role without RLS recursion
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.users
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Enable Row-Level Security
alter table public.users enable row level security;
alter table public.categories enable row level security;
alter table public.equipment enable row level security;
alter table public.borrow_records enable row level security;

-- Users RLS policies
drop policy if exists "users_select_own_or_admin" on public.users;
create policy "users_select_own_or_admin"
  on public.users for select
  to authenticated
  using (auth.uid() = id or public.is_admin());

drop policy if exists "users_insert_self_as_user" on public.users;
create policy "users_insert_self_as_user"
  on public.users for insert
  to authenticated
  with check (auth.uid() = id and role = 'user');

drop policy if exists "users_update_self_profile" on public.users;
create policy "users_update_self_profile"
  on public.users for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select u.role from public.users u where u.id = auth.uid())
  );

drop policy if exists "users_update_admin" on public.users;
create policy "users_update_admin"
  on public.users for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Categories RLS policies
drop policy if exists "categories_select_authenticated" on public.categories;
create policy "categories_select_authenticated"
  on public.categories for select
  to authenticated
  using (true);

drop policy if exists "categories_admin_write" on public.categories;
create policy "categories_admin_write"
  on public.categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Equipment RLS policies
drop policy if exists "equipment_select_authenticated" on public.equipment;
create policy "equipment_select_authenticated"
  on public.equipment for select
  to authenticated
  using (true);

drop policy if exists "equipment_admin_write" on public.equipment;
create policy "equipment_admin_write"
  on public.equipment for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Borrow Records RLS policies
drop policy if exists "borrow_records_select_own_or_admin" on public.borrow_records;
create policy "borrow_records_select_own_or_admin"
  on public.borrow_records for select
  to authenticated
  using (auth.uid() = borrower_id or public.is_admin());

drop policy if exists "borrow_records_insert_own_pending" on public.borrow_records;
create policy "borrow_records_insert_own_pending"
  on public.borrow_records for insert
  to authenticated
  with check (auth.uid() = borrower_id and status = 'pending');

drop policy if exists "borrow_records_update_user_return_request" on public.borrow_records;
create policy "borrow_records_update_user_return_request"
  on public.borrow_records for update
  to authenticated
  using (auth.uid() = borrower_id and status = 'active')
  with check (auth.uid() = borrower_id and status = 'return_pending');

drop policy if exists "borrow_records_update_admin" on public.borrow_records;
create policy "borrow_records_update_admin"
  on public.borrow_records for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "borrow_records_delete_own_pending_or_admin" on public.borrow_records;
create policy "borrow_records_delete_own_pending_or_admin"
  on public.borrow_records for delete
  to authenticated
  using ((auth.uid() = borrower_id and status = 'pending') or public.is_admin());
