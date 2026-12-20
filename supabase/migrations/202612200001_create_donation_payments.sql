-- MinhoDonate payment ledger.
-- Apply only to a dedicated MinhoDonate Supabase project after reviewing the schema.
create table if not exists public.donation_payments (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('promptpay', 'truemoney', 'gift')),
  provider_transaction_ref text not null,
  amount_satang bigint not null check (amount_satang > 0),
  donor_name text,
  donor_message text,
  anonymous boolean not null default false,
  alert_enabled boolean not null default true,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected', 'expired')),
  provider_payload jsonb,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint donation_payments_provider_ref_unique unique (provider, provider_transaction_ref)
);

create index if not exists donation_payments_status_created_idx
  on public.donation_payments (status, created_at desc);

alter table public.donation_payments enable row level security;

-- No anon/authenticated policies: browser clients must never insert or confirm payments.
-- Server-side code uses a secret Supabase key and must validate provider responses first.
revoke all on table public.donation_payments from anon, authenticated;
grant all on table public.donation_payments to service_role;
