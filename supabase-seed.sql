-- Seed dinonaktifkan. Untuk mengosongkan semua tabel di Supabase SQL Editor, jalankan:
truncate table
  public.calculation_results,
  public.alternative_values,
  public.alternatives,
  public.criteria,
  public.calculations,
  public.users
restart identity cascade;
