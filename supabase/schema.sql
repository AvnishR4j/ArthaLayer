create extension if not exists pgcrypto;

create table if not exists public.merchants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  business_type text,
  location text,
  created_at timestamptz not null default now()
);

create table if not exists public.business_activities (
  id text primary key,
  merchant_id uuid not null references public.merchants(id) on delete cascade,
  date date not null,
  raw_text text not null,
  customer text not null,
  items text[] not null default '{}',
  amount integer not null check (amount >= 0),
  status text not null check (status in ('paid', 'pending')),
  channel text not null check (channel in ('voice', 'whatsapp', 'manual')),
  signal text not null check (
    signal in ('credit_sale', 'cash_sale', 'upi_sale', 'due_recovery', 'inventory')
  ),
  confidence numeric(4, 2),
  was_corrected boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.extraction_corrections (
  id uuid primary key default gen_random_uuid(),
  activity_id text references public.business_activities(id) on delete cascade,
  raw_text text not null,
  original_extraction jsonb not null,
  confirmed_extraction jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists business_activities_merchant_date_idx
  on public.business_activities (merchant_id, date desc);

create index if not exists business_activities_customer_idx
  on public.business_activities (merchant_id, customer);

insert into public.merchants (id, name, business_type, location)
values (
  '00000000-0000-0000-0000-000000000001',
  'Sharma Kirana Store',
  'Kirana / Local Retail',
  'India'
)
on conflict (id) do update set
  name = excluded.name,
  business_type = excluded.business_type,
  location = excluded.location;

insert into public.merchants (id, name, business_type, location)
values (
  '00000000-0000-0000-0000-000000000002',
  'Fresh Demo Shop',
  'Local Retail',
  'India'
)
on conflict (id) do update set
  name = excluded.name,
  business_type = excluded.business_type,
  location = excluded.location;
