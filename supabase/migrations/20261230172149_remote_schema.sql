SET local check_function_bodies = off;

CREATE TABLE "public"."fasilitas" (
  "id"        bigint  GENERATED ALWAYS AS IDENTITY NOT NULL,
  "judul"     text    NOT NULL,
  "deskripsi" text    NOT NULL DEFAULT ''::text,
  "ikon"      text    NOT NULL DEFAULT 'Monitor'::text,
  "gambar"    text,
  "urutan"    integer NOT NULL DEFAULT 0,
  "galeri"    text[]  NOT NULL DEFAULT '{}'::text[],
  CONSTRAINT "fasilitas_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."fasilitas"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."guru_diizinkan" (
  "email" text NOT NULL,
  "nama"  text,
  "nip"   text,
  CONSTRAINT "guru_diizinkan_pkey" PRIMARY KEY (email)
);

ALTER TABLE "public"."guru_diizinkan"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."hasil" (
  "id"              bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  "kuis_id"         bigint                   NOT NULL,
  "skor"            integer                  NOT NULL,
  "benar"           integer                  NOT NULL DEFAULT 0,
  "total"           integer                  NOT NULL DEFAULT 0,
  "dikerjakan_at"   timestamp with time zone NOT NULL DEFAULT now(),
  "jawaban"         jsonb,
  "nilai_esai"      jsonb                    NOT NULL DEFAULT '{}'::jsonb,
  "esai_dinilai_at" timestamp with time zone,
  CONSTRAINT "hasil_pkey" PRIMARY KEY (id),
  CONSTRAINT "hasil_skor_check" CHECK (((skor >= 0) AND (skor <= 100))),
  "siswa_id"        uuid                     NOT NULL DEFAULT auth.uid(),
  CONSTRAINT "hasil_kuis_id_siswa_id_key" UNIQUE (kuis_id, siswa_id)
);

ALTER TABLE "public"."hasil"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."jurusan_landing" (
  "id"         bigint  GENERATED ALWAYS AS IDENTITY NOT NULL,
  "kode"       text    NOT NULL,
  "nama"       text    NOT NULL,
  "warna_dari" text    NOT NULL DEFAULT '#10b981'::text,
  "warna_ke"   text    NOT NULL DEFAULT '#047857'::text,
  "urutan"     integer NOT NULL DEFAULT 0,
  "foto"       text,
  "logo"       text,
  CONSTRAINT "jurusan_landing_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."jurusan_landing"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."kuis" (
  "id"      bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  "judul"   text   NOT NULL,
  CONSTRAINT "kuis_judul_check" CHECK ((char_length(TRIM(BOTH FROM judul)) > 0)),
  CONSTRAINT "kuis_pkey" PRIMARY KEY (id),
  "guru_id" uuid   NOT NULL DEFAULT auth.uid()
);

ALTER TABLE "public"."kuis"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."percobaan" (
  "kuis_id"  bigint                   NOT NULL,
  "mulai_at" timestamp with time zone NOT NULL DEFAULT now(),
  "siswa_id" uuid                     NOT NULL DEFAULT auth.uid(),
  CONSTRAINT "percobaan_pkey" PRIMARY KEY (kuis_id, siswa_id)
);

