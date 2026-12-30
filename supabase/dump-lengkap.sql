


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE TYPE "public"."jurusan_kode" AS ENUM (
    'APHP',
    'TKJ',
    'TITL',
    'APAT',
    'ATPH'
);


ALTER TYPE "public"."jurusan_kode" OWNER TO "postgres";


CREATE TYPE "public"."peran" AS ENUM (
    'guru',
    'siswa'
);


ALTER TYPE "public"."peran" OWNER TO "postgres";


CREATE TYPE "public"."status_kuis" AS ENUM (
    'Draf',
    'Aktif',
    'Selesai'
);


ALTER TYPE "public"."status_kuis" OWNER TO "postgres";


CREATE TYPE "public"."tipe_soal" AS ENUM (
    'pilihan_ganda',
    'multi_pilih',
    'benar_salah',
    'isian',
    'esai'
);


ALTER TYPE "public"."tipe_soal" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."buat_kode_kuis"() RETURNS "text"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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
$$;


ALTER FUNCTION "public"."buat_kode_kuis"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."buka_kode"("p_kuis_id" bigint, "p_kode_baru" boolean DEFAULT false) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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
$$;


ALTER FUNCTION "public"."buka_kode"("p_kuis_id" bigint, "p_kode_baru" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."cek_kode"("p_kode" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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
$$;


ALTER FUNCTION "public"."cek_kode"("p_kode" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  g public.guru_diizinkan%rowtype;
begin
  select * into g from public.guru_diizinkan
  where lower(email) = lower(new.email);

  insert into public.profiles (id, nama, peran, identitas)
  values (
    new.id,
    coalesce(g.nama,
             nullif(trim(new.raw_user_meta_data ->> 'nama'), ''),
             'Tanpa nama'),
    case when g.email is not null then 'guru'::public.peran
         else 'siswa'::public.peran end,
    coalesce(g.nip, nullif(trim(new.raw_user_meta_data ->> 'identitas'), ''))
  );
  return new;
end;
$$;


ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_admin"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and is_admin
  );
$$;


ALTER FUNCTION "public"."is_admin"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_guru"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and peran = 'guru'
  );
$$;


ALTER FUNCTION "public"."is_guru"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."kirim_jawaban"("p_kuis_id" bigint, "p_jawaban" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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
    v_detail := v_detail || jsonb_build_object('id', s.id, 'benar', ok);
  end loop;

  v_skor := case when v_poin = 0 then 0
                 else round(100.0 * v_dapat / v_poin)::int end;

  insert into public.hasil (kuis_id, siswa_id, skor, benar, total, jawaban)
  values (p_kuis_id, auth.uid(), v_skor, v_benar, v_total, p_jawaban);

  return jsonb_build_object(
    'skor', v_skor, 'benar', v_benar, 'total', v_total, 'detail', v_detail
  );
end;
$$;


ALTER FUNCTION "public"."kirim_jawaban"("p_kuis_id" bigint, "p_jawaban" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."mulai_kuis"("p_kode" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare d jsonb;
begin
  d := public.mulai_kuis_asli(p_kode)::jsonb;
  return jsonb_set(d, '{soal}', coalesce((
    select jsonb_agg(x.item || jsonb_build_object('gambar', s.gambar) order by x.n)
    from jsonb_array_elements(d->'soal') with ordinality as x(item, n)
    left join public.soal s on s.id = (x.item->>'id')::bigint
  ), '[]'::jsonb));
end $$;


ALTER FUNCTION "public"."mulai_kuis"("p_kode" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."mulai_kuis_asli"("p_kode" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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
$$;


ALTER FUNCTION "public"."mulai_kuis_asli"("p_kode" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."perbarui_profil"("p_kelas" "text", "p_jurusan" "public"."jurusan_kode") RETURNS "void"
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  update public.profiles
  set kelas = nullif(trim(p_kelas), ''), jurusan = p_jurusan
  where id = auth.uid();
$$;


ALTER FUNCTION "public"."perbarui_profil"("p_kelas" "text", "p_jurusan" "public"."jurusan_kode") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."riwayat_siswa"() RETURNS TABLE("id" bigint, "judul" "text", "jurusan" "public"."jurusan_kode", "skor" integer, "benar" integer, "total" integer, "dikerjakan_at" timestamp with time zone)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select k.id, k.judul, k.jurusan, h.skor, h.benar, h.total, h.dikerjakan_at
  from public.hasil h
  join public.kuis k on k.id = h.kuis_id
  where h.siswa_id = auth.uid()
  order by h.dikerjakan_at desc;
$$;


ALTER FUNCTION "public"."riwayat_siswa"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."fasilitas" (
    "id" bigint NOT NULL,
    "judul" "text" NOT NULL,
    "deskripsi" "text" DEFAULT ''::"text" NOT NULL,
    "ikon" "text" DEFAULT 'Monitor'::"text" NOT NULL,
    "gambar" "text",
    "urutan" integer DEFAULT 0 NOT NULL,
    "galeri" "text"[] DEFAULT '{}'::"text"[] NOT NULL
);


ALTER TABLE "public"."fasilitas" OWNER TO "postgres";


ALTER TABLE "public"."fasilitas" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."fasilitas_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."guru_diizinkan" (
    "email" "text" NOT NULL,
    "nama" "text",
    "nip" "text"
);


ALTER TABLE "public"."guru_diizinkan" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."hasil" (
    "id" bigint NOT NULL,
    "kuis_id" bigint NOT NULL,
    "siswa_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "skor" integer NOT NULL,
    "benar" integer DEFAULT 0 NOT NULL,
    "total" integer DEFAULT 0 NOT NULL,
    "dikerjakan_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "jawaban" "jsonb",
    CONSTRAINT "hasil_skor_check" CHECK ((("skor" >= 0) AND ("skor" <= 100)))
);


ALTER TABLE "public"."hasil" OWNER TO "postgres";


ALTER TABLE "public"."hasil" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."hasil_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."jurusan_landing" (
    "id" bigint NOT NULL,
    "kode" "text" NOT NULL,
    "nama" "text" NOT NULL,
    "warna_dari" "text" DEFAULT '#10b981'::"text" NOT NULL,
    "warna_ke" "text" DEFAULT '#047857'::"text" NOT NULL,
    "urutan" integer DEFAULT 0 NOT NULL,
    "foto" "text",
    "logo" "text"
);


ALTER TABLE "public"."jurusan_landing" OWNER TO "postgres";


ALTER TABLE "public"."jurusan_landing" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."jurusan_landing_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."kuis" (
    "id" bigint NOT NULL,
    "guru_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "judul" "text" NOT NULL,
    "jurusan" "public"."jurusan_kode" NOT NULL,
    "status" "public"."status_kuis" DEFAULT 'Draf'::"public"."status_kuis" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "kode" "text" DEFAULT "public"."buat_kode_kuis"() NOT NULL,
    "kode_berlaku_sampai" timestamp with time zone DEFAULT ("now"() + '00:15:00'::interval) NOT NULL,
    "durasi_menit" smallint,
    CONSTRAINT "kuis_durasi_menit_check" CHECK ((("durasi_menit" IS NULL) OR (("durasi_menit" >= 1) AND ("durasi_menit" <= 600)))),
    CONSTRAINT "kuis_judul_check" CHECK (("char_length"(TRIM(BOTH FROM "judul")) > 0))
);


ALTER TABLE "public"."kuis" OWNER TO "postgres";


ALTER TABLE "public"."kuis" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."kuis_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."percobaan" (
    "kuis_id" bigint NOT NULL,
    "siswa_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "mulai_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."percobaan" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "nama" "text" DEFAULT 'Tanpa nama'::"text" NOT NULL,
    "peran" "public"."peran" DEFAULT 'siswa'::"public"."peran" NOT NULL,
    "identitas" "text",
    "kelas" "text",
    "jurusan" "public"."jurusan_kode",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "is_admin" boolean DEFAULT false NOT NULL
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."ringkasan_kuis" AS
SELECT
    NULL::bigint AS "id",
    NULL::"text" AS "judul",
    NULL::"public"."jurusan_kode" AS "jurusan",
    NULL::"public"."status_kuis" AS "status",
    NULL::timestamp with time zone AS "created_at",
    NULL::integer AS "soal",
    NULL::integer AS "peserta",
    NULL::integer AS "rata_rata",
    NULL::"text" AS "kode",
    NULL::timestamp with time zone AS "kode_berlaku_sampai",
    NULL::smallint AS "durasi_menit";


ALTER VIEW "public"."ringkasan_kuis" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."ringkasan_siswa" AS
SELECT
    NULL::"uuid" AS "id",
    NULL::"text" AS "nama",
    NULL::"text" AS "kelas",
    NULL::"public"."jurusan_kode" AS "jurusan",
    NULL::integer AS "kuis_selesai",
    NULL::integer AS "rata_rata";


ALTER VIEW "public"."ringkasan_siswa" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."situs" (
    "id" integer DEFAULT 1 NOT NULL,
    "nama_kepsek" "text" DEFAULT ''::"text" NOT NULL,
    "foto_kepsek" "text",
    "sambutan" "text" DEFAULT ''::"text" NOT NULL,
    "tahun_ajaran" "text" DEFAULT ''::"text" NOT NULL,
    "link_daftar" "text" DEFAULT '#'::"text" NOT NULL,
    "alamat" "text" DEFAULT ''::"text" NOT NULL,
    "telepon" "text" DEFAULT ''::"text" NOT NULL,
    "email" "text" DEFAULT ''::"text" NOT NULL,
    "jam_layanan" "text" DEFAULT ''::"text" NOT NULL
);


ALTER TABLE "public"."situs" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."soal" (
    "id" bigint NOT NULL,
    "kuis_id" bigint NOT NULL,
    "pertanyaan" "text" NOT NULL,
    "pilihan" "jsonb" NOT NULL,
    "jawaban_benar" smallint,
    "urutan" integer DEFAULT 0 NOT NULL,
    "tipe" "public"."tipe_soal" DEFAULT 'pilihan_ganda'::"public"."tipe_soal" NOT NULL,
    "kunci" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "poin" smallint DEFAULT 10 NOT NULL,
    "waktu" smallint DEFAULT 30 NOT NULL,
    "gambar" "text",
    CONSTRAINT "soal_jawaban_benar_check" CHECK ((("jawaban_benar" >= 0) AND ("jawaban_benar" <= 3)))
);


ALTER TABLE "public"."soal" OWNER TO "postgres";


ALTER TABLE "public"."soal" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."soal_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



ALTER TABLE ONLY "public"."fasilitas"
    ADD CONSTRAINT "fasilitas_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."guru_diizinkan"
    ADD CONSTRAINT "guru_diizinkan_pkey" PRIMARY KEY ("email");



ALTER TABLE ONLY "public"."hasil"
    ADD CONSTRAINT "hasil_kuis_id_siswa_id_key" UNIQUE ("kuis_id", "siswa_id");



ALTER TABLE ONLY "public"."hasil"
    ADD CONSTRAINT "hasil_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."jurusan_landing"
    ADD CONSTRAINT "jurusan_landing_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."kuis"
    ADD CONSTRAINT "kuis_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."percobaan"
    ADD CONSTRAINT "percobaan_pkey" PRIMARY KEY ("kuis_id", "siswa_id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_identitas_key" UNIQUE ("identitas");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."situs"
    ADD CONSTRAINT "situs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."soal"
    ADD CONSTRAINT "soal_pkey" PRIMARY KEY ("id");



CREATE INDEX "hasil_kuis_id_idx" ON "public"."hasil" USING "btree" ("kuis_id");



CREATE INDEX "hasil_siswa_id_idx" ON "public"."hasil" USING "btree" ("siswa_id");



CREATE INDEX "kuis_guru_id_idx" ON "public"."kuis" USING "btree" ("guru_id");



CREATE UNIQUE INDEX "kuis_kode_uniq" ON "public"."kuis" USING "btree" ("kode");



CREATE INDEX "soal_kuis_id_idx" ON "public"."soal" USING "btree" ("kuis_id");



CREATE OR REPLACE VIEW "public"."ringkasan_kuis" WITH ("security_invoker"='true') AS
 SELECT "k"."id",
    "k"."judul",
    "k"."jurusan",
    "k"."status",
    "k"."created_at",
    (( SELECT "count"(*) AS "count"
           FROM "public"."soal" "s"
          WHERE ("s"."kuis_id" = "k"."id")))::integer AS "soal",
    ("count"("h"."id"))::integer AS "peserta",
    COALESCE(("round"("avg"("h"."skor")))::integer, 0) AS "rata_rata",
    "k"."kode",
    "k"."kode_berlaku_sampai",
    "k"."durasi_menit"
   FROM ("public"."kuis" "k"
     LEFT JOIN "public"."hasil" "h" ON (("h"."kuis_id" = "k"."id")))
  GROUP BY "k"."id";



CREATE OR REPLACE VIEW "public"."ringkasan_siswa" WITH ("security_invoker"='true') AS
 SELECT "p"."id",
    "p"."nama",
    "p"."kelas",
    "p"."jurusan",
    ("count"("h"."id"))::integer AS "kuis_selesai",
    COALESCE(("round"("avg"("h"."skor")))::integer, 0) AS "rata_rata"
   FROM ("public"."profiles" "p"
     LEFT JOIN "public"."hasil" "h" ON (("h"."siswa_id" = "p"."id")))
  WHERE ("p"."peran" = 'siswa'::"public"."peran")
  GROUP BY "p"."id";



ALTER TABLE ONLY "public"."hasil"
    ADD CONSTRAINT "hasil_kuis_id_fkey" FOREIGN KEY ("kuis_id") REFERENCES "public"."kuis"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."hasil"
    ADD CONSTRAINT "hasil_siswa_id_fkey" FOREIGN KEY ("siswa_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."kuis"
    ADD CONSTRAINT "kuis_guru_id_fkey" FOREIGN KEY ("guru_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."percobaan"
    ADD CONSTRAINT "percobaan_kuis_id_fkey" FOREIGN KEY ("kuis_id") REFERENCES "public"."kuis"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."percobaan"
    ADD CONSTRAINT "percobaan_siswa_id_fkey" FOREIGN KEY ("siswa_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."soal"
    ADD CONSTRAINT "soal_kuis_id_fkey" FOREIGN KEY ("kuis_id") REFERENCES "public"."kuis"("id") ON DELETE CASCADE;



ALTER TABLE "public"."fasilitas" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "fasilitas: baca" ON "public"."fasilitas" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "fasilitas: kelola" ON "public"."fasilitas" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



ALTER TABLE "public"."guru_diizinkan" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "guru_diizinkan: admin" ON "public"."guru_diizinkan" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



ALTER TABLE "public"."hasil" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "hasil: lihat" ON "public"."hasil" FOR SELECT TO "authenticated" USING ((("siswa_id" = "auth"."uid"()) OR (EXISTS ( SELECT 1
   FROM "public"."kuis" "k"
  WHERE (("k"."id" = "hasil"."kuis_id") AND ("k"."guru_id" = "auth"."uid"()))))));



ALTER TABLE "public"."jurusan_landing" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "jurusan_landing: baca" ON "public"."jurusan_landing" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "jurusan_landing: kelola" ON "public"."jurusan_landing" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



ALTER TABLE "public"."kuis" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "kuis: hapus" ON "public"."kuis" FOR DELETE TO "authenticated" USING (("public"."is_guru"() AND ("guru_id" = "auth"."uid"())));



CREATE POLICY "kuis: lihat" ON "public"."kuis" FOR SELECT TO "authenticated" USING (("guru_id" = "auth"."uid"()));



CREATE POLICY "kuis: tambah" ON "public"."kuis" FOR INSERT TO "authenticated" WITH CHECK (("public"."is_guru"() AND ("guru_id" = "auth"."uid"())));



CREATE POLICY "kuis: ubah" ON "public"."kuis" FOR UPDATE TO "authenticated" USING (("public"."is_guru"() AND ("guru_id" = "auth"."uid"()))) WITH CHECK (("public"."is_guru"() AND ("guru_id" = "auth"."uid"())));



ALTER TABLE "public"."percobaan" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "percobaan: lihat" ON "public"."percobaan" FOR SELECT TO "authenticated" USING ((("siswa_id" = "auth"."uid"()) OR (EXISTS ( SELECT 1
   FROM "public"."kuis" "k"
  WHERE (("k"."id" = "percobaan"."kuis_id") AND ("k"."guru_id" = "auth"."uid"()))))));



CREATE POLICY "profil: lihat" ON "public"."profiles" FOR SELECT TO "authenticated" USING ((("id" = "auth"."uid"()) OR "public"."is_guru"()));



ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."situs" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "situs dibaca publik" ON "public"."situs" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "situs: baca" ON "public"."situs" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "situs: kelola" ON "public"."situs" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



ALTER TABLE "public"."soal" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "soal: kelola" ON "public"."soal" TO "authenticated" USING (("public"."is_guru"() AND (EXISTS ( SELECT 1
   FROM "public"."kuis" "k"
  WHERE (("k"."id" = "soal"."kuis_id") AND ("k"."guru_id" = "auth"."uid"())))))) WITH CHECK (("public"."is_guru"() AND (EXISTS ( SELECT 1
   FROM "public"."kuis" "k"
  WHERE (("k"."id" = "soal"."kuis_id") AND ("k"."guru_id" = "auth"."uid"()))))));





ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";


GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";






















































































































































GRANT ALL ON FUNCTION "public"."buat_kode_kuis"() TO "anon";
GRANT ALL ON FUNCTION "public"."buat_kode_kuis"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."buat_kode_kuis"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."buka_kode"("p_kuis_id" bigint, "p_kode_baru" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."buka_kode"("p_kuis_id" bigint, "p_kode_baru" boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."buka_kode"("p_kuis_id" bigint, "p_kode_baru" boolean) TO "service_role";



REVOKE ALL ON FUNCTION "public"."cek_kode"("p_kode" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."cek_kode"("p_kode" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."cek_kode"("p_kode" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "service_role";



GRANT ALL ON FUNCTION "public"."is_admin"() TO "anon";
GRANT ALL ON FUNCTION "public"."is_admin"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_admin"() TO "service_role";



GRANT ALL ON FUNCTION "public"."is_guru"() TO "anon";
GRANT ALL ON FUNCTION "public"."is_guru"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_guru"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."kirim_jawaban"("p_kuis_id" bigint, "p_jawaban" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."kirim_jawaban"("p_kuis_id" bigint, "p_jawaban" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."kirim_jawaban"("p_kuis_id" bigint, "p_jawaban" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."mulai_kuis"("p_kode" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."mulai_kuis"("p_kode" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."mulai_kuis"("p_kode" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."mulai_kuis_asli"("p_kode" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."mulai_kuis_asli"("p_kode" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."perbarui_profil"("p_kelas" "text", "p_jurusan" "public"."jurusan_kode") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."perbarui_profil"("p_kelas" "text", "p_jurusan" "public"."jurusan_kode") TO "authenticated";
GRANT ALL ON FUNCTION "public"."perbarui_profil"("p_kelas" "text", "p_jurusan" "public"."jurusan_kode") TO "service_role";



REVOKE ALL ON FUNCTION "public"."riwayat_siswa"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."riwayat_siswa"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."riwayat_siswa"() TO "service_role";


















GRANT ALL ON TABLE "public"."fasilitas" TO "anon";
GRANT ALL ON TABLE "public"."fasilitas" TO "authenticated";
GRANT ALL ON TABLE "public"."fasilitas" TO "service_role";



GRANT ALL ON SEQUENCE "public"."fasilitas_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."fasilitas_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."fasilitas_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."guru_diizinkan" TO "anon";
GRANT ALL ON TABLE "public"."guru_diizinkan" TO "authenticated";
GRANT ALL ON TABLE "public"."guru_diizinkan" TO "service_role";



GRANT ALL ON TABLE "public"."hasil" TO "anon";
GRANT ALL ON TABLE "public"."hasil" TO "authenticated";
GRANT ALL ON TABLE "public"."hasil" TO "service_role";



GRANT ALL ON SEQUENCE "public"."hasil_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."hasil_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."hasil_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."jurusan_landing" TO "anon";
GRANT ALL ON TABLE "public"."jurusan_landing" TO "authenticated";
GRANT ALL ON TABLE "public"."jurusan_landing" TO "service_role";



GRANT ALL ON SEQUENCE "public"."jurusan_landing_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."jurusan_landing_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."jurusan_landing_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."kuis" TO "anon";
GRANT ALL ON TABLE "public"."kuis" TO "authenticated";
GRANT ALL ON TABLE "public"."kuis" TO "service_role";



GRANT ALL ON SEQUENCE "public"."kuis_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."kuis_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."kuis_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."percobaan" TO "anon";
GRANT ALL ON TABLE "public"."percobaan" TO "authenticated";
GRANT ALL ON TABLE "public"."percobaan" TO "service_role";



GRANT ALL ON TABLE "public"."profiles" TO "anon";
GRANT ALL ON TABLE "public"."profiles" TO "authenticated";
GRANT ALL ON TABLE "public"."profiles" TO "service_role";



GRANT ALL ON TABLE "public"."ringkasan_kuis" TO "anon";
GRANT ALL ON TABLE "public"."ringkasan_kuis" TO "authenticated";
GRANT ALL ON TABLE "public"."ringkasan_kuis" TO "service_role";



GRANT ALL ON TABLE "public"."ringkasan_siswa" TO "anon";
GRANT ALL ON TABLE "public"."ringkasan_siswa" TO "authenticated";
GRANT ALL ON TABLE "public"."ringkasan_siswa" TO "service_role";



GRANT ALL ON TABLE "public"."situs" TO "anon";
GRANT ALL ON TABLE "public"."situs" TO "authenticated";
GRANT ALL ON TABLE "public"."situs" TO "service_role";



GRANT ALL ON TABLE "public"."soal" TO "anon";
GRANT ALL ON TABLE "public"."soal" TO "authenticated";
GRANT ALL ON TABLE "public"."soal" TO "service_role";



GRANT ALL ON SEQUENCE "public"."soal_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."soal_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."soal_id_seq" TO "service_role";









ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";































