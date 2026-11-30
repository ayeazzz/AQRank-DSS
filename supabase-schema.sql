-- Skema PostgreSQL / Supabase untuk AQRank-DSS (tanpa Supabase Auth — memakai tabel public.users)
-- Jalankan script ini di Supabase Dashboard -> SQL Editor

-- Bersihkan tabel lama jika sebelumnya sempat memakai skema auth.users
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();
drop function if exists public.save_calculation_tx(text, text, jsonb, jsonb, jsonb, jsonb);
drop function if exists public.save_calculation_tx(bigint, text, text, jsonb, jsonb, jsonb, jsonb);

drop table if exists public.calculation_results cascade;
drop table if exists public.alternative_values cascade;
drop table if exists public.alternatives cascade;
drop table if exists public.criteria cascade;
drop table if exists public.calculations cascade;
drop table if exists public.profiles cascade;
drop table if exists public.users cascade;

-- 1. Tabel users
create table public.users (
  user_id bigint generated always as identity primary key,
  name varchar(100) not null,
  email varchar(150) not null unique,
  institution varchar(150) default '',
  password_hash varchar(255) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Tabel calculations
create table public.calculations (
  calculation_id bigint generated always as identity primary key,
  user_id bigint not null references public.users(user_id) on delete cascade,
  title varchar(150) not null,
  status text not null default 'draft' check (status in ('draft', 'selesai', 'arsip')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_calc_user_status_date
  on public.calculations (user_id, status, created_at desc);

-- 3. Tabel criteria
create table public.criteria (
  criterion_id bigint generated always as identity primary key,
  calculation_id bigint not null references public.calculations(calculation_id) on delete cascade,
  code varchar(20) not null,
  name varchar(100) not null,
  attribute text not null check (attribute in ('benefit', 'cost')),
  rank_order int not null,
  rank_sum_weight numeric(10,6),
  constraint uq_calc_criteria_code unique (calculation_id, code)
);

-- 4. Tabel alternatives
create table public.alternatives (
  alternative_id bigint generated always as identity primary key,
  calculation_id bigint not null references public.calculations(calculation_id) on delete cascade,
  code varchar(20) not null,
  name varchar(150) not null,
  constraint uq_calc_alternative_code unique (calculation_id, code)
);

-- 5. Tabel alternative_values
create table public.alternative_values (
  alternative_value_id bigint generated always as identity primary key,
  alternative_id bigint not null references public.alternatives(alternative_id) on delete cascade,
  criterion_id bigint not null references public.criteria(criterion_id) on delete cascade,
  value numeric(12,4) not null,
  constraint uq_alt_crit unique (alternative_id, criterion_id)
);

-- 6. Tabel calculation_results
create table public.calculation_results (
  calculation_result_id bigint generated always as identity primary key,
  calculation_id bigint not null references public.calculations(calculation_id) on delete cascade,
  alternative_id bigint not null references public.alternatives(alternative_id) on delete cascade,
  preference_score numeric(10,6) not null,
  final_rank int not null,
  constraint uq_calc_alt_result unique (calculation_id, alternative_id)
);

create index idx_calc_results_rank
  on public.calculation_results (calculation_id, final_rank);

-- Beri akses PostgREST (anon & authenticated) karena otorisasi ditangani oleh Next.js API Routes
grant usage on schema public to anon, authenticated;
grant all on all tables in schema public to anon, authenticated;
grant all on all sequences in schema public to anon, authenticated;

-- RPC Atomik untuk menyimpan 1 perhitungan lengkap
create or replace function public.save_calculation_tx(
  p_user_id bigint,
  p_title text,
  p_status text,
  p_criteria jsonb,
  p_alternatives jsonb,
  p_values jsonb,
  p_results jsonb default '[]'::jsonb
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_calc_id bigint;
  v_crit jsonb;
  v_alt jsonb;
  v_val jsonb;
  v_res jsonb;
  v_crit_map jsonb := '{}'::jsonb;
  v_alt_map jsonb := '{}'::jsonb;
  v_crit_id bigint;
  v_alt_id bigint;
begin
  insert into public.calculations (user_id, title, status)
  values (p_user_id, p_title, p_status)
  returning calculation_id into v_calc_id;

  for v_crit in select * from jsonb_array_elements(p_criteria)
  loop
    insert into public.criteria (calculation_id, code, name, attribute, rank_order, rank_sum_weight)
    values (
      v_calc_id,
      v_crit->>'code',
      v_crit->>'name',
      v_crit->>'attribute',
      (v_crit->>'rank_order')::int,
      (v_crit->>'rank_sum_weight')::numeric
    )
    returning criterion_id into v_crit_id;

    v_crit_map := jsonb_set(v_crit_map, array[v_crit->>'client_id'], to_jsonb(v_crit_id));
  end loop;

  for v_alt in select * from jsonb_array_elements(p_alternatives)
  loop
    insert into public.alternatives (calculation_id, code, name)
    values (
      v_calc_id,
      v_alt->>'code',
      v_alt->>'name'
    )
    returning alternative_id into v_alt_id;

    v_alt_map := jsonb_set(v_alt_map, array[v_alt->>'client_id'], to_jsonb(v_alt_id));
  end loop;

  for v_val in select * from jsonb_array_elements(p_values)
  loop
    v_alt_id := (v_alt_map->>(v_val->>'alt_client_id'))::bigint;
    v_crit_id := (v_crit_map->>(v_val->>'crit_client_id'))::bigint;
    if v_alt_id is not null and v_crit_id is not null then
      insert into public.alternative_values (alternative_id, criterion_id, value)
      values (v_alt_id, v_crit_id, (v_val->>'value')::numeric);
    end if;
  end loop;

  if p_status = 'selesai' then
    for v_res in select * from jsonb_array_elements(p_results)
    loop
      v_alt_id := (v_alt_map->>(v_res->>'alt_client_id'))::bigint;
      if v_alt_id is not null then
        insert into public.calculation_results (calculation_id, alternative_id, preference_score, final_rank)
        values (
          v_calc_id,
          v_alt_id,
          (v_res->>'preference_score')::numeric,
          (v_res->>'final_rank')::int
        );
      end if;
    end loop;
  end if;

  return v_calc_id;
end;
$$;
