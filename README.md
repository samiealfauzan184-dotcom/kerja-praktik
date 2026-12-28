<div align="center">

<img src="public/logo-smkn-1-sukaraja.jpg" alt="Logo SMKN Pertanian 1 Sukaraja" width="110" />

# KuisSMK

**Website sekolah dan platform kuis online untuk SMKN Pertanian 1 Sukaraja, Kabupaten Sukabumi.**

Guru membuat kuis, siswa mengerjakannya dengan kode akses, dan nilai dihitung otomatis.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)

</div>

---

## Tampilan

> Simpan screenshot di folder `docs/screenshots/` dengan nama file seperti di bawah, dan gambar akan tampil otomatis di GitHub.

<table>
  <tr>
    <td align="center"><b>Beranda</b><br/><img src="docs/screenshots/beranda.png" alt="Beranda" /></td>
    <td align="center"><b>PPDB</b><br/><img src="docs/screenshots/ppdb.png" alt="Section PPDB" /></td>
  </tr>
  <tr>
    <td align="center"><b>Dashboard Guru</b><br/><img src="docs/screenshots/dashboard-guru.png" alt="Dashboard guru" /></td>
    <td align="center"><b>Pembuat Kuis</b><br/><img src="docs/screenshots/kuis-builder.png" alt="Pembuat kuis" /></td>
  </tr>
  <tr>
    <td align="center"><b>Kode Kuis</b><br/><img src="docs/screenshots/kode-kuis.png" alt="Kode kuis" /></td>
    <td align="center"><b>Mengerjakan Kuis</b><br/><img src="docs/screenshots/kuis-siswa.png" alt="Siswa mengerjakan kuis" /></td>
  </tr>
  <tr>
    <td align="center"><b>Dashboard Siswa</b><br/><img src="docs/screenshots/dashboard-siswa.png" alt="Dashboard siswa" /></td>
    <td align="center"><b>Dashboard Admin</b><br/><img src="docs/screenshots/dashboard-admin.png" alt="Dashboard admin" /></td>
  </tr>
</table>

---

## Fitur

### Website sekolah
- Halaman beranda dengan kuis contoh interaktif
- Sambutan kepala sekolah, fasilitas (carousel otomatis), dan PPDB dengan kartu jurusan 3D yang bisa digeser
- Tampilan responsif untuk HP, tablet, dan desktop, serta mendukung mode gelap
- Efek kursor daun dan bintang (otomatis nonaktif di layar sentuh dan saat *reduce motion*)

### Untuk guru
- **Pembuat kuis** dengan 5 jenis soal: pilihan ganda, multi-pilih, benar/salah, isian, dan esai
- **Impor soal dari Word (.docx), PDF, atau teks**, tanpa AI dan gratis. Hasilnya masuk ke editor untuk dicek sebelum disimpan
- **Kode akses kuis** yang muncul setelah kuis disimpan dan berlaku 15 menit. Bisa dibuka lagi atau dibuat ulang dari dashboard
- **Batas waktu ujian** per kuis, misalnya 90 menit, dihitung per siswa sejak menekan Mulai
- Dashboard ringkasan: jumlah kuis, siswa, rata-rata nilai, dan siswa teratas

### Untuk siswa
- Masuk ke kuis **hanya lewat kode** dari guru
- Soal ditampilkan dalam **urutan acak per siswa**
- Batas waktu per soal dan batas waktu total ujian
- Penilaian otomatis di server, dan riwayat nilai

### Untuk admin
- Dashboard terpisah untuk melihat daftar guru
- **Undang guru lewat email** (banyak sekaligus). Guru menerima link untuk membuat kata sandi

### Keamanan
- Kunci jawaban tidak pernah dikirim ke browser. Soal diambil dan dinilai lewat fungsi database
- Row Level Security di semua tabel
- Peran guru dan admin tidak bisa dibuat lewat pendaftaran sendiri
- Kunci `service_role` hanya dipakai di server

---

## Teknologi

