"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { DEFAULT, IKON, resetKonten, type Fasilitas, type Jurusan, type Situs } from "@/lib/konten";
import { getSupabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const BUCKET = "landing";
const MAKS_MB = 2;

const field =
  "h-11 w-full rounded-xl border border-emerald-100 bg-emerald-50/50 px-3 text-sm outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100";
const area =
  "w-full rounded-xl border border-emerald-100 bg-emerald-50/50 px-3 py-2.5 text-sm outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100";
const btnUtama =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-60";
const btnTipis =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-emerald-200 px-5 text-sm font-medium text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-60";

/* ───────── Penyimpanan foto ───────── */

async function unggah(file: File, folder: string): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("File harus berupa gambar.");
  if (file.size > MAKS_MB * 1024 * 1024)
    throw new Error(`Ukuran gambar maksimal ${MAKS_MB} MB.`);
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${folder}/${crypto.randomUUID()}.${ext || "jpg"}`;
  const sb = getSupabase();
  const { error } = await sb.storage
    .from(BUCKET)
    .upload(path, file, { cacheControl: "3600", contentType: file.type });
  if (error) throw new Error(error.message);
  return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

async function hapusFile(url: string | null) {
  if (!url) return;
  const bagian = url.split(`/${BUCKET}/`)[1];
  if (!bagian) return;
  try {
    await getSupabase().storage.from(BUCKET).remove([decodeURIComponent(bagian)]);
  } catch {
    /* abaikan: file yatim tidak berbahaya */
  }
}

/* ───────── Komponen kecil ───────── */

function Modal({
  judul,
  onClose,
  children,
}: {
  judul: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={judul}
        onClick={(e) => e.stopPropagation()}
        className="my-8 w-full max-w-lg rounded-3xl border border-emerald-100 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{judul}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-emerald-50 hover:text-emerald-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Kolom({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium">{label}</span>
      {children}
    </label>
  );
}

function GambarField({
  label,
  value,
  folder,
  onChange,
}: {
  label: string;
  value: string | null;
  folder: string;
  onChange: (url: string | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const pilih = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setErr("");
    try {
      onChange(await unggah(file, folder));
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Gagal mengunggah.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="text-sm">
      <span className="mb-1.5 block font-medium">{label}</span>
      <div className="flex items-center gap-3">
        <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-emerald-100 bg-emerald-50/50 text-xs text-muted-foreground">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : (
            "Belum ada foto"
          )}
        </div>
        <div className="flex flex-col items-start gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className={btnTipis}
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ImagePlus className="h-4 w-4" />
            )}
            {busy ? "Mengunggah..." : value ? "Ganti foto" : "Unggah foto"}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="text-xs text-red-600 hover:underline"
            >
              Hapus foto
            </button>
          )}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={pilih}
        className="hidden"
      />
      <p className="mt-1 text-xs text-muted-foreground">JPG, PNG, WebP, atau GIF. Maksimal {MAKS_MB} MB.</p>
      {err && <p className="mt-1 text-xs text-red-600">{err}</p>}
    </div>
  );
}

function GaleriField({ nilai, onChange }: { nilai: string[]; onChange: (v: string[]) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const pilih = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    setBusy(true);
    setErr("");
    const hasil = [...nilai];
    try {
      for (const file of files) hasil.push(await unggah(file, "fasilitas"));
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Gagal mengunggah.");
    }
    onChange(hasil);
    setBusy(false);
  };

  return (
    <div className="text-sm">
      <span className="mb-1.5 block font-medium">Foto galeri (bisa pilih banyak)</span>
      <div className="mb-2 flex flex-wrap gap-2">
        {nilai.map((url) => (
          <div key={url} className="relative h-20 w-24 overflow-hidden rounded-xl border border-emerald-100">
            <img src={url} alt="" className="h-full w-full object-cover" />
            <button type="button" aria-label="Hapus foto" onClick={() => onChange(nilai.filter((u) => u !== url))} className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white">
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>
      <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" onChange={pilih} disabled={busy} />
      {busy && <p className="mt-1 text-xs">Mengunggah...</p>}
      {err && <p className="mt-1 text-xs text-red-600">{err}</p>}
    </div>
  );
}
function Galat({ teks }: { teks: string }) {
  if (!teks) return null;
  return (
    <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
      {teks}
    </p>
  );
}

/* ───────── Fasilitas ───────── */

type FForm = {
  galeri: string[];
  id?: number;
  judul: string;
  deskripsi: string;
  ikon: string;
  gambar: string | null;
  urutan: number;
};

function PanelFasilitas() {
  const [daftar, setDaftar] = useState<Fasilitas[]>([]);
  const [form, setForm] = useState<FForm | null>(null);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const muat = useCallback(async () => {
    const { data, error: err } = await getSupabase()
      .from("fasilitas")
      .select("*")
      .order("urutan")
      .order("id");
    if (err) {
      setError("Gagal memuat fasilitas. Pastikan supabase/landing.sql sudah dijalankan.");
      return;
    }
    setError("");
    setDaftar((data ?? []) as Fasilitas[]);
  }, []);

  useEffect(() => {
    void muat();
  }, [muat]);

  const baru = () => {
    setFormError("");
    setForm({ judul: "", deskripsi: "", ikon: "Monitor", gambar: null, galeri: [], urutan: daftar.length + 1 });
  };

  const ubah = (f: Fasilitas) => {
    setFormError("");
    setForm({
      id: f.id,
      judul: f.judul,
      deskripsi: f.deskripsi,
      ikon: f.ikon,
      gambar: f.gambar, galeri: f.galeri ?? [],
      urutan: f.urutan,
    });
  };

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    if (!form.judul.trim()) return setFormError("Judul wajib diisi.");
    setSaving(true);
    const payload = {
      judul: form.judul.trim(),
      deskripsi: form.deskripsi.trim(),
      ikon: form.ikon,
      gambar: form.gambar, galeri: form.galeri,
      urutan: form.urutan,
    };
    const sb = getSupabase();
    const { error: err } = form.id
      ? await sb.from("fasilitas").update(payload).eq("id", form.id)
      : await sb.from("fasilitas").insert(payload);
    setSaving(false);
    if (err) return setFormError(`Gagal menyimpan: ${err.message}`);
    resetKonten();
    setForm(null);
    await muat();
  };

  const hapus = async (f: Fasilitas) => {
    if (!window.confirm(`Hapus fasilitas "${f.judul}"?`)) return;
    const { error: err } = await getSupabase().from("fasilitas").delete().eq("id", f.id);
    if (err) return setError(`Gagal menghapus: ${err.message}`);
    await hapusFile(f.gambar); await Promise.all((f.galeri ?? []).map(hapusFile));
    resetKonten();
    await muat();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Tampil sebagai carousel di bagian Fasilitas. Diurutkan menurut nomor urut.
        </p>
        <button type="button" onClick={baru} className={btnUtama}>
          <Plus className="h-4 w-4" />
          Tambah
        </button>
      </div>

      <Galat teks={error} />

      {daftar.length === 0 && !error ? (
        <p className="rounded-2xl border border-dashed border-emerald-200 p-10 text-center text-sm text-muted-foreground">
          Belum ada fasilitas.
        </p>
      ) : (
        <ul className="space-y-3">
          {daftar.map((f) => {
            const Icon = IKON[f.ikon] ?? IKON.Monitor;
            return (
              <li
                key={f.id}
                className="flex items-center gap-4 rounded-2xl border border-emerald-100 bg-white p-3 shadow-sm"
              >
                <div className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-emerald-100 text-emerald-600">
                  {f.gambar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={f.gambar} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Icon className="h-7 w-7" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    <span className="mr-2 text-xs text-muted-foreground">#{f.urutan}</span>
                    {f.judul}
                  </p>
                  <p className="line-clamp-2 text-sm text-muted-foreground">{f.deskripsi}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => ubah(f)}
                    aria-label={`Ubah ${f.judul}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-emerald-700 transition hover:bg-emerald-50"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => hapus(f)}
                    aria-label={`Hapus ${f.judul}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {form && (
        <Modal judul={form.id ? "Ubah fasilitas" : "Fasilitas baru"} onClose={() => setForm(null)}>
          <form onSubmit={simpan} noValidate className="mt-5 space-y-4">
            <Kolom label="Judul">
              <input
                autoFocus
                value={form.judul}
                onChange={(e) => setForm({ ...form, judul: e.target.value })}
                className={field}
              />
            </Kolom>
            <Kolom label="Deskripsi">
              <textarea
                rows={3}
                value={form.deskripsi}
                onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
                className={area}
              />
            </Kolom>
            <div className="grid gap-4 sm:grid-cols-2">
              <Kolom label="Ikon">
                <select
                  value={form.ikon}
                  onChange={(e) => setForm({ ...form, ikon: e.target.value })}
                  className={field}
                >
                  {Object.keys(IKON).map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </Kolom>
              <Kolom label="Nomor urut">
                <input
                  type="number"
                  value={form.urutan}
                  onChange={(e) => setForm({ ...form, urutan: Number(e.target.value) })}
                  className={field}
                />
              </Kolom>
            </div>
            <GambarField
              label="Foto fasilitas"
              folder="fasilitas"
              value={form.gambar}
              onChange={(url) => setForm({ ...form, gambar: url })}
            /><GaleriField nilai={form.galeri} onChange={(galeri) => setForm((x) => x && { ...x, galeri })} />
            {formError && (
              <p role="alert" className="text-sm text-red-600">
                {formError}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setForm(null)} className={btnTipis}>
                Batal
              </button>
              <button type="submit" disabled={saving} className={btnUtama}>
                {saving ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

/* ───────── Jurusan (kartu PPDB) ───────── */

type JForm = {
  id?: number;
  kode: string;
  nama: string;
  warna_dari: string;
  warna_ke: string;
  foto: string | null;
  logo: string | null;
  urutan: number;
};

function PanelJurusan() {
  const [daftar, setDaftar] = useState<Jurusan[]>([]);
  const [form, setForm] = useState<JForm | null>(null);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const muat = useCallback(async () => {
    const { data, error: err } = await getSupabase()
      .from("jurusan_landing")
      .select("*")
      .order("urutan")
      .order("id");
    if (err) {
      setError("Gagal memuat jurusan. Pastikan supabase/landing.sql sudah dijalankan.");
      return;
    }
    setError("");
    setDaftar((data ?? []) as Jurusan[]);
  }, []);

  useEffect(() => {
    void muat();
  }, [muat]);

  const baru = () => {
    setFormError("");
    setForm({ kode: "", nama: "", warna_dari: "#10b981", warna_ke: "#047857", foto: null, logo: null, urutan: daftar.length + 1 });
  };

  const ubah = (j: Jurusan) => {
    setFormError("");
    setForm({
      id: j.id,
      kode: j.kode,
      nama: j.nama,
      warna_dari: j.warna_dari,
      warna_ke: j.warna_ke,
      foto: j.foto ?? null,
      logo: j.logo ?? null,
      urutan: j.urutan,
    });
  };

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    if (!form.kode.trim()) return setFormError("Kode jurusan wajib diisi.");
    if (!form.nama.trim()) return setFormError("Nama jurusan wajib diisi.");
    setSaving(true);
    const payload = {
      kode: form.kode.trim().toUpperCase(),
      nama: form.nama.trim(),
      warna_dari: form.warna_dari,
      warna_ke: form.warna_ke,
      foto: form.foto,
      logo: form.logo,
      urutan: form.urutan,
    };
    const sb = getSupabase();
    const { error: err } = form.id
      ? await sb.from("jurusan_landing").update(payload).eq("id", form.id)
      : await sb.from("jurusan_landing").insert(payload);
    setSaving(false);
    if (err) return setFormError(`Gagal menyimpan: ${err.message}`);
    resetKonten();
    setForm(null);
    await muat();
  };

  const hapus = async (j: Jurusan) => {
    if (!window.confirm(`Hapus jurusan "${j.nama}"?`)) return;
    const { error: err } = await getSupabase().from("jurusan_landing").delete().eq("id", j.id);
    if (!err) {
      await hapusFile(j.foto ?? null);
      await hapusFile(j.logo ?? null);
    }
    if (err) return setError(`Gagal menghapus: ${err.message}`);
    resetKonten();
    await muat();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Tampil sebagai kartu foto melengkung (logo jurusan di pojok atas foto) di bagian PPDB, dan sebagai daftar jurusan di footer.
        </p>
        <button type="button" onClick={baru} className={btnUtama}>
          <Plus className="h-4 w-4" />
          Tambah
        </button>
      </div>

      <Galat teks={error} />

      {daftar.length === 0 && !error ? (
        <p className="rounded-2xl border border-dashed border-emerald-200 p-10 text-center text-sm text-muted-foreground">
          Belum ada jurusan.
        </p>
      ) : (
        <ul className="space-y-3">
          {daftar.map((j) => (
            <li
              key={j.id}
              className="flex items-center gap-4 rounded-2xl border border-emerald-100 bg-white p-3 shadow-sm"
            >
              <div
                className="relative flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl text-lg font-black text-white"
                style={{ background: `linear-gradient(135deg, ${j.warna_dari}, ${j.warna_ke})` }}
              >
                {j.foto && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={j.foto} alt="" className="absolute inset-0 h-full w-full object-cover" />
                )}
                {j.foto || j.logo ? (
                  <span className="absolute left-1 top-1 flex h-8 w-8 items-center justify-center overflow-hidden rounded-md bg-white text-[9px] font-black text-emerald-800">
                    {j.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={j.logo} alt="" className="h-full w-full object-contain p-0.5" />
                    ) : (
                      j.kode
                    )}
                  </span>
                ) : (
                  j.kode
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">
                  <span className="mr-2 text-xs text-muted-foreground">#{j.urutan}</span>
                  {j.nama}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => ubah(j)}
                  aria-label={`Ubah ${j.nama}`}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-emerald-700 transition hover:bg-emerald-50"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => hapus(j)}
                  aria-label={`Hapus ${j.nama}`}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {form && (
        <Modal judul={form.id ? "Ubah jurusan" : "Jurusan baru"} onClose={() => setForm(null)}>
          <form onSubmit={simpan} noValidate className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <Kolom label="Kode">
                <input
                  autoFocus
                  value={form.kode}
                  onChange={(e) => setForm({ ...form, kode: e.target.value })}
                  placeholder="TKJ"
                  className={field}
                />
              </Kolom>
              <div className="sm:col-span-2">
                <Kolom label="Nama jurusan">
                  <input
                    value={form.nama}
                    onChange={(e) => setForm({ ...form, nama: e.target.value })}
                    placeholder="Teknik Komputer dan Jaringan"
                    className={field}
                  />
                </Kolom>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Kolom label="Warna awal">
                <input
                  type="color"
                  value={form.warna_dari}
                  onChange={(e) => setForm({ ...form, warna_dari: e.target.value })}
                  className="h-11 w-full cursor-pointer rounded-xl border border-emerald-100 bg-white p-1"
                />
              </Kolom>
              <Kolom label="Warna akhir">
                <input
                  type="color"
                  value={form.warna_ke}
                  onChange={(e) => setForm({ ...form, warna_ke: e.target.value })}
                  className="h-11 w-full cursor-pointer rounded-xl border border-emerald-100 bg-white p-1"
                />
              </Kolom>
              <Kolom label="Nomor urut">
                <input
                  type="number"
                  value={form.urutan}
                  onChange={(e) => setForm({ ...form, urutan: Number(e.target.value) })}
                  className={field}
                />
              </Kolom>
            </div>
            <div
              className="relative flex h-28 items-center overflow-hidden rounded-xl px-5 text-3xl font-black text-white"
              style={{ background: `linear-gradient(135deg, ${form.warna_dari}, ${form.warna_ke})` }}
            >
              {form.foto && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.foto} alt="" className="absolute inset-0 h-full w-full object-cover" />
              )}
              {form.foto || form.logo ? (
                <span className="absolute left-2 top-2 flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl bg-white text-sm font-black text-emerald-800">
                  {form.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={form.logo} alt="" className="h-full w-full object-contain p-1" />
                  ) : (
                    form.kode.trim().toUpperCase() || "KODE"
                  )}
                </span>
              ) : (
                <span className="relative">{form.kode.trim().toUpperCase() || "KODE"}</span>
              )}
            </div>
            <GambarField
              label="Foto ruangan jurusan"
              folder="jurusan"
              value={form.foto}
              onChange={(url) => setForm({ ...form, foto: url })}
            />
            <GambarField
              label="Logo jurusan"
              folder="jurusan-logo"
              value={form.logo}
              onChange={(url) => setForm({ ...form, logo: url })}
            />
            {formError && (
              <p role="alert" className="text-sm text-red-600">
                {formError}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setForm(null)} className={btnTipis}>
                Batal
              </button>
              <button type="submit" disabled={saving} className={btnUtama}>
                {saving ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

/* ───────── Profil sekolah & sambutan ───────── */

const TEKS = [
  ["nama_kepsek", "Nama kepala sekolah"],
  ["tahun_ajaran", "Tahun ajaran PPDB (mis. 2027/2028)"],
  ["link_daftar", "Link pendaftaran PPDB"],
  ["alamat", "Alamat sekolah"],
  ["telepon", "Nomor telepon"],
  ["email", "Email sekolah"],
  ["jam_layanan", "Jam layanan"],
] as const;

function PanelSitus() {
  const [form, setForm] = useState<Situs>(DEFAULT.situs);
  const [error, setError] = useState("");
  const [ok, setOk] = useState(false);
  const [saving, setSaving] = useState(false);
  const [siap, setSiap] = useState(false);

  useEffect(() => {
    let batal = false;
    (async () => {
      const { data, error: err } = await getSupabase()
        .from("situs")
        .select("*")
        .eq("id", 1)
        .maybeSingle();
      if (batal) return;
      if (err) {
        setError("Gagal memuat profil. Pastikan supabase/landing.sql sudah dijalankan.");
      } else if (data) {
        const d = data as Partial<Situs>;
        setForm({
          nama_kepsek: d.nama_kepsek ?? "",
          foto_kepsek: d.foto_kepsek ?? null,
          sambutan: d.sambutan ?? "",
          tahun_ajaran: d.tahun_ajaran ?? "",
          link_daftar: d.link_daftar ?? "",
          alamat: d.alamat ?? "",
          telepon: d.telepon ?? "",
          email: d.email ?? "",
          jam_layanan: d.jam_layanan ?? "",
        });
      }
      setSiap(true);
    })();
    return () => {
      batal = true;
    };
  }, []);

  const ubah = <K extends keyof Situs>(k: K, v: Situs[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setOk(false);
  };

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const { error: err } = await getSupabase()
      .from("situs")
      .upsert({ id: 1, ...form });
    setSaving(false);
    if (err) return setError(`Gagal menyimpan: ${err.message}`);
    resetKonten();
    setOk(true);
  };

  if (!siap) return <p className="text-sm text-muted-foreground">Memuat...</p>;

  return (
    <form
      onSubmit={simpan}
      noValidate
      className="space-y-5 rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-8"
    >
      <Galat teks={error} />

      <GambarField
        label="Foto kepala sekolah"
        folder="kepsek"
        value={form.foto_kepsek}
        onChange={(url) => ubah("foto_kepsek", url)}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        {TEKS.map(([k, label]) => (
          <Kolom key={k} label={label}>
            <input value={form[k]} onChange={(e) => ubah(k, e.target.value)} className={field} />
          </Kolom>
        ))}
      </div>

      <Kolom label="Sambutan kepala sekolah">
        <textarea
          rows={12}
          value={form.sambutan}
          onChange={(e) => ubah("sambutan", e.target.value)}
          className={area}
        />
        <span className="mt-1 block text-xs text-muted-foreground">
          Pisahkan paragraf dengan satu baris kosong.
        </span>
      </Kolom>

      <div className="flex items-center justify-end gap-3">
        {ok && <span className="text-sm font-medium text-emerald-600">Tersimpan.</span>}
        <button type="submit" disabled={saving} className={btnUtama}>
          {saving ? "Menyimpan..." : "Simpan perubahan"}
        </button>
      </div>
    </form>
  );
}

/* ───────── Wadah utama ───────── */

const SUB = [
  { id: "fasilitas", label: "Fasilitas" },
  { id: "jurusan", label: "Jurusan (PPDB)" },
  { id: "situs", label: "Profil & Sambutan" },
] as const;
type SubId = (typeof SUB)[number]["id"];

export default function AdminLanding() {
  const [sub, setSub] = useState<SubId>("fasilitas");

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Konten Landing Page</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Ubah foto dan teks yang tampil di halaman depan website.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-emerald-100 pb-4">
        {SUB.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSub(s.id)}
            aria-pressed={sub === s.id}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium transition",
              sub === s.id
                ? "bg-emerald-500 text-white"
                : "bg-white text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"
            )}
          >
            {s.label}
          </button>
        ))}
      </div>

      {sub === "fasilitas" && <PanelFasilitas />}
      {sub === "jurusan" && <PanelJurusan />}
      {sub === "situs" && <PanelSitus />}
    </section>
  );
}

