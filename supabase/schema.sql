-- ============================================================
-- Skema database KuisSMK (Supabase / PostgreSQL)
-- Jalankan SELURUH isi file ini di Supabase:
--   Dashboard -> SQL Editor -> New query -> tempel -> Run
-- ============================================================

-- ---------- Tipe data ----------
create type public.peran        as enum ('guru', 'siswa');
create type public.jurusan_kode as enum ('APHP', 'TKJ', 'TITL', 'APAT', 'ATPH');
create type public.status_kuis  as enum ('Draf', 'Aktif', 'Selesai');


-- ---------- Tabel ----------
-- Profil pengguna. Satu baris per akun di auth.users.
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  nama       text not null default 'Tanpa nama',
  peran      public.peran not null default 'siswa',
  identitas  text unique,            -- NIS/NISN (siswa) atau NIP (guru)
  kelas      text,
  jurusan    public.jurusan_kode,
  created_at timestamptz not null default now()
);

create table public.kuis (
  id         bigint generated always as identity primary key,
  guru_id    uuid not null default auth.uid()
             references public.profiles (id) on delete cascade,
  judul      text not null check (char_length(trim(judul)) > 0),
  jurusan    public.jurusan_kode not null,
  status     public.status_kuis not null default 'Draf',
  created_at timestamptz not null default now()
);

create table public.soal (
  id             bigint generated always as identity primary key,
  kuis_id        bigint not null references public.kuis (id) on delete cascade,
  pertanyaan     text not null,
  pilihan        jsonb not null,                        -- contoh: ["A","B","C","D"]
  jawaban_benar  smallint not null check (jawaban_benar between 0 and 3),
  urutan         integer not null default 0
);

create table public.hasil (
  id             bigint generated always as identity primary key,
  kuis_id        bigint not null references public.kuis (id) on delete cascade,
  siswa_id       uuid not null default auth.uid()
                 references public.profiles (id) on delete cascade,
  skor           integer not null check (skor between 0 and 100),
  benar          integer not null default 0,
  total          integer not null default 0,
  dikerjakan_at  timestamptz not null default now(),
  unique (kuis_id, siswa_id)
);

create index on public.kuis  (guru_id);
create index on public.soal  (kuis_id);
create index on public.hasil (kuis_id);
create index on public.hasil (siswa_id);

-- ---------- Fungsi bantu ----------
create or replace function public.is_guru()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and peran = 'guru'
  );
$$;

-- Buat profil otomatis saat akun baru terdaftar.
-- Peran SELALU 'siswa': pendaftaran sendiri tidak bisa menjadi guru.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nama, peran, identitas)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'nama'), ''), 'Tanpa nama'),
    'siswa',
    nullif(trim(new.raw_user_meta_data ->> 'identitas'), '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Keamanan baris (RLS) ----------
alter table public.profiles enable row level security;
alter table public.kuis     enable row level security;
alter table public.soal     enable row level security;
alter table public.hasil    enable row level security;

-- profiles: lihat profil sendiri; guru boleh melihat semua profil
create policy "profil: lihat" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_guru());

-- kuis: guru mengelola kuis miliknya; siswa melihat kuis Aktif/Selesai
create policy "kuis: lihat" on public.kuis
  for select to authenticated
  using (guru_id = auth.uid() or status in ('Aktif', 'Selesai'));

create policy "kuis: tambah" on public.kuis
  for insert to authenticated
  with check (public.is_guru() and guru_id = auth.uid());

create policy "kuis: ubah" on public.kuis
  for update to authenticated
  using (public.is_guru() and guru_id = auth.uid())
  with check (public.is_guru() and guru_id = auth.uid());

create policy "kuis: hapus" on public.kuis
  for delete to authenticated
  using (public.is_guru() and guru_id = auth.uid());

-- soal: hanya guru pemilik kuis (kunci jawaban tidak boleh bocor ke siswa).
-- Pengerjaan kuis oleh siswa nanti memakai fungsi khusus, bukan akses langsung.
create policy "soal: kelola" on public.soal
  for all to authenticated
  using (
    public.is_guru() and exists (
      select 1 from public.kuis k
      where k.id = soal.kuis_id and k.guru_id = auth.uid()
    )
  )
  with check (
    public.is_guru() and exists (
      select 1 from public.kuis k
      where k.id = soal.kuis_id and k.guru_id = auth.uid()
    )
  );

-- hasil: siswa melihat hasil sendiri; guru melihat hasil kuis miliknya.
-- (Belum ada kebijakan insert: hasil akan ditulis lewat fungsi penilaian.)
create policy "hasil: lihat" on public.hasil
  for select to authenticated
  using (
    siswa_id = auth.uid()
    or exists (
      select 1 from public.kuis k
      where k.id = hasil.kuis_id and k.guru_id = auth.uid()
    )
  );

-- ---------- View ringkasan (mengikuti RLS pemanggil) ----------
create view public.ringkasan_kuis
with (security_invoker = true) as
select
  k.id,
  k.judul,
  k.jurusan,
  k.status,
  k.created_at,
  (select count(*) from public.soal s where s.kuis_id = k.id)::int as soal,
  count(h.id)::int                                                 as peserta,
  coalesce(round(avg(h.skor))::int, 0)                             as rata_rata
from public.kuis k
left join public.hasil h on h.kuis_id = k.id
group by k.id;

create view public.ringkasan_siswa
with (security_invoker = true) as
select
  p.id,
  p.nama,
  p.kelas,
  p.jurusan,
  count(h.id)::int                     as kuis_selesai,
  coalesce(round(avg(h.skor))::int, 0) as rata_rata
from public.profiles p
left join public.hasil h on h.siswa_id = p.id
where p.peran = 'siswa'
group by p.id;

grant select on public.ringkasan_kuis, public.ringkasan_siswa to authenticated;

create type public.tipe_soal as enum
  ('pilihan_ganda', 'multi_pilih', 'benar_salah', 'isian', 'esai');

alter table public.soal
  add column tipe  public.tipe_soal not null default 'pilihan_ganda',
  add column kunci jsonb not null default '[]',
  add column poin  smallint not null default 10,
  add column waktu smallint not null default 30;

alter table public.soal alter column jawaban_benar drop not null;

-- ============================================================
-- MEMBUAT AKUN GURU (lakukan setelah skema di atas berhasil)
-- 1. Supabase -> Authentication -> Users -> Add user -> Create new user
--    Email: <NIP>@kuissmk.example.com   (atau email asli guru)
--    Password: pilih sendiri, lalu centang "Auto Confirm User".
-- 2. Jalankan perintah ini di SQL Editor (ubah isinya):
--
--   update public.profiles
--   set peran = 'guru', nama = 'Nama Guru', identitas = '198001012005011001'
--   where id = (select id from auth.users
--               where email = '198001012005011001@kuissmk.example.com');
-- ============================================================