| Bagian | Teknologi |
|---|---|
| Framework | [Next.js 16](https://nextjs.org) (App Router, Turbopack) dan React 19 |
| Bahasa | TypeScript |
| Tampilan | Tailwind CSS 4, [Motion](https://motion.dev), Radix UI, Lucide |
| Backend | [Supabase](https://supabase.com) (Auth, PostgreSQL, RLS) |
| Impor file | `mammoth` (Word) dan `unpdf` (PDF) |

---

## Struktur proyek

```
kerja-praktik/
├── app/
│   ├── page.tsx                 # Beranda
│   ├── login/                   # Login siswa (/login) dan guru (/login/guru)
│   ├── daftar/                  # Pendaftaran siswa
│   ├── atur-sandi/              # Terima undangan / atur kata sandi
│   ├── siswa/                   # Dashboard siswa dan pengerjaan kuis (/siswa/kuis/[kode])
│   ├── guru/                    # Dashboard guru dan pembuat kuis
│   ├── admin/                   # Dashboard admin
│   └── api/guru/                # Route server: undang guru, ekstrak teks file
├── components/
│   ├── sections/                # Sambutan, fasilitas, PPDB, footer
│   └── ui/                      # Komponen: dashboard, builder, runner, dll.
├── lib/
│   ├── supabase.ts              # Klien Supabase
│   └── parse-soal.ts            # Pembaca format soal dari file
├── public/                      # Logo dan berkas statis
└── supabase/                    # Skema dan fungsi database (SQL)
```

---

## Menjalankan di komputer sendiri

### 1. Prasyarat
- Node.js 20 atau lebih baru
- Akun [Supabase](https://supabase.com) (gratis)

### 2. Pasang dependensi

```bash
git clone https://github.com/USERNAME/kerja-praktik.git
cd kerja-praktik
npm install
```

### 3. Isi variabel lingkungan

Buat file `.env.local` di folder utama:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...   # kunci rahasia, hanya untuk server
```

Nilainya ada di Supabase: **Project Settings → API**. Jangan pernah membagikan atau meng-*commit* `SUPABASE_SERVICE_ROLE_KEY`.

### 4. Siapkan database

Buka **Supabase → SQL Editor** dan jalankan file di folder `supabase/` **berurutan**:

1. `schema.sql`
2. `siswa.sql`
3. `kode-akses.sql`

Lalu tambahkan kolom admin:

```sql
alter table public.profiles
  add column if not exists is_admin boolean not null default false;
```

### 5. Atur Supabase Auth

Di **Authentication**:
- **Providers → Email**: matikan *Confirm email* agar akun siswa langsung bisa dipakai
- **URL Configuration**: isi *Site URL* dengan `http://localhost:3000` dan tambahkan `http://localhost:3000/**` ke *Redirect URLs*

### 6. Buat akun admin pertama

1. **Authentication → Users → Add user → Create new user**, isi email dan kata sandi, lalu centang *Auto Confirm User*
2. Jalankan di SQL Editor (ganti emailnya):

```sql
update public.profiles
set peran = 'guru', is_admin = true, nama = 'Nama Admin'
where id = (select id from auth.users where email = 'admin@contoh.com');
```

### 7. Jalankan

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

---

## Alur penggunaan

| Peran | Pintu masuk | Yang dilakukan |
|---|---|---|
| Admin | `/login/guru` | Mengundang guru lewat email dan melihat daftar guru |
| Guru | `/login/guru` | Membuat kuis, mendapat kode, membagikannya ke siswa |
| Siswa | `/daftar` lalu `/login` | Memasukkan kode, mengerjakan kuis, melihat nilai |

---

## Format file soal untuk impor

Guru bisa mengimpor soal dari file Word, PDF, atau teks dengan format berikut. File contoh bisa diunduh dari dialog **Impor dari file** di pembuat kuis.

```
1. Perangkat penghubung komputer dalam jaringan lokal adalah...
A. Router
B. Switch
C. Printer
D. Monitor
Jawaban: B

2. Manakah yang termasuk perangkat jaringan? (pilih semua yang benar)
A. Switch
B. Hub
C. Printer
Jawaban: A, B

3. IPv4 terdiri dari 32 bit.
Jawaban: Benar

4. Perangkat pengubah sinyal digital ke analog disebut...
Jawaban: Modem

5. [Esai] Jelaskan fungsi switch dalam jaringan.
```

| Yang ditulis | Dibaca sebagai |
|---|---|
| Pilihan A, B, C... dan satu jawaban | Pilihan ganda |
| Pilihan A, B, C... dan beberapa jawaban | Multi-pilih |
| Tanpa pilihan, `Jawaban: Benar` atau `Salah` | Benar/salah |
| Tanpa pilihan, `Jawaban: Modem` | Isian |
| Tanpa pilihan dan tanpa jawaban, atau diawali `[Esai]` | Esai |

> Nomor dan huruf pilihan harus diketik manual. Penomoran otomatis Word tidak terbaca. PDF hasil scan (gambar) tidak didukung.

---

## Catatan pengembangan

- Proyek ini memakai Next.js 16 dengan `cacheComponents` aktif, jadi opsi route seperti `runtime` dan `maxDuration` tidak boleh dipakai di route handler.
- Jangan membuat `page.tsx` dan `route.ts` di folder yang sama.
- Batas waktu per soal berjalan di browser, sedangkan batas waktu total ujian dan masa berlaku kode divalidasi di server.

---

## Pengembang

Dibuat sebagai proyek kerja praktik untuk **SMKN Pertanian 1 Sukaraja**, Kabupaten Sukabumi.

<div align="center">

**Cageur · Bageur · Bener · Pinter · Singer**

</div>