ALTER TABLE "public"."percobaan"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."profiles" (
  "id"   uuid NOT NULL,
  "nama" text NOT NULL DEFAULT 'Tanpa nama'::text,
  CONSTRAINT "profiles_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."profiles"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."situs" (
  "id"           integer NOT NULL DEFAULT 1,
  "nama_kepsek"  text    NOT NULL DEFAULT ''::text,
  "foto_kepsek"  text,
  "sambutan"     text    NOT NULL DEFAULT ''::text,
  "tahun_ajaran" text    NOT NULL DEFAULT ''::text,
  "link_daftar"  text    NOT NULL DEFAULT '#'::text,
  "alamat"       text    NOT NULL DEFAULT ''::text,
  "telepon"      text    NOT NULL DEFAULT ''::text,
  "email"        text    NOT NULL DEFAULT ''::text,
  "jam_layanan"  text    NOT NULL DEFAULT ''::text,
  CONSTRAINT "situs_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."situs"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."soal" (
  "id"            bigint   GENERATED ALWAYS AS IDENTITY NOT NULL,
  "kuis_id"       bigint   NOT NULL,
  "pertanyaan"    text     NOT NULL,
  "pilihan"       jsonb    NOT NULL,
  "jawaban_benar" smallint,
  "urutan"        integer  NOT NULL DEFAULT 0,
  CONSTRAINT "soal_jawaban_benar_check" CHECK (((jawaban_benar >= 0) AND (jawaban_benar <= 3))),
  CONSTRAINT "soal_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."soal"
  ENABLE ROW LEVEL SECURITY;

CREATE TYPE "public"."jurusan_kode" AS ENUM (
  'APHP',
  'TKJ',
  'TITL',
  'APAT',
  'ATPH'
);

ALTER TABLE "public"."kuis"
  ADD COLUMN "jurusan" public.jurusan_kode NOT NULL;

CREATE TYPE "public"."peran" AS ENUM (
  'guru',
  'siswa'
);

ALTER TABLE "public"."profiles"
  ADD COLUMN "peran" public.peran NOT NULL DEFAULT 'siswa'::public.peran;

ALTER TABLE "public"."profiles"
  ADD COLUMN "identitas" text;

ALTER TABLE "public"."profiles"
  ADD COLUMN "kelas" text;

ALTER TABLE "public"."profiles"
  ADD COLUMN "jurusan" public.jurusan_kode;

ALTER TABLE "public"."profiles"
  ADD COLUMN "created_at" timestamp WITH time zone NOT NULL DEFAULT now();

ALTER TABLE "public"."profiles"
  ADD COLUMN "is_admin" boolean NOT NULL DEFAULT false;

CREATE TYPE "public"."status_kuis" AS ENUM (
  'Draf',
  'Aktif',
  'Selesai'
);

ALTER TABLE "public"."kuis"
  ADD COLUMN "status" public.status_kuis NOT NULL DEFAULT 'Draf'::public.status_kuis;

ALTER TABLE "public"."kuis"
  ADD COLUMN "created_at" timestamp WITH time zone NOT NULL DEFAULT now();

ALTER TABLE "public"."kuis"
  ADD COLUMN "kode_berlaku_sampai" timestamp WITH time zone NOT NULL DEFAULT (now() + '00:15:00'::interval);

ALTER TABLE "public"."kuis"
  ADD COLUMN "durasi_menit" smallint;

CREATE TYPE "public"."tipe_soal" AS ENUM (
  'pilihan_ganda',
  'multi_pilih',
  'benar_salah',
  'isian',
  'esai'
);

ALTER TABLE "public"."soal"
  ADD COLUMN "tipe" public.tipe_soal NOT NULL DEFAULT 'pilihan_ganda'::public.tipe_soal;

ALTER TABLE "public"."soal"
  ADD COLUMN "kunci" jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE "public"."soal"
  ADD COLUMN "poin" smallint NOT NULL DEFAULT 10;

ALTER TABLE "public"."soal"
  ADD COLUMN "waktu" smallint NOT NULL DEFAULT 30;

ALTER TABLE "public"."soal"
  ADD COLUMN "gambar" text;

CREATE OR REPLACE FUNCTION public.buat_kode_kuis()
  RETURNS text
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
declare
  huruf constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v text;
  i int;
begin
  loop
    v := '';
    for i in 1..6 loop
      v := v || substr(huruf, 1 + floor(random() * length(huruf))::int, 1);
    end loop;
    exit when not exists (select 1 from public.kuis where kode = v);
  end loop;
  return v;
end;
$function$;

CREATE OR REPLACE FUNCTION public.buka_kode (
  p_kuis_id   bigint,
  p_kode_baru boolean DEFAULT false
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
declare
  v_kode text;
  v_sampai timestamptz;
begin
  if not public.is_guru() then
    raise exception 'Khusus guru.';
  end if;
  update public.kuis
     set kode = case when p_kode_baru then public.buat_kode_kuis() else kode end,
         kode_berlaku_sampai = now() + interval '15 minutes'
   where id = p_kuis_id and guru_id = auth.uid()
  returning kode, kode_berlaku_sampai into v_kode, v_sampai;
  if v_kode is null then
    raise exception 'Kuis tidak ditemukan.';
  end if;
  return jsonb_build_object('kode', v_kode, 'sampai', v_sampai);
end;
$function$;

REVOKE ALL ON FUNCTION "public"."buka_kode"(bigint, boolean) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.cek_kode (
  p_kode text
)
  RETURNS jsonb
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
declare
  k record;
  v_mulai timestamptz;
begin
  if auth.uid() is null then raise exception 'Kamu belum masuk.'; end if;
  if public.is_guru() then raise exception 'Halaman ini khusus siswa.'; end if;

  select * into k from public.kuis
  where kode = upper(trim(p_kode)) and status = 'Aktif';
  if not found then raise exception 'Kode tidak ditemukan.'; end if;

  if exists (select 1 from public.hasil where kuis_id = k.id and siswa_id = auth.uid()) then
    raise exception 'Kamu sudah mengerjakan kuis ini.';
  end if;

  select mulai_at into v_mulai from public.percobaan
  where kuis_id = k.id and siswa_id = auth.uid();

  if v_mulai is null and now() > k.kode_berlaku_sampai then
    raise exception 'Kode sudah kedaluwarsa. Minta gurumu membukanya kembali.';
  end if;
  if v_mulai is not null and k.durasi_menit is not null
     and now() > v_mulai + k.durasi_menit * interval '1 minute' then
    raise exception 'Waktu ujian sudah habis.';
  end if;

  return jsonb_build_object(
    'judul', k.judul,
    'jumlah_soal', (select count(*) from public.soal s where s.kuis_id = k.id),
    'total_poin', (select coalesce(sum(s.poin), 0) from public.soal s where s.kuis_id = k.id),
    'total_detik', (select coalesce(sum(s.waktu), 0) from public.soal s where s.kuis_id = k.id),
    'durasi_menit', k.durasi_menit,
    'sudah_mulai', v_mulai is not null
  );
end;
$function$;

REVOKE ALL ON FUNCTION "public"."cek_kode"(text) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.handle_new_user()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.is_admin()
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
  select exists (
    select 1 from public.profiles where id = auth.uid() and is_admin
  );
$function$;

CREATE OR REPLACE FUNCTION public.is_guru()
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and peran = 'guru'
  );
$function$;

CREATE OR REPLACE FUNCTION public.kirim_jawaban (
  p_kuis_id bigint,
  p_jawaban jsonb
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
declare
  s record;
  j jsonb;
  ok boolean;
  v_mulai timestamptz;
  v_durasi smallint;
  v_benar int := 0;
  v_total int := 0;
  v_dapat int := 0;
  v_poin  int := 0;
  v_skor  int;
  v_detail jsonb := '[]'::jsonb;
begin
  if auth.uid() is null then raise exception 'Kamu belum masuk.'; end if;
  if public.is_guru() then raise exception 'Halaman ini khusus siswa.'; end if;

  select durasi_menit into v_durasi from public.kuis
  where id = p_kuis_id and status = 'Aktif';
  if not found then raise exception 'Kuis ini tidak tersedia.'; end if;

  if exists (select 1 from public.hasil where kuis_id = p_kuis_id and siswa_id = auth.uid()) then
    raise exception 'Kamu sudah mengerjakan kuis ini.';
  end if;

  select mulai_at into v_mulai from public.percobaan
  where kuis_id = p_kuis_id and siswa_id = auth.uid();
  if v_mulai is null then raise exception 'Kuis belum dimulai.'; end if;

  -- toleransi 30 detik untuk keterlambatan jaringan
  if v_durasi is not null
     and now() > v_mulai + v_durasi * interval '1 minute' + interval '30 seconds' then
    raise exception 'Waktu ujian sudah habis.';
  end if;

  for s in
    select * from public.soal where kuis_id = p_kuis_id order by urutan, id
  loop
    if s.tipe = 'esai' then
      v_detail := v_detail || jsonb_build_object('id', s.id, 'benar', null);
      continue;
    end if;

    v_total := v_total + 1;
    v_poin  := v_poin + s.poin;
    ok := false;
    j := p_jawaban -> (s.id::text);

    if j is not null then
      if s.tipe = 'isian' then
        if jsonb_typeof(j) = 'string' then
          ok := exists (
            select 1
            from jsonb_array_elements_text(s.kunci) as t(val)
            where lower(trim(t.val)) = lower(trim(j #>> '{}'))
          );
        end if;
      elsif jsonb_typeof(j) = 'array' then
        ok := (select coalesce(jsonb_agg(a.x order by a.x), '[]'::jsonb)
               from jsonb_array_elements(j) as a(x))
            = (select coalesce(jsonb_agg(b.x order by b.x), '[]'::jsonb)
               from jsonb_array_elements(s.kunci) as b(x));
      end if;
    end if;

    if ok then
      v_benar := v_benar + 1;
      v_dapat := v_dapat + s.poin;
    end if;
    
  end loop;

  v_skor := case when v_poin = 0 then 0
                 else round(100.0 * v_dapat / v_poin)::int end;

  insert into public.hasil (kuis_id, siswa_id, skor, benar, total, jawaban)
  values (p_kuis_id, auth.uid(), v_skor, v_benar, v_total, p_jawaban);

  return jsonb_build_object(
    'skor', v_skor, 'benar', v_benar, 'total', v_total, 'detail', v_detail
  );
end;
$function$;

REVOKE ALL ON FUNCTION "public"."kirim_jawaban"(bigint, jsonb) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.lihat_esai (
  p_kuis_id bigint
)
  RETURNS jsonb
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
declare
  v_judul text;
begin
  select judul into v_judul from public.kuis
  where id = p_kuis_id and guru_id = auth.uid();
  if not found or not public.is_guru() then
    raise exception 'Kuis tidak ditemukan.';
  end if;

  return jsonb_build_object(
    'judul', v_judul,
    'soal', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', s.id, 'pertanyaan', s.pertanyaan, 'poin', s.poin
             ) order by s.urutan, s.id)
      from public.soal s
      where s.kuis_id = p_kuis_id and s.tipe = 'esai'
    ), '[]'::jsonb),
    'siswa', coalesce((
      select jsonb_agg(jsonb_build_object(
               'hasil_id', h.id, 'nama', p.nama, 'kelas', p.kelas,
               'skor', h.skor, 'dinilai', h.esai_dinilai_at is not null,
               'jawaban', coalesce(h.jawaban, '{}'::jsonb), 'nilai', h.nilai_esai
             ) order by p.kelas, p.nama)
      from public.hasil h
      join public.profiles p on p.id = h.siswa_id
      where h.kuis_id = p_kuis_id
    ), '[]'::jsonb)
  );
