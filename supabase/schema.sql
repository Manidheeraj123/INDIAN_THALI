-- ============================================================
-- Indian Thali Tracker — Supabase Schema
-- Run this in the Supabase SQL Editor (Dashboard → SQL Editor)
-- ============================================================

-- ── Users ────────────────────────────────────────────────────
create table public.users (
  id            uuid primary key references auth.users(id) on delete cascade,
  name          text not null,
  email         text not null,
  role          text not null default 'user' check (role in ('user', 'verifier')),
  age           integer,
  gender        text,
  weight_kg     numeric,
  height_cm     numeric,
  diet_preference text,
  created_at    timestamptz not null default now()
);

alter table public.users enable row level security;

create policy "Users can read own profile"
  on public.users for select using (auth.uid() = id);

create policy "Users can update own profile"
  on public.users for update using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.users for insert with check (auth.uid() = id);

-- Verifiers can read all user profiles (needed to show user name in queue)
create policy "Verifiers can read all profiles"
  on public.users for select
  using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'verifier'
    )
  );

-- ── Food Items ───────────────────────────────────────────────
create table public.food_items (
  id                  uuid primary key default gen_random_uuid(),
  name                text not null,
  category            text default 'anytime',
  calories_per_100g   numeric not null,
  protein_per_100g    numeric not null,
  carbs_per_100g      numeric not null,
  fat_per_100g        numeric not null,
  is_veg              boolean default true
);

alter table public.food_items enable row level security;

create policy "Anyone authenticated can read food items"
  on public.food_items for select using (auth.role() = 'authenticated');

-- ── Meals ────────────────────────────────────────────────────
create table public.meals (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.users(id) on delete cascade,
  meal_type     text not null check (meal_type in ('breakfast', 'lunch', 'dinner')),
  meal_date     date not null,
  photo_url     text,
  note          text,
  status        text not null default 'pending' check (status in ('pending', 'reviewed')),
  uploaded_at   timestamptz not null default now(),
  reviewed_at   timestamptz,
  reviewed_by   uuid references public.users(id)
);

alter table public.meals enable row level security;

create policy "Users can read own meals"
  on public.meals for select using (auth.uid() = user_id);

create policy "Users can insert own meals"
  on public.meals for insert with check (auth.uid() = user_id);

create policy "Verifiers can read all meals"
  on public.meals for select
  using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'verifier'
    )
  );

create policy "Verifiers can update meals"
  on public.meals for update
  using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'verifier'
    )
  );

-- ── Meal Items ───────────────────────────────────────────────
create table public.meal_items (
  id            uuid primary key default gen_random_uuid(),
  meal_id       uuid not null references public.meals(id) on delete cascade,
  food_item_id  uuid not null references public.food_items(id),
  weight_grams  numeric not null,
  calories      numeric not null,
  protein       numeric not null,
  carbs         numeric not null,
  fat           numeric not null
);

alter table public.meal_items enable row level security;

create policy "Users can read meal items of own meals"
  on public.meal_items for select
  using (
    exists (
      select 1 from public.meals m
      where m.id = meal_id and m.user_id = auth.uid()
    )
  );

create policy "Verifiers can read all meal items"
  on public.meal_items for select
  using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'verifier'
    )
  );

create policy "Verifiers can insert meal items"
  on public.meal_items for insert
  with check (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'verifier'
    )
  );

-- ── Push Tokens ──────────────────────────────────────────────
create table public.push_tokens (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid unique not null references public.users(id) on delete cascade,
  token     text not null,
  updated_at timestamptz not null default now()
);

alter table public.push_tokens enable row level security;

create policy "Users can manage own push token"
  on public.push_tokens for all using (auth.uid() = user_id);

-- ── Storage Bucket ───────────────────────────────────────────
-- Run in Supabase Dashboard → Storage → Create bucket named "meal-photos"
-- Set to Public = true so photo URLs are accessible without auth.
-- Or run:
-- insert into storage.buckets (id, name, public) values ('meal-photos', 'meal-photos', true);

-- Storage policy (after creating the bucket):
-- create policy "Authenticated users can upload"
--   on storage.objects for insert
--   with check (bucket_id = 'meal-photos' and auth.role() = 'authenticated');
-- create policy "Public read"
--   on storage.objects for select
--   using (bucket_id = 'meal-photos');

-- ── Seed: Food Items ─────────────────────────────────────────
insert into public.food_items (name, category, calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, is_veg) values
  ('Roti (wheat)',          'anytime',   297, 11.0, 56.0,  3.7, true),
  ('Plain rice (cooked)',   'anytime',   130,  2.7, 28.0,  0.3, true),
  ('Dal (toor, cooked)',    'anytime',   116,  7.0, 20.0,  0.4, true),
  ('Paneer',                'anytime',   265, 18.3,  1.2, 20.8, true),
  ('Aloo sabzi',            'anytime',   120,  2.0, 18.0,  4.5, true),
  ('Curd (plain)',          'anytime',    98,  3.5,  4.7,  4.3, true),
  ('Chapati with ghee',     'anytime',   320, 10.0, 55.0,  7.0, true),
  ('Idli',                  'breakfast',  58,  2.0, 12.0,  0.4, true),
  ('Dosa (plain)',          'breakfast', 168,  3.9, 29.0,  3.7, true),
  ('Sambar',                'anytime',    85,  4.5, 11.0,  2.8, true),
  ('Chicken curry',         'anytime',   180, 16.0,  4.0, 11.0, false),
  ('Rajma (cooked)',        'anytime',   127,  8.7, 22.8,  0.5, true),
  ('Poha',                  'breakfast', 180,  3.5, 35.0,  4.0, true),
  ('Upma',                  'breakfast', 142,  3.8, 23.0,  4.5, true),
  ('Palak paneer',          'anytime',   162,  7.5,  5.0, 12.8, true),
  ('Chhole (cooked)',       'anytime',   164,  8.9, 27.4,  2.6, true),
  ('Egg (boiled)',          'anytime',   155, 13.0,  1.1, 11.0, false),
  ('Fish curry',            'anytime',   155, 17.0,  5.0,  7.0, false),
  ('Biryani (chicken)',     'lunch',     220, 10.0, 30.0,  7.0, false),
  ('Vegetable biryani',     'lunch',     185,  4.5, 34.0,  4.0, true),
  ('Papad (roasted)',       'anytime',   350, 22.0, 54.0,  1.5, true),
  ('Pickle (mango)',        'anytime',    90,  1.0,  8.0,  6.0, true),
  ('Raita',                 'anytime',    72,  3.0,  6.0,  3.5, true),
  ('Khichdi',               'anytime',   130,  5.0, 22.0,  3.0, true),
  ('Puri',                  'breakfast', 330, 10.0, 50.0, 11.0, true),
  ('Aloo paratha',          'breakfast', 280,  6.0, 40.0, 11.0, true),
  ('Lassi (sweet)',         'anytime',    88,  3.2, 13.0,  2.5, true),
  ('Chai (with milk)',      'anytime',    55,  2.0,  7.0,  2.0, true);
