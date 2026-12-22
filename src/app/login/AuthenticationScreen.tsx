"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  Moon,
  Sun,
} from "lucide-react";

type Theme = "light" | "dark";
type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "public";
};

function ThemeToggle({
  theme,
  onToggle,
}: {
  theme: Theme;
  onToggle: () => void;
}) {
  const nextTheme = theme === "light" ? "dark" : "light";

  return (
    <button
      type="button"
      onClick={onToggle}
      className="theme-toggle inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border p-0 transition"
      aria-label={`Aktifkan mode ${nextTheme === "light" ? "terang" : "gelap"}`}
      title={`Aktifkan mode ${nextTheme === "light" ? "terang" : "gelap"}`}
    >
      {theme === "light" ? <Moon size={15} /> : <Sun size={15} />}
    </button>
  );
}

export default function AuthenticationScreen({
  initialError,
  onAuthenticated,
  onBack,
  theme,
  onToggleTheme,
}: {
  initialError: string;
  onAuthenticated: (user: SessionUser) => void;
  onBack: () => void;
  theme: Theme;
  onToggleTheme: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState(initialError);
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, rememberMe }),
      });
      const result: { user?: SessionUser; error?: string } = await response.json();
      if (!response.ok || !result.user) {
        throw new Error(result.error || "Autentikasi gagal.");
      }
      onAuthenticated(result.user);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Autentikasi gagal.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="grid-lines flex min-h-screen flex-col items-center justify-center px-3 py-5 sm:px-5 sm:py-8">
      <div className="grid w-full max-w-6xl items-center gap-3 rounded-3xl border border-white/[0.08] bg-[#101714]/95 p-2 shadow-2xl min-[480px]:grid-cols-[1.05fr_.95fr] sm:gap-5 sm:p-3 lg:gap-8">
        <section className="w-full max-w-md justify-self-center p-5 sm:p-7 lg:p-9">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#b7f36b] text-[#121a10]">
                <Activity size={22} />
              </span>
              <div>
                <p className="text-sm font-semibold">NOVENTRA</p>
                <p className="text-[10px] tracking-[0.16em] text-[#87948b]">SMART CITY SYSTEM</p>
              </div>
            </div>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </div>
          <h1 className="mt-8 text-2xl font-semibold">Masuk ke dashboard</h1>
          <p className="mt-2 text-sm leading-6 text-[#89968e]">
            Masuk untuk melihat sensor dan menggunakan fitur sesuai role akun.
          </p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block text-xs text-[#b8c4bb]">
              Email
              <input
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                placeholder="nama@email.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-2 w-full rounded-xl border border-white/[0.1] bg-[#0b100d] px-4 py-3 text-sm text-white outline-none focus:border-[#b7f36b]/40"
              />
            </label>
            <div className="block text-xs text-[#b8c4bb]">
              <label htmlFor="login-password">Password</label>
              <div className="relative mt-2">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  maxLength={256}
                  autoComplete="current-password"
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#0b100d] px-4 py-3 pr-12 text-sm text-white outline-none focus:border-[#b7f36b]/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#87948b] transition-colors hover:text-[#b7f36b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b7f36b]"
                  aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <label className="flex w-fit cursor-pointer items-center gap-2 text-xs text-[#aab5ad]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
                className="h-4 w-4 rounded border-[#6b9d3e] accent-[#6b9d3e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6b9d3e]"
              />
              Ingat saya
            </label>
            {error && (
              <p role="alert" className="rounded-xl border border-[#f5a76e]/20 bg-[#f5a76e]/[0.07] px-3 py-2 text-xs text-[#f3b58a]">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#b7f36b] px-4 py-3 text-sm font-semibold text-[#17200f] hover:bg-[#c7fa8a] disabled:cursor-wait disabled:opacity-60"
            >
              {loading && <LoaderCircle size={16} className="animate-spin" />}
              {!loading && <ArrowRight size={15} />}
              Masuk
            </button>
          </form>
          <p className="mt-5 text-center text-xs text-[#89968e]">
            Belum punya akun? Hubungi admin{" "}
            <a href="tel:+6281292731092" className="font-semibold text-[#638d3c] hover:underline">
              081292731092
            </a>
          </p>
        </section>
        <aside className="relative hidden min-h-[360px] overflow-hidden rounded-2xl bg-[#0b100d] min-[480px]:block min-[640px]:min-h-[460px] lg:min-h-[560px]">
          <div
            className="pointer-events-none absolute inset-x-[12%] top-[15%] h-[65%] rounded-full bg-[#b7f36b]/10 blur-3xl"
            aria-hidden="true"
          />
          <Image
            src="/images/login-illustration.png"
            alt="Ilustrasi form login Noventra dengan perlindungan akun dan keamanan data"
            fill
            sizes="(max-width: 640px) 40vw, (max-width: 1024px) 50vw, 55vw"
            className="object-contain p-2 sm:p-4"
          />
          <div className="auth-image-overlay absolute inset-0" />
          <div className="auth-image-copy relative flex h-full min-h-[360px] flex-col justify-between p-4 min-[640px]:min-h-[460px] min-[640px]:p-7 lg:min-h-[560px]">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-black/25 px-3 py-1.5 text-[9px] font-medium tracking-[0.14em] backdrop-blur">
              <Activity size={13} className="text-[#b7f36b]" />
              SMART HOME &amp; CITY
            </span>
            <div className="auth-image-copy-card max-w-sm rounded-2xl border p-3 backdrop-blur-md sm:p-4">
              <h2 className="max-w-sm text-xl font-semibold leading-tight sm:text-2xl">
                Kota terhubung, <span className="text-[#b7f36b]">semua terpantau.</span>
              </h2>
              <p className="auth-image-copy-muted mt-2 max-w-sm text-xs leading-5">
                Pantau kawasan dan perangkat Noventra dalam satu dashboard.
              </p>
            </div>
          </div>
        </aside>
      </div>
      <div className="auth-back-button-row w-full max-w-6xl">
        <button
          type="button"
          onClick={onBack}
          className="auth-back-button mt-3 inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition"
        >
          <ArrowLeft size={14} strokeWidth={2.4} /> Kembali ke landing page
        </button>
      </div>
      {loading && (
        <div className="auth-validation-backdrop fixed inset-0 z-[90] grid place-items-center px-4 py-6">
          <section
            className="account-dialog-card w-full max-w-[360px] rounded-2xl p-6 text-center sm:p-7"
            role="status"
            aria-live="polite"
          >
            <span className="auth-validation-icon mx-auto flex h-12 w-12 items-center justify-center rounded-2xl">
              <Activity size={22} />
            </span>
            <h2 className="mt-5 text-sm font-semibold">Memvalidasi akun</h2>
            <p className="account-dialog-muted mx-auto mt-2 max-w-[270px] text-xs leading-5">
              Sedang memeriksa email dan kata sandi Anda. Mohon tunggu sebentar.
            </p>
            <div className="mt-5 flex justify-center gap-1.5" aria-hidden="true">
              <span className="auth-validation-dot" />
              <span className="auth-validation-dot" />
              <span className="auth-validation-dot" />
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