end;
$function$;

REVOKE ALL ON FUNCTION "public"."lihat_esai"(bigint) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.mulai_kuis (
  p_kode text
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
declare d jsonb;
begin
  d := public.mulai_kuis_asli(p_kode)::jsonb;
  return jsonb_set(d, '{soal}', coalesce((
    select jsonb_agg(x.item || jsonb_build_object('gambar', s.gambar) order by x.n)
    from jsonb_array_elements(d->'soal') with ordinality as x(item, n)
    left join public.soal s on s.id = (x.item->>'id')::bigint
  ), '[]'::jsonb));
end $function$;

REVOKE ALL ON FUNCTION "public"."mulai_kuis"(text) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.mulai_kuis_asli (
  p_kode text
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
declare
  k record;
  v_mulai timestamptz;
  v_sisa int := null;
  v_soal jsonb;
begin
  if auth.uid() is null then raise exception 'Kamu belum masuk.'; end if;
  if public.is_guru() then raise exception 'Halaman ini khusus siswa.'; end if;

  select * into k from public.kuis
  where kode = upper(trim(p_kode)) and status = 'Aktif';
  if not found then raise exception 'Kode tidak ditemukan.'; end if;

  if exists (select 1 from public.hasil where kuis_id = k.id and siswa_id = auth.uid()) then
    raise exception 'Kamu sudah mengerjakan kuis ini.';
  end if;
  if not exists (select 1 from public.soal where kuis_id = k.id) then
    raise exception 'Kuis ini belum memiliki soal.';
  end if;

  select mulai_at into v_mulai from public.percobaan
  where kuis_id = k.id and siswa_id = auth.uid();

  if v_mulai is null then
    if now() > k.kode_berlaku_sampai then
      raise exception 'Kode sudah kedaluwarsa. Minta gurumu membukanya kembali.';
    end if;
    insert into public.percobaan (kuis_id) values (k.id) returning mulai_at into v_mulai;
  end if;

  if k.durasi_menit is not null then
    v_sisa := ceil(extract(epoch from (v_mulai + k.durasi_menit * interval '1 minute' - now())))::int;
    if v_sisa <= 0 then raise exception 'Waktu ujian sudah habis.'; end if;
  end if;

  -- Urutan acak per siswa: tetap sama untuk siswa yang sama, berbeda antar siswa
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', s.id, 'tipe', s.tipe, 'pertanyaan', s.pertanyaan,
        'pilihan', s.pilihan, 'poin', s.poin, 'waktu', s.waktu
      ) order by md5(s.id::text || auth.uid()::text), s.id
    ), '[]'::jsonb)
  into v_soal
  from public.soal s
  where s.kuis_id = k.id;

  return jsonb_build_object(
    'kuis_id', k.id,
    'judul', k.judul,
    'sisa_detik', v_sisa,
    'soal', v_soal
  );
