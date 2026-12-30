-- Bucket dan policy storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('landing', 'landing', true, 2097152, array['image/jpeg','image/png','image/webp','image/gif']),
  ('foto-soal', 'foto-soal', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "guru unggah foto soal" on storage.objects;
create policy "guru unggah foto soal" on storage.objects for insert to authenticated
  with check (bucket_id = 'foto-soal' and exists (
    select 1 from public.profiles where id = auth.uid() and peran = 'guru'));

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
