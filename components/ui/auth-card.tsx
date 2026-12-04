"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { OriginButton } from "@/components/ui/origin-button";
import { getSupabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

// Supabase memakai email untuk login. NIS/NIP diubah menjadi email internal
// dengan domain di bawah ini (tidak ada email yang dikirim ke alamat ini).
// Guru yang punya email asli boleh langsung mengetik emailnya.
const EMAIL_DOMAIN = "kuissmk.example.com";

function toEmail(identitas: string) {
  const v = identitas.trim().toLowerCase();
  return v.includes("@") ? v : `${v}@${EMAIL_DOMAIN}`;
}

type Mode = "login" | "daftar";
type FieldName = "nama" | "email" | "identitas" | "password" | "konfirmasi";
type Role = "siswa" | "guru";

// Pengaturan tampilan per peran di halaman login
// (siswa di /login, guru di /login/guru).
// Ubah label / placeholder sesuai cara masuk yang dipakai sekolah.
const ROLES: Record<
  Role,
  {
    label: string;
    subtitle: string;
    idLabel: string;
    idPlaceholder: string;
  }
> = {
  siswa: {
    label: "Siswa",
    subtitle: "Masuk dan kerjakan kuis dari gurumu",
    idLabel: "NIS / NISN",
    idPlaceholder: "NIS / NISN",
  },
  guru: {
    label: "Guru",
    subtitle: "Masuk untuk mengelola kuis dan nilai siswa",
    idLabel: "NIP / Email",
    idPlaceholder: "NIP atau email guru",
  },
};

type Field = {
  name: FieldName;
  label: string;
  placeholder: string;
  type: "text" | "email" | "password";
  icon: typeof Mail;
  autoComplete: string;
};

const FIELDS: Record<FieldName, Field> = {
  nama: {
    name: "nama",
    label: "Nama lengkap",
    placeholder: "Nama lengkap",
    type: "text",
    icon: User,
    autoComplete: "name",
  },
  email: {
    name: "email",
    label: "Email",
    placeholder: "Alamat email",
    type: "email",
    icon: Mail,
    autoComplete: "email",
  },
  identitas: {
    name: "identitas",
    label: "NIS / NIP",
    placeholder: "NIS / NIP",
    type: "text",
    icon: User,
    autoComplete: "username",
  },
  password: {
    name: "password",
    label: "Kata sandi",
    placeholder: "Kata sandi",
    type: "password",
    icon: Lock,
    autoComplete: "current-password",
  },
  konfirmasi: {
    name: "konfirmasi",
    label: "Ulangi kata sandi",
    placeholder: "Ulangi kata sandi",
    type: "password",
    icon: Lock,
    autoComplete: "new-password",
  },
};

const COPY = {
  login: {
    title: "Selamat Datang Kembali",
    subtitle: "Masuk untuk melanjutkan kuis kamu",
    fields: ["identitas", "password"] as FieldName[],
    submit: "Masuk",
    alt: "Belum punya akun?",
    altLink: "Buat akun",
    altHref: "/daftar",
  },
  daftar: {
    title: "Buat Akun Baru",
    subtitle: "Daftar gratis dan mulai kerjakan kuis",
    fields: ["nama", "identitas", "password", "konfirmasi"] as FieldName[],
    submit: "Buat Akun",
    alt: "Sudah punya akun?",
    altLink: "Masuk",
    altHref: "/login",
  },
};

export default function AuthCard({
  mode,
  role = "siswa",
}: {
  mode: Mode;
  /** Peran untuk halaman login: /login = siswa, /login/guru = guru */
  role?: Role;
}) {
  const copy = COPY[mode];
  const reduceMotion = useReducedMotion();
  const router = useRouter();

  const [values, setValues] = useState<Record<FieldName, string>>({
    nama: "",
    email: "",
    identitas: "",
    password: "",
    konfirmasi: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState<FieldName | null>(null);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  // Efek miring 3D mengikuti kursor di atas kartu
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useSpring(useTransform(mouseY, [-300, 300], [7, -7]), {
    stiffness: 150,
    damping: 20,
  });
  const rotateY = useSpring(useTransform(mouseX, [-300, 300], [-7, 7]), {
    stiffness: 150,
    damping: 20,
  });

  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduceMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left - rect.width / 2);
    mouseY.set(e.clientY - rect.top - rect.height / 2);
  };
  const onMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  // Kolom identitas berubah label dan placeholder-nya mengikuti peran
  const getField = (name: FieldName): Field =>
    name === "identitas"
      ? {
          ...FIELDS.identitas,
          label: ROLES[role].idLabel,
          placeholder: ROLES[role].idPlaceholder,
        }
      : FIELDS[name];

  const setValue = (name: FieldName, value: string) => {
    setValues((v) => ({ ...v, [name]: value }));
    if (status) setStatus(null);
  };

  const validate = (): string | null => {
    for (const name of copy.fields) {
      if (!values[name].trim()) return `${getField(name).label} wajib diisi.`;
    }
    const id = values.identitas.trim();
    if (!id.includes("@") && !/^[a-zA-Z0-9._-]+$/.test(id)) {
      return `${getField("identitas").label} hanya boleh berisi huruf, angka, titik, garis bawah, atau strip.`;
    }
    if (mode === "daftar") {
      if (values.password.length < 8) {
        return "Kata sandi minimal 8 karakter.";
      }
      if (values.password !== values.konfirmasi) {
        return "Kata sandi dan konfirmasinya belum sama.";
      }
    }
    return null;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const error = validate();
    if (error) {
      setStatus({ type: "error", text: error });
      return;
    }
    setLoading(true);
    setStatus(null);

    try {
      const supabase = getSupabase();
      const email = toEmail(values.identitas);

      if (mode === "daftar") {
        const { error: err } = await supabase.auth.signUp({
          email,
          password: values.password,
          options: {
            data: {
              nama: values.nama.trim(),
              identitas: values.identitas.trim(),
            },
          },
        });
        if (err) {
          setStatus({
            type: "error",
            text: /registered|already/i.test(err.message)
              ? "NIS ini sudah terdaftar. Silakan masuk."
              : err.message,
          });
          return;
        }
        await supabase.auth.signOut();
        setStatus({
          type: "success",
          text: "Akun berhasil dibuat. Silakan masuk dengan NIS dan kata sandi kamu.",
        });
        return;
      }

      // Login
      const { data, error: err } = await supabase.auth.signInWithPassword({
        email,
        password: values.password,
      });
      if (err || !data.user) {
        setStatus({
          type: "error",
          text: `${ROLES[role].idLabel} atau kata sandi salah. (Detail: ${err?.message ?? "tidak ada data pengguna"})`,
        });
        return;
      }

            const { data: profil } = await supabase
        .from("profiles")
        .select("peran, is_admin")
        .eq("id", data.user.id)
        .single();

      // Admin -> dashboard admin
      if (profil?.is_admin) {
        router.push("/admin");
        return;
      }

      // Guru biasa -> dashboard guru
      if (profil?.peran === "guru") {
        router.push("/guru");
        return;
      }

      // Siswa yang mencoba masuk lewat halaman login guru
      if ((role as Role) === "guru") {
        await supabase.auth.signOut();
        setStatus({ type: "error", text: "Akun ini bukan akun guru." });
        return;
      }

      // Siswa -> dashboard siswa
      router.push("/siswa");
      return;
    } catch {
      setStatus({
        type: "error",
        text: "Tidak bisa terhubung ke server. Periksa koneksi dan pengaturan Supabase.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-b from-emerald-50 via-white to-emerald-50 px-4 py-16 dark:from-emerald-950 dark:via-background dark:to-emerald-950">
      {/* Dekorasi latar */}
      <div
        className="pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgb(16 185 129 / 0.25) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-emerald-300/40 blur-3xl"
        animate={reduceMotion ? undefined : { x: [0, 30, 0], y: [0, 20, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -right-20 bottom-0 h-96 w-96 rounded-full bg-lime-300/40 blur-3xl"
        animate={reduceMotion ? undefined : { x: [0, -30, 0], y: [0, -20, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />

      <Link
        href="/"
        className="absolute left-4 top-4 z-20 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/80 px-4 py-2 text-sm font-medium text-emerald-700 backdrop-blur transition hover:bg-emerald-500 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:left-6 sm:top-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Beranda
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 w-full max-w-md"
        style={{ perspective: 1500 }}
      >
        <motion.div
          style={reduceMotion ? undefined : { rotateX, rotateY }}
          onMouseMove={onMouseMove}
          onMouseLeave={onMouseLeave}
        >
          <div className="relative">
            {/* Cahaya berjalan di tepi kartu */}
            {!reduceMotion && (
              <div
                aria-hidden
                className="pointer-events-none absolute -inset-px overflow-hidden rounded-3xl"
              >
                <motion.div
                  className="absolute top-0 h-[3px] w-1/2 bg-gradient-to-r from-transparent via-emerald-400 to-transparent"
                  animate={{ left: ["-50%", "100%"] }}
                  transition={{
                    duration: 2.5,
                    ease: "easeInOut",
                    repeat: Infinity,
                    repeatDelay: 1,
                  }}
                />
                <motion.div
                  className="absolute bottom-0 h-[3px] w-1/2 bg-gradient-to-r from-transparent via-lime-400 to-transparent"
                  animate={{ right: ["-50%", "100%"] }}
                  transition={{
                    duration: 2.5,
                    ease: "easeInOut",
                    repeat: Infinity,
                    repeatDelay: 1,
                    delay: 1.2,
                  }}
                />
              </div>
            )}

            <div className="relative overflow-hidden rounded-3xl border border-emerald-100 bg-white/85 p-6 shadow-2xl shadow-emerald-200/60 backdrop-blur-xl sm:p-8 dark:bg-card/80">
              {/* Judul */}
              <div className="mb-6 space-y-2 text-center">
                <motion.div
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", duration: 0.8 }}
                  className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-lg shadow-emerald-300/60"
                >
                  <GraduationCap className="h-6 w-6" />
                </motion.div>
                <h1 className="text-2xl font-bold tracking-tight">
                  {mode === "login"
                    ? `Masuk sebagai ${ROLES[role].label}`
                    : copy.title}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {mode === "login" ? ROLES[role].subtitle : copy.subtitle}
                </p>
              </div>

              <form onSubmit={onSubmit} noValidate className="space-y-4">
                {copy.fields.map((name) => {
                  const f = getField(name);
                  const Icon = f.icon;
                  const isPassword = f.type === "password";
                  const isFocused = focused === name;
                  const autoComplete =
                    name === "password" && mode === "daftar"
                      ? "new-password"
                      : f.autoComplete;

                  return (
                    <div key={name}>
                      <label htmlFor={`${mode}-${name}`} className="sr-only">
                        {f.label}
                      </label>
                      <motion.div
                        className="relative"
                        whileHover={reduceMotion ? undefined : { scale: 1.01 }}
                        transition={{
                          type: "spring",
                          stiffness: 400,
                          damping: 25,
                        }}
                      >
                        <Icon
                          className={cn(
                            "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors duration-300",
                            isFocused
                              ? "text-emerald-600"
                              : "text-muted-foreground"
                          )}
                        />
                        <input
                          id={`${mode}-${name}`}
                          name={name}
                          type={
                            isPassword && showPassword ? "text" : f.type
                          }
                          autoComplete={autoComplete}
                          placeholder={f.placeholder}
                          value={values[name]}
                          disabled={loading}
                          onChange={(e) => setValue(name, e.target.value)}
                          onFocus={() => setFocused(name)}
                          onBlur={() => setFocused(null)}
                          className={cn(
                            "h-11 w-full rounded-xl border border-emerald-100 bg-emerald-50/50 pl-10 text-sm outline-none transition-all duration-300 placeholder:text-muted-foreground/70",
                            "focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100",
                            "disabled:cursor-not-allowed disabled:opacity-60",
                            isPassword && name === "password" ? "pr-11" : "pr-3"
                          )}
                        />
                        {isPassword && name === "password" && (
                          <button
                            type="button"
                            onClick={() => setShowPassword((s) => !s)}
                            aria-label={
                              showPassword
                                ? "Sembunyikan kata sandi"
                                : "Tampilkan kata sandi"
                            }
                            className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition hover:text-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        )}
                      </motion.div>
                    </div>
                  );
                })}

                {mode === "login" && (
                  <label
                    htmlFor="login-remember"
                    className="flex cursor-pointer items-center gap-2 pt-1 text-sm text-muted-foreground"
                  >
                    <input
                      id="login-remember"
                      type="checkbox"
                      checked={remember}
                      onChange={() => setRemember((r) => !r)}
                      className="h-4 w-4 cursor-pointer rounded border-emerald-300 accent-emerald-500"
                    />
                    Ingat saya
                  </label>
                )}

                {/* Pesan status */}
                <div aria-live="polite" className="min-h-0">
                  <AnimatePresence mode="wait">
                    {status && (
                      <motion.p
                        key={status.text}
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className={cn(
                          "flex items-start gap-2 rounded-xl px-3 py-2.5 text-sm",
                          status.type === "error"
                            ? "bg-red-50 text-red-700"
                            : "bg-emerald-50 text-emerald-800"
                        )}
                      >
                        {status.type === "error" ? (
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        ) : (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                        )}
                        {status.text}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                <OriginButton
                  type="submit"
                  loading={loading}
                  className="h-11 w-full rounded-xl border-transparent bg-emerald-500 text-sm font-semibold text-white shadow-lg shadow-emerald-200 disabled:opacity-100 dark:bg-emerald-500 dark:text-white"
                  fillClassName="bg-emerald-950 dark:bg-emerald-900"
                >
                  {loading ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/80 border-t-transparent" />
                      Memproses...
                    </>
                  ) : (
                    <>
                      {copy.submit}
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </OriginButton>
              </form>

              {mode === "login" && role === "guru" ? (
                <p className="mt-6 text-center text-sm text-muted-foreground">
                  Bukan guru?{" "}
                  <Link
                    href="/login"
                    className="group/alt relative inline-block font-semibold text-emerald-600 transition-colors hover:text-emerald-700"
                  >
                    Masuk sebagai siswa
                    <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-emerald-600 transition-all duration-300 group-hover/alt:w-full" />
                  </Link>
                </p>
              ) : (
                <p className="mt-6 text-center text-sm text-muted-foreground">
                  {copy.alt}{" "}
                  <Link
                    href={copy.altHref}
                    className="group/alt relative inline-block font-semibold text-emerald-600 transition-colors hover:text-emerald-700"
                  >
                    {copy.altLink}
                    <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-emerald-600 transition-all duration-300 group-hover/alt:w-full" />
                  </Link>
                </p>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </main>
  );
}