end;
$function$;

REVOKE ALL ON FUNCTION "public"."mulai_kuis_asli"(text) FROM PUBLIC, "anon", "authenticated";

CREATE OR REPLACE FUNCTION public.perbarui_profil (
  p_kelas   text,
  p_jurusan public.jurusan_kode
)
  RETURNS void
  LANGUAGE sql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
  update public.profiles
  set kelas = nullif(trim(p_kelas), ''), jurusan = p_jurusan
  where id = auth.uid();
$function$;

REVOKE ALL ON FUNCTION "public"."perbarui_profil"(text, public.jurusan_kode) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.poin_otomatis (
  p_kuis_id bigint,
  p_jawaban jsonb
)
  RETURNS integer
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
declare
  s record;
  j jsonb;
  ok boolean;
  v_dapat int := 0;
begin
  for s in select * from public.soal where kuis_id = p_kuis_id and tipe <> 'esai'
  loop
    ok := false;
    j := p_jawaban -> (s.id::text);
    if j is not null then
      if s.tipe = 'isian' then
        if jsonb_typeof(j) = 'string' then
          ok := exists (
            select 1 from jsonb_array_elements_text(s.kunci) as t(val)
            where lower(trim(t.val)) = lower(trim(j #>> '{}'))
          );
        end if;
      elsif jsonb_typeof(j) = 'array' then
        ok := (select coalesce(jsonb_agg(a.x order by a.x), '[]'::jsonb)
               from jsonb_array_elements(j) as a(x))
            = (select coalesce(jsonb_agg(b.x order by b.x), '[]'::jsonb)
               from jsonb_array_elements(s.kunci) as b(x));
      end if;
    end if;
    if ok then v_dapat := v_dapat + s.poin; end if;
  end loop;
  return v_dapat;
end;
$function$;

REVOKE ALL ON FUNCTION "public"."poin_otomatis"(bigint, jsonb) FROM PUBLIC, "anon", "authenticated";

CREATE OR REPLACE FUNCTION public.riwayat_siswa()
  RETURNS TABLE (
    id            bigint,
    judul         text,
    jurusan       public.jurusan_kode,
    skor          integer,
    benar         integer,
    total         integer,
    dikerjakan_at timestamp with time zone,
    sementara     boolean
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
  select k.id, k.judul, k.jurusan, h.skor, h.benar, h.total, h.dikerjakan_at,
         h.esai_dinilai_at is null and exists (
           select 1 from public.soal s
           where s.kuis_id = k.id and s.tipe = 'esai'
         )
  from public.hasil h
  join public.kuis k on k.id = h.kuis_id
  where h.siswa_id = auth.uid()
  order by h.dikerjakan_at desc;
$function$;

REVOKE ALL ON FUNCTION "public"."riwayat_siswa"() FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.simpan_nilai_esai (
  p_hasil_id bigint,
  p_nilai    jsonb
)
  RETURNS integer
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
declare
  h record;
  s record;
  v numeric;
  v_esai int := 0;
  v_total int;
  v_skor int;
  v_bersih jsonb := '{}'::jsonb;
begin
  select hs.* into h
  from public.hasil hs
  join public.kuis k on k.id = hs.kuis_id
  where hs.id = p_hasil_id and k.guru_id = auth.uid()
  for update of hs;
  if not found or not public.is_guru() then
    raise exception 'Hasil tidak ditemukan.';
  end if;

  for s in select id, poin from public.soal where kuis_id = h.kuis_id and tipe = 'esai'
  loop
    if jsonb_typeof(p_nilai -> (s.id::text)) is distinct from 'number' then
      raise exception 'Semua soal esai harus diberi poin.';
    end if;
    v := (p_nilai ->> (s.id::text))::numeric;
    if v < 0 or v > s.poin or v <> floor(v) then
      raise exception 'Poin harus bilangan bulat dari 0 sampai %.', s.poin;
    end if;
    v_esai := v_esai + v::int;
    v_bersih := v_bersih || jsonb_build_object(s.id::text, v::int);
  end loop;

  select coalesce(sum(poin), 0) into v_total from public.soal where kuis_id = h.kuis_id;
  v_skor := case when v_total = 0 then 0
    else round(100.0 * (public.poin_otomatis(h.kuis_id, h.jawaban) + v_esai) / v_total)::int
  end;

  update public.hasil
     set nilai_esai = v_bersih, skor = v_skor, esai_dinilai_at = now()
   where id = p_hasil_id;
  return v_skor;
end;
$function$;

REVOKE ALL ON FUNCTION "public"."simpan_nilai_esai"(bigint, jsonb) FROM PUBLIC, "anon";

ALTER TABLE "public"."kuis"
  ADD CONSTRAINT "kuis_durasi_menit_check" CHECK (((durasi_menit IS NULL) OR ((durasi_menit >= 1) AND (durasi_menit <= 600))));

ALTER TABLE "public"."hasil"
  ADD CONSTRAINT "hasil_kuis_id_fkey" FOREIGN KEY (kuis_id) REFERENCES public.kuis(id) ON DELETE CASCADE;

ALTER TABLE "public"."percobaan"
  ADD CONSTRAINT "percobaan_kuis_id_fkey" FOREIGN KEY (kuis_id) REFERENCES public.kuis(id) ON DELETE CASCADE;

ALTER TABLE "public"."profiles"
  ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE "public"."profiles"
  ADD CONSTRAINT "profiles_identitas_key" UNIQUE (identitas);

ALTER TABLE "public"."soal"
  ADD CONSTRAINT "soal_kuis_id_fkey" FOREIGN KEY (kuis_id) REFERENCES public.kuis(id) ON DELETE CASCADE;

CREATE INDEX hasil_kuis_id_idx ON public.hasil USING btree (kuis_id);

CREATE INDEX soal_kuis_id_idx ON public.soal USING btree (kuis_id);

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

CREATE POLICY "fasilitas: baca" ON "public"."fasilitas"
  FOR SELECT
  TO "anon", "authenticated"
  USING (true);

CREATE POLICY "fasilitas: kelola" ON "public"."fasilitas"
  FOR ALL
  TO "authenticated"
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "guru_diizinkan: admin" ON "public"."guru_diizinkan"
  FOR ALL
  TO "authenticated"
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "jurusan_landing: baca" ON "public"."jurusan_landing"
  FOR SELECT
  TO "anon", "authenticated"
  USING (true);

CREATE POLICY "jurusan_landing: kelola" ON "public"."jurusan_landing"
  FOR ALL
  TO "authenticated"
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "profil: lihat" ON "public"."profiles"
  FOR SELECT
  TO "authenticated"
  USING (((id = auth.uid()) OR public.is_guru()));

CREATE POLICY "situs: baca" ON "public"."situs"
  FOR SELECT
  TO "anon", "authenticated"
  USING (true);

CREATE POLICY "situs: kelola" ON "public"."situs"
  FOR ALL
  TO "authenticated"
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "guru unggah foto soal" ON "storage"."objects"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (((bucket_id = 'foto-soal'::text) AND (EXISTS ( SELECT 1
   FROM public.profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.peran = 'guru'::public.peran))))));

CREATE POLICY "landing: admin hapus" ON "storage"."objects"
  FOR DELETE
  TO "authenticated"
  USING (((bucket_id = 'landing'::text) AND public.is_admin()));

CREATE POLICY "landing: admin ubah" ON "storage"."objects"
  FOR UPDATE
  TO "authenticated"
  USING (((bucket_id = 'landing'::text) AND public.is_admin()))
  WITH CHECK (((bucket_id = 'landing'::text) AND public.is_admin()));

CREATE POLICY "landing: admin unggah" ON "storage"."objects"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (((bucket_id = 'landing'::text) AND public.is_admin()));

CREATE POLICY "landing: baca" ON "storage"."objects"
  FOR SELECT
  TO PUBLIC
  USING ((bucket_id = 'landing'::text));

GRANT EXECUTE ON FUNCTION "public"."buat_kode_kuis"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."buat_kode_kuis"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."buat_kode_kuis"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."buat_kode_kuis"() TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."buka_kode"(bigint, boolean) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."buka_kode"(bigint, boolean) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."buka_kode"(bigint, boolean) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."buka_kode"(bigint, boolean) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."cek_kode"(text) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."cek_kode"(text) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."cek_kode"(text) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."cek_kode"(text) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."handle_new_user"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."handle_new_user"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."handle_new_user"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."handle_new_user"() TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."is_admin"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."is_admin"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."is_admin"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."is_admin"() TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."is_guru"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."is_guru"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."is_guru"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."is_guru"() TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."kirim_jawaban"(bigint, jsonb) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."kirim_jawaban"(bigint, jsonb) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."kirim_jawaban"(bigint, jsonb) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."kirim_jawaban"(bigint, jsonb) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."lihat_esai"(bigint) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."lihat_esai"(bigint) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."lihat_esai"(bigint) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."lihat_esai"(bigint) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."mulai_kuis"(text) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."mulai_kuis"(text) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."mulai_kuis"(text) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."mulai_kuis"(text) TO "service_role";

REVOKE ALL ON FUNCTION "public"."mulai_kuis_asli"(text) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."mulai_kuis_asli"(text) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."mulai_kuis_asli"(text) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."perbarui_profil"(text, public.jurusan_kode) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."perbarui_profil"(text, public.jurusan_kode) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."perbarui_profil"(text, public.jurusan_kode) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."perbarui_profil"(text, public.jurusan_kode) TO "service_role";

REVOKE ALL ON FUNCTION "public"."poin_otomatis"(bigint, jsonb) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."poin_otomatis"(bigint, jsonb) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."poin_otomatis"(bigint, jsonb) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."riwayat_siswa"() TO "authenticated";

REVOKE ALL ON FUNCTION "public"."riwayat_siswa"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."riwayat_siswa"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."riwayat_siswa"() TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."simpan_nilai_esai"(bigint, jsonb) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."simpan_nilai_esai"(bigint, jsonb) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."simpan_nilai_esai"(bigint, jsonb) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."simpan_nilai_esai"(bigint, jsonb) TO "service_role";

REVOKE ALL ON SEQUENCE "public"."fasilitas_id_seq" FROM "anon";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."fasilitas_id_seq" TO "anon";

REVOKE ALL ON SEQUENCE "public"."fasilitas_id_seq" FROM "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."fasilitas_id_seq" TO "authenticated";

REVOKE ALL ON SEQUENCE "public"."fasilitas_id_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."fasilitas_id_seq" TO "postgres";

REVOKE ALL ON SEQUENCE "public"."fasilitas_id_seq" FROM "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."fasilitas_id_seq" TO "service_role";

REVOKE ALL ON SEQUENCE "public"."hasil_id_seq" FROM "anon";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."hasil_id_seq" TO "anon";

REVOKE ALL ON SEQUENCE "public"."hasil_id_seq" FROM "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."hasil_id_seq" TO "authenticated";

REVOKE ALL ON SEQUENCE "public"."hasil_id_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."hasil_id_seq" TO "postgres";

REVOKE ALL ON SEQUENCE "public"."hasil_id_seq" FROM "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."hasil_id_seq" TO "service_role";

REVOKE ALL ON SEQUENCE "public"."jurusan_landing_id_seq" FROM "anon";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."jurusan_landing_id_seq" TO "anon";

REVOKE ALL ON SEQUENCE "public"."jurusan_landing_id_seq" FROM "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."jurusan_landing_id_seq" TO "authenticated";

REVOKE ALL ON SEQUENCE "public"."jurusan_landing_id_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."jurusan_landing_id_seq" TO "postgres";

REVOKE ALL ON SEQUENCE "public"."jurusan_landing_id_seq" FROM "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."jurusan_landing_id_seq" TO "service_role";

REVOKE ALL ON SEQUENCE "public"."kuis_id_seq" FROM "anon";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."kuis_id_seq" TO "anon";

REVOKE ALL ON SEQUENCE "public"."kuis_id_seq" FROM "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."kuis_id_seq" TO "authenticated";

REVOKE ALL ON SEQUENCE "public"."kuis_id_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."kuis_id_seq" TO "postgres";

REVOKE ALL ON SEQUENCE "public"."kuis_id_seq" FROM "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."kuis_id_seq" TO "service_role";

REVOKE ALL ON SEQUENCE "public"."soal_id_seq" FROM "anon";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."soal_id_seq" TO "anon";

REVOKE ALL ON SEQUENCE "public"."soal_id_seq" FROM "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."soal_id_seq" TO "authenticated";

REVOKE ALL ON SEQUENCE "public"."soal_id_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."soal_id_seq" TO "postgres";

REVOKE ALL ON SEQUENCE "public"."soal_id_seq" FROM "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."soal_id_seq" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."fasilitas" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."fasilitas" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."fasilitas" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."fasilitas" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."guru_diizinkan" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."guru_diizinkan" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."guru_diizinkan" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."guru_diizinkan" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."hasil" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."hasil" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."hasil" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."hasil" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."jurusan_landing" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."jurusan_landing" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."jurusan_landing" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."jurusan_landing" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."kuis" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."kuis" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."kuis" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."kuis" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."percobaan" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."percobaan" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."percobaan" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."percobaan" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."profiles" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."situs" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."situs" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."situs" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."situs" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."soal" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."soal" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."soal" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."soal" TO "service_role";

ALTER TABLE "public"."hasil"
  ADD CONSTRAINT "hasil_siswa_id_fkey" FOREIGN KEY (siswa_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

CREATE VIEW "public"."ringkasan_siswa" WITH (security_invoker=true) AS  SELECT p.id,
    p.nama,
    p.kelas,
    p.jurusan,
    (count(h.id))::integer AS kuis_selesai,
    COALESCE((round(avg(h.skor)))::integer, 0) AS rata_rata
   FROM (public.profiles p
     LEFT JOIN public.hasil h ON ((h.siswa_id = p.id)))
  WHERE (p.peran = 'siswa'::public.peran)
  GROUP BY p.id;

CREATE INDEX hasil_siswa_id_idx ON public.hasil USING btree (siswa_id);

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."ringkasan_siswa" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."ringkasan_siswa" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."ringkasan_siswa" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."ringkasan_siswa" TO "service_role";

ALTER TABLE "public"."kuis"
  ADD CONSTRAINT "kuis_guru_id_fkey" FOREIGN KEY (guru_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

CREATE INDEX kuis_guru_id_idx ON public.kuis USING btree (guru_id);

CREATE POLICY "hasil: lihat" ON "public"."hasil"
  FOR SELECT
  TO "authenticated"
  USING (((siswa_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.kuis k
  WHERE ((k.id = hasil.kuis_id) AND (k.guru_id = auth.uid()))))));

CREATE POLICY "kuis: hapus" ON "public"."kuis"
  FOR DELETE
  TO "authenticated"
  USING ((public.is_guru() AND (guru_id = auth.uid())));

CREATE POLICY "kuis: lihat" ON "public"."kuis"
  FOR SELECT
  TO "authenticated"
  USING ((guru_id = auth.uid()));

CREATE POLICY "kuis: tambah" ON "public"."kuis"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((public.is_guru() AND (guru_id = auth.uid())));

CREATE POLICY "kuis: ubah" ON "public"."kuis"
  FOR UPDATE
  TO "authenticated"
  USING ((public.is_guru() AND (guru_id = auth.uid())))
  WITH CHECK ((public.is_guru() AND (guru_id = auth.uid())));

CREATE POLICY "soal: kelola" ON "public"."soal"
  FOR ALL
  TO "authenticated"
  USING ((public.is_guru() AND (EXISTS ( SELECT 1
   FROM public.kuis k
  WHERE ((k.id = soal.kuis_id) AND (k.guru_id = auth.uid()))))))
  WITH CHECK ((public.is_guru() AND (EXISTS ( SELECT 1
   FROM public.kuis k
  WHERE ((k.id = soal.kuis_id) AND (k.guru_id = auth.uid()))))));

ALTER TABLE "public"."kuis"
  ADD COLUMN "kode" text NOT NULL DEFAULT public.buat_kode_kuis();

CREATE VIEW "public"."ringkasan_kuis" WITH (security_invoker=true) AS  SELECT k.id,
    k.judul,
    k.jurusan,
    k.status,
    k.created_at,
    (( SELECT count(*) AS count
           FROM public.soal s
          WHERE (s.kuis_id = k.id)))::integer AS soal,
    (count(h.id))::integer AS peserta,
    COALESCE((round(avg(h.skor)))::integer, 0) AS rata_rata,
    k.kode,
    k.kode_berlaku_sampai,
    k.durasi_menit
   FROM (public.kuis k
     LEFT JOIN public.hasil h ON ((h.kuis_id = k.id)))
  GROUP BY k.id;

CREATE UNIQUE INDEX kuis_kode_uniq ON public.kuis USING btree (kode);

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."ringkasan_kuis" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."ringkasan_kuis" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."ringkasan_kuis" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."ringkasan_kuis" TO "service_role";

ALTER TABLE "public"."percobaan"
  ADD CONSTRAINT "percobaan_siswa_id_fkey" FOREIGN KEY (siswa_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

CREATE POLICY "percobaan: lihat" ON "public"."percobaan"
  FOR SELECT
  TO "authenticated"
  USING (((siswa_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.kuis k
  WHERE ((k.id = percobaan.kuis_id) AND (k.guru_id = auth.uid()))))));

