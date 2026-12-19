-- ============================================================
-- Konten landing page yang bisa dikelola admin (CRUD)
-- Jalankan di Supabase -> SQL Editor -> New query -> Run
-- ============================================================

alter table public.profiles add column if not exists is_admin boolean not null default false;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and is_admin
  );
$$;

-- ---------- Tabel ----------
create table if not exists public.fasilitas (
  id        bigint generated always as identity primary key,
  judul     text not null,
  deskripsi text not null default '',
  ikon      text not null default 'Monitor',
  gambar    text,
  urutan    integer not null default 0
);

create table if not exists public.jurusan_landing (
  id         bigint generated always as identity primary key,
  kode       text not null,
  nama       text not null,
  warna_dari text not null default '#10b981',
  warna_ke   text not null default '#047857',
  urutan     integer not null default 0
);

create table if not exists public.situs (
  id int primary key default 1
);

alter table public.situs add column if not exists nama_kepsek  text not null default '';
alter table public.situs add column if not exists foto_kepsek  text;
alter table public.situs add column if not exists sambutan     text not null default '';
alter table public.situs add column if not exists tahun_ajaran text not null default '';
alter table public.situs add column if not exists link_daftar  text not null default '#';
alter table public.situs add column if not exists alamat       text not null default '';
alter table public.situs add column if not exists telepon      text not null default '';
alter table public.situs add column if not exists email        text not null default '';
alter table public.situs add column if not exists jam_layanan  text not null default '';

-- ---------- Data awal (hanya jika masih kosong) ----------
insert into public.situs (id, nama_kepsek, sambutan, tahun_ajaran, link_daftar, alamat, telepon, email, jam_layanan)
values (
  1,
  '[Nama Kepala Sekolah]',
  'Assalamu''alaikum warahmatullahi wabarakatuh. Selamat datang di website resmi SMKN Pertanian 1 Sukaraja. Kami bersyukur dapat menyapa Anda melalui laman ini sebagai wadah informasi dan perkenalan sekolah kami.

Melalui Kurikulum Merdeka, kami membekali peserta didik dengan keterampilan di bidang pertanian dan teknologi, serta karakter yang kuat melalui nilai-nilai Pancawaluya. Kami ingin lulusan yang cageur, bageur, bener, pinter, dan singer: siap bekerja, berwirausaha, maupun melanjutkan pendidikan.

Terima kasih kepada seluruh guru, tenaga kependidikan, orang tua, dan mitra yang terus mendukung kemajuan sekolah. Mari kita tumbuh bersama untuk mencetak generasi yang unggul dan berakhlak.',
  '2027/2028',
  '#',
  '[isi alamat lengkap sekolah]',
  '[isi nomor telepon]',
  '[isi email sekolah]',
  'Senin – Jumat, 07.00 – 15.00 WIB'
)
on conflict (id) do nothing;

insert into public.fasilitas (judul, deskripsi, ikon, urutan)
select * from (values
  ('Laboratorium Komputer', 'Ruang praktik jurusan TKJ dengan perangkat komputer untuk pembelajaran berbasis proyek.', 'Monitor', 1),
  ('Jaringan & Internet', 'Akses internet untuk menunjang pembelajaran dan praktik jaringan.', 'Wifi', 2),
  ('Lahan Praktik Pertanian', 'Area praktik langsung bagi siswa untuk belajar budidaya dan agribisnis.', 'Sprout', 3),
  ('Perpustakaan', 'Ruang baca yang nyaman dengan koleksi buku pelajaran dan referensi.', 'BookOpen', 4),
  ('Sarana Ibadah', 'Tempat ibadah untuk mendukung pembinaan karakter dan akhlak siswa.', 'Landmark', 5),
  ('Sarana Olahraga', 'Lapangan dan fasilitas olahraga untuk kegiatan jasmani dan ekstrakurikuler.', 'Trophy', 6)
) as v(judul, deskripsi, ikon, urutan)
where not exists (select 1 from public.fasilitas);

insert into public.jurusan_landing (kode, nama, warna_dari, warna_ke, urutan)
select * from (values
  ('APHP', 'Agribisnis Pengolahan Hasil Pertanian', '#10b981', '#047857', 1),
  ('TKJ',  'Teknik Komputer dan Jaringan',          '#14b8a6', '#0f766e', 2),
  ('TITL', 'Teknik Instalasi Tenaga Listrik',       '#f59e0b', '#b45309', 3),
  ('APAT', 'Agribisnis Perikanan Air Tawar',        '#0ea5e9', '#1d4ed8', 4)
) as v(kode, nama, warna_dari, warna_ke, urutan)
where not exists (select 1 from public.jurusan_landing);

-- ---------- Keamanan: semua orang boleh baca, hanya admin boleh ubah ----------
alter table public.fasilitas       enable row level security;
alter table public.jurusan_landing enable row level security;
alter table public.situs           enable row level security;

grant select on public.fasilitas, public.jurusan_landing, public.situs to anon, authenticated;
grant insert, update, delete on public.fasilitas, public.jurusan_landing, public.situs to authenticated;

drop policy if exists "fasilitas: baca" on public.fasilitas;
create policy "fasilitas: baca" on public.fasilitas for select to anon, authenticated using (true);
drop policy if exists "fasilitas: kelola" on public.fasilitas;
create policy "fasilitas: kelola" on public.fasilitas for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "jurusan_landing: baca" on public.jurusan_landing;
create policy "jurusan_landing: baca" on public.jurusan_landing for select to anon, authenticated using (true);
drop policy if exists "jurusan_landing: kelola" on public.jurusan_landing;
create policy "jurusan_landing: kelola" on public.jurusan_landing for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "situs: baca" on public.situs;
create policy "situs: baca" on public.situs for select to anon, authenticated using (true);
drop policy if exists "situs: kelola" on public.situs;
create policy "situs: kelola" on public.situs for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------- Foto dan logo jurusan (kartu PPDB) ----------
alter table public.jurusan_landing add column if not exists foto text;
alter table public.jurusan_landing add column if not exists logo text;

insert into public.jurusan_landing (kode, nama, warna_dari, warna_ke, urutan)
select 'ATPH', 'Agribisnis Tanaman Pangan dan Hortikultura', '#84cc16', '#4d7c0f', 5
where not exists (select 1 from public.jurusan_landing where kode = 'ATPH');

-- ---------- Penyimpanan foto ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('landing', 'landing', true, 2097152,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update
  set public = true,
      file_size_limit = 2097152,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

drop policy if exists "landing: baca" on storage.objects;
create policy "landing: baca" on storage.objects for select
  using (bucket_id = 'landing');

drop policy if exists "landing: admin unggah" on storage.objects;
create policy "landing: admin unggah" on storage.objects for insert to authenticated
  with check (bucket_id = 'landing' and public.is_admin());

drop policy if exists "landing: admin ubah" on storage.objects;
create policy "landing: admin ubah" on storage.objects for update to authenticated
  using (bucket_id = 'landing' and public.is_admin())
  with check (bucket_id = 'landing' and public.is_admin());

drop policy if exists "landing: admin hapus" on storage.objects;
create policy "landing: admin hapus" on storage.objects for delete to authenticated
  using (bucket_id = 'landing' and public.is_admin());
