-- Jalankan di Supabase -> SQL Editor.
-- Peringkat rata-rata nilai untuk teman sekelas dari siswa yang sedang login.
create or replace function public.peringkat_kelas()
returns table (posisi int, nama text, rata int, saya boolean)
language sql
stable
security definer
set search_path = public
as $$
  select
    (rank() over (order by round(avg(h.skor)) desc))::int,
    p.nama,
    round(avg(h.skor))::int,
    p.id = auth.uid()
  from public.profiles me
  join public.profiles p
    on p.peran = 'siswa'
   and lower(trim(p.kelas)) = lower(trim(me.kelas))
   and p.jurusan = me.jurusan
  join public.hasil h on h.siswa_id = p.id
  where me.id = auth.uid()
  group by p.id, p.nama
  order by 1, 2;
$$;

revoke all on function public.peringkat_kelas() from public, anon;
grant execute on function public.peringkat_kelas() to authenticated;
