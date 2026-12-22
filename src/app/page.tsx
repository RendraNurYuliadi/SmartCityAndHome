"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Bell,
  Bot,
  CheckCheck,
  CarFront,
  Check,
  CheckCircle2,
  Clock3,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  CloudRain,
  Copy,
  Droplets,
  Eye,
  EyeOff,
  Gauge,
  Images,
  Lightbulb,
  LoaderCircle,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  MessageSquare,
  Mic,
  MicOff,
  Radio,
  RefreshCw,
  Send,
  ShieldAlert,
  Sun,
  Moon,
  Pencil,
  Plus,
  Power,
  PowerOff,
  Search,
  Trash2,
  Thermometer,
  Users,
  Vibrate,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ChatRouteAction } from "@/lib/chat-command-routing";
import type { SensorReading } from "@/lib/mongodb";
import {
  DEFAULT_PUMP_SETTINGS,
  isPumpSettings,
  type PumpSettings,
} from "@/lib/pump-control";

type Reading = Omit<SensorReading, "recordedAt"> & {
  _id: string;
  recordedAt: string;
};
type Page =
  | "dashboard"
  | "control"
  | "messages"
  | "contactMessages"
  | "chat"
  | "gallery"
  | "users";
type Theme = "light" | "dark";
type DashboardIconTone = "green" | "blue" | "purple" | "red" | "amber";
const THEME_STORAGE_KEY = "noventra-theme";
const DEVICE_ONLINE_TIMEOUT_MS = 30_000;
type DeviceCommands = {
  rgbLedOn: boolean;
  streetLightOverride: boolean | null;
  temperatureServoOverride: boolean | null;
  pump: PumpSettings;
  updatedAt: string | null;
};
type InboxMessage = {
  _id: string;
  type: string;
  title: string;
  body: string;
  severity: "critical" | "warning" | "info";
  occurredAt: string;
  isRead: boolean;
};
type ChatEntry = {
  role: "user" | "assistant";
  content: string;
  transient?: boolean;
};
type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "public";
};
type ManagedUser = SessionUser & { createdAt: string };
type ContactCategory = "general" | "access" | "technical" | "feedback";
type ContactMessage = {
  id: string;
  name: string;
  email: string;
  category: ContactCategory;
  subject: string;
  message: string;
  createdAt: string;
  isRead: boolean;
};
const USER_PAGE_SIZE = 10;
type UserDialogState =
  | { kind: "create" | "duplicate" }
  | { kind: "detail" | "edit" | "delete"; user: ManagedUser };

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "U"
  );
}

type SpeechRecognitionResultLike = {
  isFinal: boolean;
  0: { transcript: string };
};

type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
};

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

const pageArtwork: Record<Page, { kicker: string; description: string; icon: typeof Activity }> = {
  dashboard: {
    kicker: "Smart City · Live overview",
    description: "Sensor, akses, dan kondisi kawasan dalam satu pandangan.",
    icon: Activity,
  },
  control: {
    kicker: "ESP32 · Device control",
    description: "Pilih otomatis dari sensor atau ambil kendali dari web.",
    icon: Lightbulb,
  },
  messages: {
    kicker: "Sensor · Alert center",
    description: "Peringatan membantu Anda merespons perubahan kondisi lebih cepat.",
    icon: ShieldAlert,
  },
  contactMessages: {
    kicker: "INBOX · PESAN KONTAK",
    description: "Pertanyaan dan masukan dari pengunjung landing page.",
    icon: Mail,
  },
  chat: {
    kicker: "AI · Sensor assistant",
    description: "Tanyakan kondisi terkini perangkat dan sensor ESP32.",
    icon: Bot,
  },
  gallery: {
    kicker: "NOVENTRA · Project gallery",
    description: "Dokumentasi prototipe Smart Home & City dan tim Kelompok 3.",
    icon: Images,
  },
  users: {
    kicker: "NOVENTRA · User management",
    description: "Kelola nama, akses, dan akun pengguna dashboard.",
    icon: Users,
  },
};

const contactCategoryLabels: Record<ContactCategory, string> = {
  general: "Informasi umum",
  access: "Akses dashboard",
  technical: "Kendala teknis",
  feedback: "Masukan",
};

const teamMembers = [
  {
    name: "Amelia Puji Lestari",
    image: "/images/ourTeam/Amelia Puji Lestari.jpeg",
    alt: "Foto anggota tim Amelia Puji Lestari",
  },
  {
    name: "Herliana Tri Cahyanti",
    image: "/images/ourTeam/Herliana Tri Cahyanti.jpeg",
    alt: "Foto anggota tim Herliana Tri Cahyanti",
  },
  {
    name: "Rendra Nur Yuliadi",
    image: "/images/ourTeam/Rendra Nur Yuliadi.jpg",
    alt: "Foto anggota tim Rendra Nur Yuliadi",
  },
  {
    name: "Wulan Nurfitriani",
    image: "/images/ourTeam/Wulan Nurfitriani.jpeg",
    alt: "Foto anggota tim Wulan Nurfitriani",
  },
];

const projectImages = [
  {
    image: "/images/galeryProject/WhatsApp Image 2026-11-10 at 11.49.21.jpeg",
    title: "Marka dan koridor jalan",
    description:
      "Sudut miniatur memperlihatkan marka jalan berwarna cerah, rambu lalu lintas, serta lampu di tepi jalur. Elemen ini membangun konteks kawasan yang dipantau sebagai sebuah sistem kota, bukan sekadar rangkaian sensor terpisah.",
    alt: "Miniatur koridor jalan dengan marka dan rambu lalu lintas",
  },
  {
    image: "/images/galeryProject/WhatsApp Image 2026-11-10 at 11.49.24 (1).jpeg",
    title: "Indikator slot parkir",
    description:
      "Dokumentasi area parkir menampilkan penanda slot B dan C di samping modul berlampu. Pada implementasi, tiga sensor IR memantau okupansi setiap slot dan dashboard merangkum status terisi maupun tersedia.",
    alt: "Area miniatur parkir dengan penanda slot B dan C serta modul indikator",
  },
  {
    image: "/images/galeryProject/WhatsApp Image 2026-11-10 at 11.49.24.jpeg",
    title: "Persimpangan dari sisi kawasan",
    description:
      "Tampak lintasan dan persimpangan dari sudut rendah, dengan lampu lalu lintas, rambu, serta bangunan miniatur di sepanjang jalan. Susunan ini menunjukkan bagaimana beberapa titik aktivitas disatukan dalam satu prototipe Smart City.",
    alt: "Persimpangan miniatur dengan lampu lalu lintas dan bangunan",
  },
  {
    image: "/images/galeryProject/WhatsApp Image 2026-11-10 at 11.49.31.jpeg",
    title: "Lampu lalu lintas pada jalur utama",
    description:
      "Foto menyorot beberapa lampu sinyal yang ditempatkan di sepanjang ruas jalan model. Pada sistem, keluaran lampu lalu lintas berganti melalui fase hijau, kuning, dan merah secara berkala.",
    alt: "Lampu lalu lintas miniatur pada jalur utama prototipe",
  },
  {
    image: "/images/galeryProject/WhatsApp Image 2026-11-10 at 11.49.32.jpeg",
    title: "Tata letak jalur dan parkir",
    description:
      "Tampak atas memperlihatkan garis pembatas jalan dan area dengan label slot parkir. Tata letak ini membantu menjelaskan hubungan antara jalur kendaraan, titik parkir, dan pembacaan sensor IR yang dikirim ke dashboard.",
    alt: "Tata letak miniatur jalan dan area parkir berlabel",
  },
  {
    image: "/images/galeryProject/WhatsApp Image 2026-11-10 at 11.49.33.jpeg",
    title: "Rangkaian kawasan dan simpang",
    description:
      "Sudut pandang lebar memperlihatkan beberapa ruas yang bertemu, lampu sinyal, marka, dan elemen lanskap dalam satu maket. Proyek menghubungkan gambaran fisik ini dengan monitoring sensor dan kendali perangkat melalui web.",
    alt: "Pemandangan lebar maket kawasan dengan persimpangan dan lampu",
  },
  {
    image: "/images/galeryProject/WhatsApp Image 2026-11-10 at 11.49.34 (1).jpeg",
    title: "Detail ruang hijau kota",
    description:
      "Dokumentasi dekat menampilkan pohon dan area hijau yang menjadi bagian dari lingkungan maket. Detail lanskap melengkapi konteks rumah dan jalan pada simulasi Smart Home & City.",
    alt: "Detail pohon dan ruang hijau pada maket kota",
  },
  {
    image: "/images/galeryProject/WhatsApp Image 2026-11-10 at 11.49.34 (2).jpeg",
    title: "Bangunan dan akses kawasan",
    description:
      "Foto horizontal menangkap beberapa bangunan miniatur, jalan penghubung, dan area biru di bagian depan. Komposisi tersebut memperlihatkan skala kawasan serta jalur yang menghubungkan tiap bagian maket.",
    alt: "Bangunan miniatur dan akses jalan pada kawasan Smart City",
  },
  {
    image: "/images/galeryProject/WhatsApp Image 2026-11-10 at 11.49.34.jpeg",
    title: "Perspektif lengkap lintasan kota",
    description:
      "Tampak menyeluruh dari sisi lain memperlihatkan jaringan jalan, persimpangan, bangunan, dan penanda kawasan. Dokumentasi ini menjadi penutup rangkaian foto untuk melihat maket sebagai satu kesatuan.",
    alt: "Perspektif menyeluruh maket lintasan dan persimpangan kota",
  },
];

const projectGalleryLayouts = [
  "sm:col-span-6 sm:row-span-3 lg:col-span-6 lg:row-span-3",
  "sm:col-span-3 sm:row-span-2 lg:col-span-3 lg:row-span-2",
  "sm:col-span-3 sm:row-span-2 lg:col-span-3 lg:row-span-2",
  "sm:col-span-3 sm:row-span-2 lg:col-span-3 lg:row-span-2",
  "sm:col-span-3 sm:row-span-3 lg:col-span-3 lg:row-span-3",
  "sm:col-span-3 sm:row-span-2 lg:col-span-3 lg:row-span-2",
  "sm:col-span-3 sm:row-span-2 lg:col-span-3 lg:row-span-2",
  "sm:col-span-3 sm:row-span-2 lg:col-span-3 lg:row-span-2",
  "sm:col-span-6 sm:row-span-2 lg:col-span-6 lg:row-span-2",
];

function AuthenticationScreen({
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

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "/api/auth/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, rememberMe }),
        },
      );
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
          <h1 className="mt-8 text-2xl font-semibold">
            Masuk ke dashboard
          </h1>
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
            <a
              href="tel:+6281292731092"
              className="font-semibold text-[#638d3c] hover:underline"
            >
              081292731092
            </a>
          </p>
        </section>
        <aside className="relative hidden min-h-[360px] overflow-hidden rounded-2xl min-[480px]:block min-[640px]:min-h-[460px] lg:min-h-[560px]">
          <Image
            src={projectImages[5].image}
            alt="Miniatur kawasan Smart City dengan jalan dan lampu lalu lintas"
            fill
            sizes="(max-width: 640px) 40vw, (max-width: 1024px) 50vw, 55vw"
            className="object-cover"
          />
          <div className="auth-image-overlay absolute inset-0" />
          <div className="auth-image-copy relative flex h-full min-h-[360px] flex-col justify-between p-4 min-[640px]:min-h-[460px] min-[640px]:p-7 lg:min-h-[560px]">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-black/25 px-3 py-1.5 text-[9px] font-medium tracking-[0.14em] backdrop-blur">
              <Activity size={13} className="text-[#b7f36b]" />
              SMART HOME &amp; CITY
            </span>
            <div>
              <h2 className="max-w-sm text-xl font-semibold leading-tight sm:text-2xl">
                Kota terhubung, semua terpantau.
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

function WelcomeDialog({
  user,
  secondsRemaining,
  onClose,
}: {
  user: SessionUser;
  secondsRemaining: number;
  onClose: () => void;
}) {
  const firstName = user.name.trim().split(/\s+/)[0] || user.name;

  return (
    <div
      className="account-dialog-backdrop fixed inset-0 z-[80] grid place-items-center px-4 py-6"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <section
        className="account-dialog-card relative w-full max-w-[420px] overflow-hidden rounded-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-dialog-title"
      >
        <button
          type="button"
          className="account-dialog-close absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border transition"
          onClick={onClose}
          aria-label="Tutup pemberitahuan"
          autoFocus
        >
          <X size={15} />
        </button>
        <div className="px-6 pb-5 pt-7 text-center sm:px-8">
          <span className="account-dialog-avatar mx-auto flex h-16 w-16 items-center justify-center rounded-full text-lg font-semibold">
            {getInitials(user.name)}
          </span>
          <span className="account-dialog-kicker mx-auto mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[9px] font-semibold tracking-[0.14em]">
            <CheckCircle2 size={12} /> AKSES BERHASIL
          </span>
          <h2 id="welcome-dialog-title" className="mt-3 text-lg font-semibold">
            Selamat datang, {firstName}!
          </h2>
          <p className="account-dialog-muted mt-1.5 text-xs leading-5">
            Senang melihat Anda kembali di Noventra. Akun Anda siap digunakan untuk melanjutkan aktivitas.
          </p>
          <div className="account-dialog-row mt-5 flex items-center gap-3 rounded-xl border p-3 text-left">
            <span className="account-dialog-row-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
              <Users size={16} />
            </span>
            <div className="min-w-0">
              <p className="account-dialog-muted text-[9px] font-medium uppercase tracking-wide">
                Masuk sebagai
              </p>
              <p className="truncate text-xs font-semibold">{user.name}</p>
            </div>
            <span className="account-dialog-role ml-auto rounded-full px-2 py-1 text-[9px] font-semibold">
              {user.role === "admin" ? "Administrator" : "Public"}
            </span>
          </div>
        </div>
        <div className="account-dialog-footer border-t px-6 py-3 sm:px-8">
          <div className="flex items-center justify-between gap-3">
            <span className="account-dialog-muted flex items-center gap-1.5 text-[10px]">
              <Clock3 size={12} />
              Popup tertutup otomatis dalam
            </span>
            <span className="account-dialog-time rounded-md px-2 py-1 text-[10px] font-medium">
              {secondsRemaining} detik
            </span>
          </div>
          <div className="account-dialog-progress mt-2 h-1 overflow-hidden rounded-full">
            <div
              className="h-full rounded-full transition-[width] duration-1000 ease-linear"
              style={{ width: `${(secondsRemaining / 6) * 100}%` }}
            />
          </div>
        </div>
      </section>
    </div>
  );
}

function LogoutDialog({
  user,
  loading,
  error,
  onCancel,
  onConfirm,
}: {
  user: SessionUser;
  loading: boolean;
  error: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      className="account-dialog-backdrop fixed inset-0 z-[80] grid place-items-center px-4 py-6"
      onClick={(event) => {
        if (event.target === event.currentTarget && !loading) onCancel();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !loading) onCancel();
      }}
    >
      <section
        className="account-dialog-card relative w-full max-w-[420px] overflow-hidden rounded-2xl"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="logout-dialog-title"
        aria-describedby="logout-dialog-description"
      >
        <button
          type="button"
          className="account-dialog-close absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border transition disabled:opacity-50"
          onClick={onCancel}
          disabled={loading}
          aria-label="Tutup konfirmasi keluar"
        >
          <X size={15} />
        </button>
        <div className="px-6 pb-5 pt-7 text-center sm:px-8">
          <span className="account-dialog-avatar mx-auto flex h-16 w-16 items-center justify-center rounded-full text-lg font-semibold">
            {getInitials(user.name)}
          </span>
          <span className="account-dialog-kicker mx-auto mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[9px] font-semibold tracking-[0.14em]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#b7f36b]" />
            KONFIRMASI KELUAR
          </span>
          <h2 id="logout-dialog-title" className="mt-3 text-lg font-semibold">
            Yakin ingin keluar?
          </h2>
          <p id="logout-dialog-description" className="account-dialog-muted mt-1.5 text-xs leading-5">
            Anda akan keluar dari akun Noventra. Masuk kembali untuk melanjutkan aktivitas.
          </p>
          <div className="account-dialog-row mt-5 flex items-center gap-3 rounded-xl border p-3 text-left">
            <span className="account-dialog-row-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
              <Users size={16} />
            </span>
            <div className="min-w-0">
              <p className="account-dialog-muted text-[9px] font-medium uppercase tracking-wide">
                Akun yang akan keluar
              </p>
              <p className="truncate text-xs font-semibold">{user.name}</p>
            </div>
            <span className="account-dialog-role ml-auto rounded-full px-2 py-1 text-[9px] font-semibold">
              {user.role === "admin" ? "Administrator" : "Public"}
            </span>
          </div>
          {error && (
            <p role="alert" className="mt-3 text-left text-xs text-[#c23f37]">
              {error}
            </p>
          )}
        </div>
        <div className="account-dialog-footer flex justify-end gap-2 border-t px-6 py-3 sm:px-8">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            autoFocus
            className="account-dialog-secondary inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[11px] font-medium transition disabled:opacity-50"
          >
            <X size={13} /> Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#b7f36b] px-3 py-2 text-[11px] font-semibold text-[#17200f] transition hover:bg-[#c7fa8a] disabled:cursor-wait disabled:opacity-60"
          >
            {loading ? <LoaderCircle size={13} className="animate-spin" /> : <ArrowRight size={13} />}
            Ya, keluar
          </button>
        </div>
      </section>
    </div>
  );
}

function ProfileDialog({
  user,
  onClose,
}: {
  user: SessionUser;
  onClose: () => void;
}) {
  return (
    <div
      className="account-dialog-backdrop fixed inset-0 z-[80] grid place-items-center px-4 py-6"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <section
        className="account-dialog-card relative w-full max-w-[420px] overflow-hidden rounded-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-dialog-title"
      >
        <button
          type="button"
          className="account-dialog-close absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border transition"
          onClick={onClose}
          aria-label="Tutup profil"
        >
          <X size={15} />
        </button>
        <div className="px-6 py-7 text-center sm:px-8">
          <span className="account-dialog-avatar mx-auto flex h-16 w-16 items-center justify-center rounded-full text-lg font-semibold">
            {getInitials(user.name)}
          </span>
          <h2 id="profile-dialog-title" className="mt-4 text-lg font-semibold">
            Profil Saya
          </h2>
          <div className="account-dialog-row mt-5 space-y-3 rounded-xl border p-4 text-left">
            <div>
              <p className="account-dialog-muted text-[9px] font-medium uppercase tracking-wide">Nama</p>
              <p className="mt-1 break-words text-xs font-medium">{user.name}</p>
            </div>
            <div>
              <p className="account-dialog-muted text-[9px] font-medium uppercase tracking-wide">Email</p>
              <p className="mt-1 break-all text-xs font-medium">{user.email}</p>
            </div>
            <div>
              <p className="account-dialog-muted text-[9px] font-medium uppercase tracking-wide">Peran</p>
              <p className="mt-1 text-xs font-medium">
                {user.role === "admin" ? "Administrator" : "Public"}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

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

function SplashScreen() {
  return (
    <main className="grid-lines min-h-screen">
      <section
        className="intro-screen fixed inset-0 z-[100] overflow-hidden bg-[#080d0a]"
        aria-label="Selamat datang"
      >
        <div className="splash-grid pointer-events-none absolute inset-0" />
        <div className="intro-noise pointer-events-none absolute inset-0" />
        <div className="intro-content relative min-h-[100svh] w-full max-w-[1440px] animate-[splash-in_.7s_ease-out_both] px-4 py-3 sm:px-10 sm:py-8 lg:px-14">
          <div className="flex items-center gap-3">
            <span className="splash-logo flex h-12 w-12 items-center justify-center rounded-2xl bg-[#b7f36b] text-[#11180e] shadow-[0_0_38px_rgba(183,243,107,0.2)]">
              <Activity size={25} strokeWidth={2.4} />
            </span>
            <div>
              <p className="text-sm font-semibold tracking-wide">NOVEN<span className="text-[#b7f36b]">TRA</span></p>
              <p className="mt-0.5 text-[10px] tracking-[0.2em] text-[#86948a]">SMART CITY SYSTEM</p>
            </div>
            <span className="ml-auto hidden items-center gap-2 rounded-full border border-[#b7f36b]/15 bg-[#b7f36b]/[0.05] px-3 py-1.5 text-[10px] text-[#c7fa8f] sm:flex">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#b7f36b]" /> LIVE MONITORING
            </span>
          </div>

          <div className="intro-copy mt-5 max-w-xl sm:mt-12">
            <p className="flex items-center gap-2 text-[11px] font-medium tracking-[0.22em] text-[#a5b497]">
              <span className="h-px w-6 bg-[#b7f36b]" /> SMART HOME &amp; CITY
            </p>
            <h1 className="mt-3 text-[clamp(1.35rem,6vw,2.1rem)] font-semibold leading-[1] tracking-[-0.045em] text-white sm:mt-4 sm:text-[clamp(2rem,4vw,3.5rem)] sm:tracking-[-0.055em]">
              Kota <span className="intro-outline">hidup.</span><br />Data <span className="text-[#b7f36b]">terhubung.</span>
            </h1>
            <p className="mt-2 max-w-md text-[10px] leading-4 text-[#9ba79e] sm:mt-4 sm:text-sm sm:leading-6">
              Pantau sensor dan kendalikan perangkat ESP32 dalam satu dashboard.
            </p>
          </div>

          <div className="intro-features mt-3 grid gap-1.5 sm:mt-8 sm:grid-cols-3 sm:gap-2">
            {[
              { label: "Monitoring realtime", icon: Radio },
              { label: "Notifikasi sensor", icon: MessageSquare },
              { label: "Kontrol ESP32", icon: Lightbulb },
            ].map(({ label, icon: Icon }) => (
              <div key={label} className="splash-feature flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-2.5 py-2 sm:gap-2.5 sm:p-3">
                <Icon size={14} className="shrink-0 text-[#b7f36b] sm:size-4" />
                <p className="text-[10px] font-medium leading-4 text-[#dce5de] sm:text-xs">{label}</p>
              </div>
            ))}
          </div>

          <div className="intro-status mt-3 flex flex-wrap items-center justify-between gap-4 sm:mt-8">
            <span id="splash-status" role="status" aria-live="polite" className="text-[9px] text-[#7d8a81] sm:text-[11px]">
              Menyiapkan landing page...
            </span>
          </div>
          <div
            className="intro-progress mt-2 h-1 overflow-hidden rounded-full bg-white/10 sm:mt-5"
            role="progressbar"
            aria-label="Menyiapkan landing page"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuetext="Intro NOVENTRA sebelum landing page"
          >
            <div className="h-full w-full origin-left animate-[dashboard-loading_5s_linear_forwards] rounded-full bg-[#b7f36b]" />
          </div>
          <div className="intro-world pointer-events-none absolute -right-[2%] bottom-[-2%] h-[76%] w-[58%] max-lg:opacity-35" aria-hidden="true">
            <div className="world-glow absolute left-[44%] top-[43%] h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full" />
            <div className="orbit-ring orbit-ring-1 absolute left-[44%] top-[48%] h-[21rem] w-[21rem] -translate-x-1/2 -translate-y-1/2 rounded-full" />
            <div className="orbit-ring orbit-ring-2 absolute left-[44%] top-[48%] h-[31rem] w-[31rem] -translate-x-1/2 -translate-y-1/2 rounded-full" />
            <div className="floating-node node-temperature absolute left-[14%] top-[25%]"><Thermometer size={18} /><span>28°C</span></div>
            <div className="floating-node node-water absolute right-[8%] top-[20%]"><Droplets size={18} /><span>STABLE</span></div>
            <div className="floating-node node-car absolute bottom-[22%] left-[10%]"><CarFront size={18} /><span>2 / 3</span></div>
            <div className="floating-node node-wifi absolute bottom-[14%] right-[10%]"><Wifi size={18} /><span>ONLINE</span></div>
            <div className="city-core absolute left-[24%] top-[30%] h-[53%] w-[52%]">
              <div className="building building-main"><span /><span /><span /><span /><span /></div>
              <div className="building building-side"><span /><span /><span /></div>
              <div className="building building-small"><span /><span /></div>
              <div className="road-road"><span className="road-line" /><div className="intro-car"><span /><span /></div></div>
              <div className="street-light street-light-a"><i /></div>
              <div className="street-light street-light-b"><i /></div>
              <div className="city-pulse pulse-a" /><div className="city-pulse pulse-b" />
            </div>
            <div className="drone"><span className="drone-body"><Activity size={12} /></span><i className="rotor rotor-a" /><i className="rotor rotor-b" /></div>
            <div className="data-line data-line-a"><span /></div>
            <div className="data-line data-line-b"><span /></div>
          </div>
        </div>
        <style jsx>{`@keyframes splash-in { from { opacity: 0; transform: translateY(14px) scale(.985); } to { opacity: 1; transform: translateY(0) scale(1); } }`}</style>
      </section>
    </main>
  );
}

function LandingWelcomeDialog({
  onClose,
  onLogin,
}: {
  onClose: () => void;
  onLogin: () => void;
}) {
  return (
    <div
      className="account-dialog-backdrop fixed inset-0 z-[80] grid place-items-center px-4 py-6"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="account-dialog-card relative w-full max-w-[400px] overflow-hidden rounded-2xl p-6 text-center sm:p-8"
        role="dialog"
        aria-modal="true"
        aria-labelledby="landing-welcome-title"
        aria-describedby="landing-welcome-description"
      >
        <button
          type="button"
          className="account-dialog-close absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border transition"
          onClick={onClose}
          aria-label="Tutup sambutan"
          autoFocus
        >
          <X size={15} />
        </button>
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#b7f36b] text-[#17200f]">
          <Activity size={25} strokeWidth={2.4} />
        </span>
        <p className="account-dialog-kicker mx-auto mt-4 inline-flex rounded-full px-3 py-1 text-[9px] font-semibold tracking-[0.14em]">
          SMART HOME &amp; CITY
        </p>
        <h2 id="landing-welcome-title" className="mt-3 text-lg font-semibold">
          Selamat datang di Noventra
        </h2>
        <p id="landing-welcome-description" className="account-dialog-muted mx-auto mt-2 max-w-[300px] text-xs leading-5">
          Pantau sensor dan kendalikan perangkat smart city dalam satu dashboard.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onClose}
            className="landing-secondary-button inline-flex min-h-10 flex-1 items-center justify-center rounded-xl border px-4 text-xs font-medium transition"
          >
            Jelajahi dulu
          </button>
          <button
            type="button"
            onClick={onLogin}
            className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-[#b7f36b] px-4 text-xs font-semibold text-[#17200f] transition hover:bg-[#c7fa8a]"
          >
            Masuk <ArrowRight size={14} />
          </button>
        </div>
      </section>
    </div>
  );
}

function LandingPage({
  theme,
  onToggleTheme,
  onLogin,
}: {
  theme: Theme;
  onToggleTheme: () => void;
  onLogin: () => void;
}) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(true);
  const [activeSection, setActiveSection] = useState("beranda");
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactMessageLength, setContactMessageLength] = useState(0);
  const [contactFeedback, setContactFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const sectionLinks = [
    { label: "Beranda", href: "#beranda" },
    { label: "About", href: "#about" },
    { label: "Services", href: "#services" },
    { label: "Fitur", href: "#features" },
    { label: "Galeri", href: "#gallery" },
    { label: "FAQ", href: "#faq" },
    { label: "Contact", href: "#contact" },
  ];

  useEffect(() => {
    const sections = [
      "beranda",
      "about",
      "services",
      "features",
      "gallery",
      "faq",
      "contact",
    ]
      .map((id) => document.getElementById(id))
      .filter((section): section is HTMLElement => section !== null);
    if (sections.length === 0) return;

    let frameId = 0;
    const updateActiveSection = () => {
      frameId = 0;
      const activationPoint = Math.min(220, Math.max(140, window.innerHeight * 0.25));
      const currentSection = sections
        .filter((section) => section.getBoundingClientRect().top <= activationPoint)
        .at(-1);
      setActiveSection(currentSection?.id ?? sections[0].id);
    };
    const onScroll = () => {
      if (frameId === 0) frameId = window.requestAnimationFrame(updateActiveSection);
    };

    updateActiveSection();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frameId !== 0) window.cancelAnimationFrame(frameId);
    };
  }, []);

  useEffect(() => {
    if (!welcomeOpen) return;

    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setWelcomeOpen(false);
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [welcomeOpen]);

  const closeMobileNav = () => setMobileNavOpen(false);

  const submitContactForm = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setContactSubmitting(true);
    setContactFeedback(null);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(formData.get("name") ?? ""),
          email: String(formData.get("email") ?? ""),
          category: String(formData.get("category") ?? ""),
          subject: String(formData.get("subject") ?? ""),
          message: String(formData.get("message") ?? ""),
        }),
      });
      const result: { error?: string } = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Pesan belum berhasil dikirim.");
      }
      form.reset();
      setContactMessageLength(0);
      setContactFeedback({
        type: "success",
        message: "Pesan berhasil dikirim. Admin Noventra akan meninjaunya.",
      });
    } catch (cause) {
      setContactFeedback({
        type: "error",
        message: cause instanceof Error ? cause.message : "Pesan belum berhasil dikirim.",
      });
    } finally {
      setContactSubmitting(false);
    }
  };

  return (
    <main className="landing-shell min-h-screen">
      {welcomeOpen && (
        <LandingWelcomeDialog
          onClose={() => setWelcomeOpen(false)}
          onLogin={onLogin}
        />
      )}
      <header className="landing-nav sticky top-3 z-50 mx-auto mt-3 w-[calc(100%-1.5rem)] max-w-7xl rounded-2xl border backdrop-blur-xl">
        <div className="landing-nav-inner relative mx-auto flex h-[64px] w-full items-center justify-between px-3 sm:h-[68px] sm:px-8">
          <a href="#" className="flex shrink-0 items-center gap-2.5" aria-label="Noventra beranda" onClick={closeMobileNav}>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#b7f36b] text-[#17200f] sm:h-9 sm:w-9">
              <Activity size={18} strokeWidth={2.5} />
            </span>
            <span>
              <span className="block text-sm font-semibold tracking-wide">NOVEN<span className="text-[#6b9d3e]">TRA</span></span>
              <span className="landing-muted mt-0.5 hidden text-[9px] tracking-[0.16em] sm:block">SMART CITY SYSTEM</span>
            </span>
          </a>
          <nav className="landing-desktop-nav absolute left-1/2 hidden -translate-x-1/2 items-center gap-2 text-[10px] md:flex 2xl:gap-3" aria-label="Navigasi landing page">
            {sectionLinks.map(({ label, href }) => (
              <a
                className={`landing-link whitespace-nowrap ${activeSection === href.slice(1) ? "landing-link-active" : ""}`}
                href={href}
                key={href}
                aria-current={activeSection === href.slice(1) ? "location" : undefined}
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            <button
              type="button"
              onClick={() => setMobileNavOpen((open) => !open)}
              className="landing-menu-button inline-flex h-8 w-8 items-center justify-center rounded-xl border md:hidden"
              aria-label={mobileNavOpen ? "Tutup navigasi" : "Buka navigasi"}
              aria-expanded={mobileNavOpen}
            >
              {mobileNavOpen ? <X size={17} /> : <Menu size={17} />}
            </button>
            <button
              type="button"
              onClick={onLogin}
              className="inline-flex h-8 items-center rounded-xl bg-[#b7f36b] px-3 text-[11px] font-semibold text-[#17200f] transition hover:bg-[#c7fa8a] sm:px-4 sm:text-xs"
            >
              <ArrowRight size={13} /> Masuk
            </button>
          </div>
        </div>
        {mobileNavOpen && (
          <nav className="landing-mobile-nav absolute left-0 right-0 top-full rounded-b-2xl border-x border-b p-3 shadow-xl md:hidden" aria-label="Navigasi landing page">
            {sectionLinks.map(({ label, href }) => (
              <a
                className={`landing-mobile-link ${activeSection === href.slice(1) ? "landing-link-active" : ""}`}
                href={href}
                key={href}
                onClick={closeMobileNav}
                aria-current={activeSection === href.slice(1) ? "location" : undefined}
              >
                {label}
              </a>
            ))}
          </nav>
        )}
      </header>

      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <section id="beranda" className="landing-section grid min-h-[460px] items-center gap-8 py-12 lg:grid-cols-[1fr_1.05fr] lg:py-16">
          <div className="relative z-10">
            <p className="landing-kicker text-[10px] font-semibold tracking-[0.18em]">
              SMART HOME &amp; CITY
            </p>
            <h1 className="mt-5 max-w-2xl text-[clamp(2.55rem,5vw,4.5rem)] font-semibold leading-[1] tracking-[-0.055em]">
              Kota lebih cerdas, <span className="landing-accent">hidup lebih terhubung.</span>
            </h1>
            <p className="landing-muted mt-5 max-w-xl text-sm leading-6">
              Pantau sensor dan kendalikan perangkat ESP32 dari satu dashboard.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onLogin}
                className="inline-flex items-center gap-2 rounded-xl bg-[#b7f36b] px-4 py-3 text-sm font-semibold text-[#17200f] shadow-lg shadow-[#8bbd55]/20 transition hover:-translate-y-0.5 hover:bg-[#c7fa8a]"
              >
                Masuk ke dashboard <ArrowRight size={16} />
              </button>
              <a href="#about" className="landing-secondary-button rounded-xl border px-4 py-3 text-sm font-medium transition">
                Tentang Noventra
              </a>
            </div>
            <div className="landing-muted mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[11px]">
              <span className="inline-flex items-center gap-2"><Wifi size={14} className="text-[#6b9d3e]" /> Monitoring real-time</span>
              <span className="inline-flex items-center gap-2"><ShieldAlert size={14} className="text-[#6b9d3e]" /> Akses terjaga</span>
            </div>
          </div>

          <div className="landing-preview relative mx-auto w-full max-w-[620px] overflow-hidden rounded-[26px] border p-3 shadow-2xl">
            <Image
              src="/images/dashboard-scene.svg"
              alt="Ilustrasi kota terhubung pada dashboard Noventra"
              width={720}
              height={260}
              priority
              className="h-[190px] w-full rounded-2xl object-cover sm:h-[240px]"
            />
            <div className="landing-preview-card relative mx-2 -mt-8 rounded-2xl border p-4 shadow-xl sm:mx-5 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="landing-muted text-[9px] font-medium tracking-[0.14em]">RINGKASAN KAWASAN</p>
                  <h2 className="mt-1 text-xs font-semibold sm:text-sm">Semua terpantau dalam satu tempat</h2>
                </div>
                <span className="landing-live inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[9px] font-medium">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#71a849]" /> LIVE
                </span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
                {[
                  { label: "Suhu", value: "Realtime", icon: Thermometer },
                  { label: "Air", value: "Terpantau", icon: Droplets },
                  { label: "Parkir", value: "3 slot", icon: CarFront },
                ].map(({ label, value, icon: Icon }) => (
                  <div key={label} className="landing-metric rounded-xl p-2.5 sm:p-3">
                    <Icon size={16} className="landing-accent" />
                    <p className="landing-muted mt-2 text-[9px]">{label}</p>
                    <p className="mt-0.5 text-[11px] font-semibold">{value}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="landing-caption mt-3 flex items-center justify-between gap-2 px-2 pb-1 text-[9px]">
              <span className="inline-flex items-center gap-2"><Radio size={13} /> ESP32 Smart City</span>
              <span>Monitoring · Kontrol · Notifikasi</span>
            </div>
          </div>
        </section>

        <section id="overview" className="landing-section py-12 sm:py-14">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="landing-kicker text-[10px] font-semibold tracking-[0.16em]">OVERVIEW</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Satu sistem, semua terhubung.</h2>
            </div>
            <p className="landing-muted max-w-md text-xs leading-5">Ringkasan kondisi kota langsung dari sensor dan perangkat ESP32.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Sensor realtime", value: "Pantau kondisi", detail: "Suhu & kelembapan", icon: Thermometer },
              { label: "Sistem air", value: "Deteksi dini", detail: "Level & banjir", icon: Droplets },
              { label: "Area parkir", value: "3 slot terpantau", detail: "Status kendaraan", icon: CarFront },
              { label: "Perangkat", value: "Kendali ESP32", detail: "Akses sesuai role", icon: Radio },
            ].map(({ label, value, detail, icon: Icon }) => (
              <article key={label} className="landing-overview-card rounded-2xl border p-4 sm:p-5">
                <span className="landing-overview-icon flex h-10 w-10 items-center justify-center rounded-xl">
                  <Icon size={19} />
                </span>
                <p className="landing-muted mt-4 text-[10px]">{label}</p>
                <h3 className="mt-1 text-sm font-semibold">{value}</h3>
                <p className="landing-muted mt-1 text-[10px]">{detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="about" className="landing-section py-12 sm:py-14">
          <div className="grid items-center gap-7 lg:grid-cols-2 lg:gap-12">
            <div className="landing-about-image overflow-hidden rounded-3xl border p-3 sm:p-4">
              <div className="mb-4">
                <p className="landing-kicker text-[9px] font-semibold tracking-[0.16em]">DI BALIK NOVENTRA</p>
                <h3 className="mt-1 text-base font-semibold">Anggota Kelompok 3</h3>
                <p className="landing-muted mt-1 text-[10px] leading-4">
                  Tim pengembang proyek IoT Noventra · Fakultas Teknik Informasi.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {teamMembers.map((member, index) => (
                  <article key={member.name} className="landing-about-team-card overflow-hidden rounded-xl border">
                    <div className="relative aspect-[4/4.3] overflow-hidden">
                      <Image
                        src={member.image}
                        alt={member.alt}
                        fill
                        sizes="(max-width: 640px) 44vw, (max-width: 1024px) 22vw, 12vw"
                        className="object-cover"
                      />
                      <div className="landing-about-team-gradient absolute inset-x-0 bottom-0 h-12" />
                      <span className="landing-about-team-index absolute bottom-2 left-2 text-[7px] font-semibold tracking-[0.1em]">
                        NOVENTRA · 0{index + 1}
                      </span>
                    </div>
                    <div className="min-h-[58px] p-2 sm:p-2.5">
                      <h4 className="text-[9px] font-semibold leading-4 sm:text-[10px]">{member.name}</h4>
                      <p className="landing-about-team-meta mt-0.5 text-[8px]">Anggota Kelompok 3</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
            <div className="lg:py-5">
              <p className="landing-kicker text-[10px] font-semibold tracking-[0.16em]">ABOUT NOVENTRA</p>
              <h2 className="mt-3 text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">Teknologi kota dalam satu pandangan.</h2>
              <p className="landing-muted mt-4 text-sm leading-6">
                Noventra menghubungkan sensor dan perangkat ESP32 untuk membantu memantau kondisi Smart Home &amp; City. Data dan kendali tersaji ringkas dalam satu dashboard.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {["Data sensor", "Kontrol perangkat", "Peringatan"].map((item) => (
                  <span key={item} className="landing-tag rounded-full px-3 py-1.5 text-[10px] font-medium">{item}</span>
                ))}
              </div>
              <button
                type="button"
                onClick={onLogin}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#b7f36b] px-4 py-3 text-xs font-semibold text-[#17200f] transition hover:bg-[#c7fa8a]"
              >
                Jelajahi dashboard <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </section>

        <section id="services" className="landing-services landing-section py-12 sm:py-14">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="landing-kicker text-[10px] font-semibold tracking-[0.16em]">SERVICES</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Layanan untuk kota terhubung.</h2>
            </div>
            <span className="landing-service-label rounded-full px-3 py-1.5 text-[10px] font-medium">MONITOR · ANALYZE · CONTROL</span>
          </div>
          <div className="grid gap-3 lg:grid-cols-3">
            {[
              { number: "01", title: "Pemantauan sensor", body: "Suhu, kelembapan, air, dan parkir.", icon: Radio },
              { number: "02", title: "Kontrol ESP32", body: "Kelola aktuator sesuai akses akun.", icon: Lightbulb },
              { number: "03", title: "Peringatan kondisi", body: "Kenali perubahan kondisi perangkat.", icon: ShieldAlert },
            ].map(({ number, title, body, icon: Icon }) => (
              <article key={number} className="landing-service-card group relative overflow-hidden rounded-2xl border p-5 sm:p-6">
                <div className="flex items-start justify-between">
                  <span className="landing-service-icon flex h-11 w-11 items-center justify-center rounded-xl"><Icon size={20} /></span>
                  <span className="landing-service-number text-3xl font-semibold">{number}</span>
                </div>
                <h3 className="mt-7 text-base font-semibold">{title}</h3>
                <p className="landing-muted mt-2 text-xs leading-5">{body}</p>
                <span className="landing-service-rule mt-5 block h-1 w-10 rounded-full transition-all group-hover:w-16" />
              </article>
            ))}
          </div>
        </section>

        <section id="features" className="landing-section py-12 sm:py-14">
          <div className="landing-feature-heading mb-7 grid gap-4 rounded-3xl p-6 sm:p-8 lg:grid-cols-[.8fr_1.2fr] lg:items-end">
            <div>
              <p className="landing-kicker text-[10px] font-semibold tracking-[0.16em]">FITUR</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Semua yang penting, tersedia.</h2>
            </div>
            <p className="landing-muted max-w-xl text-xs leading-5">Dari ringkasan sensor hingga bantuan AI, fitur Noventra dibuat agar informasi lebih mudah dipahami.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: "Dashboard live", body: "Ringkasan dan tren pembacaan sensor.", icon: Activity },
              { title: "AI sensor", body: "Tanyakan kondisi perangkat dengan bahasa natural.", icon: MessageCircle },
              { title: "Akses berbasis role", body: "Hak kontrol menyesuaikan jenis akun.", icon: ShieldAlert },
              { title: "Galeri proyek", body: "Lihat dokumentasi prototipe Smart City.", icon: Images },
            ].map(({ title, body, icon: Icon }) => (
              <article key={title} className="landing-feature-card rounded-2xl border p-4 sm:p-5">
                <span className="landing-icon flex h-9 w-9 items-center justify-center rounded-xl"><Icon size={18} /></span>
                <h3 className="mt-3 text-sm font-semibold">{title}</h3>
                <p className="landing-muted mt-1 text-xs leading-5">{body}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="gallery" className="landing-section py-12">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="landing-kicker text-[10px] font-semibold tracking-[0.16em]">GALERI PROYEK</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">Dokumentasi prototipe.</h2>
              <p className="landing-muted mt-2 text-xs">
                Sembilan foto maket: jalur, persimpangan, lampu, parkir, dan detail kawasan.
              </p>
            </div>
            <span className="landing-tag rounded-full px-3 py-1.5 text-[10px] font-medium">
              {projectImages.length} foto dokumentasi
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-6 sm:auto-rows-[140px] sm:grid-flow-dense lg:grid-cols-12">
            {projectImages.map((item, index) => (
              <article
                key={item.image}
                className={`landing-feature-card group flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border transition duration-300 hover:-translate-y-1 ${projectGalleryLayouts[index]}`}
              >
                <div className="relative min-h-36 flex-1 overflow-hidden">
                  <Image
                    src={item.image}
                    alt={item.alt}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover transition duration-500 group-hover:scale-[1.04]"
                  />
                  <span className="landing-gallery-badge absolute left-3 top-3 rounded-full border px-2.5 py-1 text-[9px] font-medium tracking-[0.1em]">
                    FOTO {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <div className="p-4 sm:p-5">
                  <h3 className="text-sm font-semibold">{item.title}</h3>
                  <p className="landing-gallery-description landing-muted mt-2 text-[10px] leading-5">{item.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="faq" className="landing-section grid gap-6 py-12 sm:py-14 lg:grid-cols-[.9fr_1.1fr] lg:gap-8">
          <div className="landing-faq-heading lg:col-span-2">
            <p className="landing-kicker text-[10px] font-semibold tracking-[0.16em]">FAQ</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Pertanyaan umum.</h2>
            <p className="landing-muted mt-2 max-w-xl text-xs leading-5">
              Temukan jawaban singkat tentang dashboard, sensor, dan akses Noventra.
            </p>
          </div>
          <div className="landing-faq-visual relative aspect-square w-full overflow-hidden rounded-3xl border">
            <Image
              src={projectImages[5].image}
              alt={projectImages[5].alt}
              fill
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover"
            />
            <div className="landing-faq-overlay absolute inset-0" />
            <div className="relative flex h-full flex-col justify-between p-5 text-white sm:p-7 lg:p-8">
              <span className="landing-faq-badge inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-[10px] font-medium">
                <CircleHelp size={14} /> PUSAT BANTUAN
              </span>
              <span className="landing-faq-badge inline-flex w-fit items-center gap-2 rounded-full px-3 py-2 text-[11px] font-medium">
                <MessageCircle size={15} className="text-[#b7f36b]" />
                7 jawaban untuk mulai
              </span>
            </div>
          </div>
          <div className="space-y-2.5 self-center">
            {[
              { question: "Apa itu Noventra?", answer: "Noventra adalah dashboard monitoring dan kontrol untuk prototipe Smart Home & City berbasis ESP32.", icon: CircleHelp },
              { question: "Sensor apa saja yang dipantau?", answer: "Dashboard merangkum suhu, kelembapan, level air, getaran, gerakan, cahaya, dan status parkir.", icon: Radio },
              { question: "Seberapa sering data diperbarui?", answer: "Dashboard memeriksa data terbaru setiap 1,5 detik selama Anda masuk.", icon: Activity },
              { question: "Bagaimana cara membuat akun?", answer: "Pendaftaran tidak tersedia langsung di halaman ini. Hubungi admin di 081292731092 untuk meminta akses.", icon: CheckCircle2 },
              { question: "Apa perbedaan akun public dan admin?", answer: "Setiap role memiliki hak akses perangkat yang berbeda. Kontrol yang tersedia akan mengikuti role akun.", icon: ShieldAlert },
              { question: "Perangkat apa yang bisa dikendalikan?", answer: "Perangkat yang muncul di menu Kontrol ESP32 bergantung pada role akun dan ketersediaan perangkat.", icon: Lightbulb },
              { question: "Apa yang terjadi jika ESP32 offline?", answer: "Dashboard menampilkan status offline atau menunggu data sampai pembacaan baru diterima.", icon: WifiOff },
            ].map(({ question, answer, icon: Icon }) => (
              <details key={question} className="landing-faq group rounded-2xl border p-3.5 sm:p-4">
                <summary className="flex cursor-pointer list-none items-center gap-3 text-[13px] font-semibold sm:text-sm">
                  <span className="landing-faq-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                    <Icon size={17} />
                  </span>
                  <span className="min-w-0 flex-1">{question}</span>
                  <ChevronDown size={17} className="landing-faq-chevron shrink-0 transition-transform" />
                </summary>
                <p className="landing-faq-answer ml-12 mt-2.5 text-xs leading-5 sm:text-[13px]">
                  {answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        <section id="contact" className="landing-section py-12 sm:py-14">
          <div className="mb-6">
            <p className="landing-kicker text-[10px] font-semibold tracking-[0.16em]">CONTACT</p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Kirim pertanyaan atau masukan.</h2>
            <p className="landing-muted mt-2 max-w-xl text-xs leading-5">
              Sampaikan pertanyaan tentang dashboard atau kendala yang Anda temui. Pesan akan masuk ke inbox admin Noventra.
            </p>
          </div>
          <div className="grid gap-4 lg:grid-cols-[0.78fr_1.22fr]">
            <aside className="landing-contact-info flex flex-col rounded-3xl border p-6 sm:p-8">
              <span className="landing-contact-info-icon flex h-11 w-11 items-center justify-center rounded-xl">
                <Mail size={20} strokeWidth={2.3} />
              </span>
              <h3 className="mt-5 text-lg font-semibold">Informasi kontak</h3>
              <p className="landing-muted mt-2 text-xs leading-5">
                Untuk permintaan akses dashboard atau informasi proyek, hubungi admin melalui kanal berikut.
              </p>
              <div className="mt-7 space-y-4">
                <div className="flex items-start gap-3">
                  <span className="landing-contact-info-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
                    <Users size={16} />
                  </span>
                  <div>
                    <p className="text-xs font-semibold">Admin Noventra</p>
                    <p className="landing-muted mt-1 text-[11px]">Informasi dan akses akun</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="landing-contact-info-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
                    <Mail size={16} />
                  </span>
                  <div>
                    <p className="text-xs font-semibold">Formulir pesan</p>
                    <p className="landing-muted mt-1 text-[11px]">Pesan tersimpan untuk ditinjau admin</p>
                  </div>
                </div>
              </div>
              <a
                href="tel:+6281292731092"
                className="landing-contact-phone mt-auto inline-flex w-fit items-center gap-2 pt-8 text-xs font-semibold"
              >
                Hubungi 081292731092 <ArrowRight size={14} />
              </a>
            </aside>
            <form onSubmit={submitContactForm} className="landing-contact-form rounded-3xl border p-5 sm:p-7">
              <div className="mb-5 flex items-start gap-3">
                <span className="landing-contact-info-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                  <MessageCircle size={18} />
                </span>
                <div>
                  <h3 className="text-sm font-semibold">Tulis pesan</h3>
                  <p className="landing-muted mt-1 text-[11px] leading-5">Lengkapi formulir di bawah ini, lalu admin dapat meninjau pesan dari dashboard.</p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="landing-contact-label block text-[11px] font-medium">
                  Nama lengkap <span className="text-[#5d8f37]">*</span>
                  <input
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={100}
                    placeholder="Masukkan nama lengkap"
                    className="landing-contact-input mt-2 w-full rounded-lg border px-3 py-2.5 text-xs outline-none transition"
                  />
                </label>
                <label className="landing-contact-label block text-[11px] font-medium">
                  Alamat email <span className="text-[#5d8f37]">*</span>
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    placeholder="nama@email.com"
                    className="landing-contact-input mt-2 w-full rounded-lg border px-3 py-2.5 text-xs outline-none transition"
                  />
                </label>
                <label className="landing-contact-label block text-[11px] font-medium sm:col-span-2">
                  Kategori pertanyaan <span className="text-[#5d8f37]">*</span>
                  <select
                    name="category"
                    required
                    defaultValue="general"
                    className="landing-contact-input mt-2 w-full rounded-lg border px-3 py-2.5 text-xs outline-none transition"
                  >
                    {Object.entries(contactCategoryLabels).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>
                <label className="landing-contact-label block text-[11px] font-medium sm:col-span-2">
                  Subjek pertanyaan <span className="text-[#5d8f37]">*</span>
                  <input
                    name="subject"
                    type="text"
                    required
                    minLength={3}
                    maxLength={150}
                    placeholder="Contoh: Informasi akses dashboard"
                    className="landing-contact-input mt-2 w-full rounded-lg border px-3 py-2.5 text-xs outline-none transition"
                  />
                </label>
                <label className="landing-contact-label block text-[11px] font-medium sm:col-span-2">
                  Pertanyaan atau pesan <span className="text-[#5d8f37]">*</span>
                  <textarea
                    name="message"
                    required
                    minLength={10}
                    maxLength={1000}
                    rows={5}
                    onChange={(event) => setContactMessageLength(event.target.value.length)}
                    placeholder="Tuliskan pertanyaan atau pesan yang ingin disampaikan..."
                    className="landing-contact-input mt-2 w-full resize-y rounded-lg border px-3 py-3 text-xs leading-5 outline-none transition"
                  />
                  <span className="landing-muted mt-1 block text-right text-[10px]">{contactMessageLength}/1000</span>
                </label>
              </div>
              {contactFeedback && (
                <p
                  role={contactFeedback.type === "error" ? "alert" : "status"}
                  className={`landing-contact-feedback mt-4 rounded-xl border px-3 py-2.5 text-xs ${contactFeedback.type}`}
                >
                  {contactFeedback.message}
                </p>
              )}
              <div className="landing-contact-actions mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <p className="landing-muted text-[10px]"><span className="text-[#5d8f37]">*</span> Wajib diisi.</p>
                <div className="flex items-center gap-2">
                  <button
                    type="reset"
                    onClick={() => {
                      setContactFeedback(null);
                      setContactMessageLength(0);
                    }}
                    className="landing-contact-reset inline-flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium transition"
                  >
                    <RefreshCw size={13} /> Reset
                  </button>
                  <button
                    type="submit"
                    disabled={contactSubmitting}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#b7f36b] px-4 py-2.5 text-xs font-semibold text-[#17200f] transition hover:bg-[#c7fa8a] disabled:cursor-wait disabled:opacity-60"
                  >
                    {contactSubmitting ? <LoaderCircle size={14} className="animate-spin" /> : <Send size={14} />}
                    {contactSubmitting ? "Mengirim..." : "Kirim pertanyaan"}
                    {!contactSubmitting && <ArrowRight size={14} />}
                  </button>
                </div>
              </div>
              <p className="landing-muted mt-4 border-t pt-3 text-[10px]">
                Pesan yang dikirim akan diterima admin melalui menu Pesan Kontak.
              </p>
            </form>
          </div>
        </section>

        <footer id="footer" className="landing-footer landing-section mt-8 py-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-wide">NOVEN<span className="text-[#6b9d3e]">TRA</span></p>
              <p className="landing-muted mt-1 text-[10px]">SMART HOME &amp; CITY · Kelompok 3</p>
            </div>
            <nav className="flex flex-wrap gap-x-4 gap-y-2 text-[10px]" aria-label="Navigasi footer">
              {sectionLinks.slice(0, 8).map(({ label, href }) => (
                <a
                  key={href}
                  className={`landing-link ${activeSection === href.slice(1) ? "landing-link-active" : ""}`}
                  href={href}
                  aria-current={activeSection === href.slice(1) ? "location" : undefined}
                >
                  {label}
                </a>
              ))}
            </nav>
            <span className="landing-muted text-[10px]">MongoDB · ESP32 · Next.js</span>
          </div>
        </footer>
      </div>
    </main>
  );
}

function GalleryContent() {
  return (
    <div className="space-y-8">
      <section className="dashboard-gallery-intro relative overflow-hidden rounded-3xl border border-[#b7f36b]/15 bg-[linear-gradient(125deg,rgba(183,243,107,0.09),rgba(16,23,20,0.96)_52%,rgba(131,201,255,0.07))] p-6 sm:p-8">
        <div className="dashboard-gallery-glow absolute -right-10 -top-20 h-64 w-64 rounded-full bg-[#b7f36b]/[0.07] blur-3xl" />
        <div className="relative grid gap-8 xl:grid-cols-[1.3fr_0.7fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#b7f36b]/20 bg-[#b7f36b]/[0.07] px-3 py-1.5 text-[10px] font-medium tracking-[0.12em] text-[#c7fa8f]">
              <Activity size={13} /> PROYEK IOT · KELOMPOK 3
            </span>
            <h2 className="mt-5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              NOVEN<span className="text-[#b7f36b]">TRA</span>
            </h2>
            <p className="mt-2 text-sm font-medium text-[#dce5de]">
              Smart Home &amp; City Monitoring System
            </p>
            <p className="mt-5 max-w-3xl text-sm leading-7 text-[#aab5ad]">
              Noventra menggabungkan prototipe kawasan kota dengan sensor dan
              aktuator berbasis ESP32. Data suhu dan kelembapan, kondisi parkir,
              gerakan, intensitas cahaya, jarak, level air, serta getaran
              dikumpulkan untuk membantu pengguna memahami keadaan perangkat
              dan lingkungan. Informasi disajikan dalam dashboard web, sementara
              beberapa output dapat berjalan otomatis berdasarkan sensor atau
              dipilih melalui menu kontrol.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {["ESP32", "IoT Monitoring", "Sensor & Aktuator", "Dashboard Web"].map((item) => (
                <span key={item} className="rounded-full border border-white/[0.08] bg-black/10 px-3 py-1.5 text-[10px] text-[#bdc8c0]">
                  {item}
                </span>
              ))}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
            {[
              {
                title: "Pantau",
                detail: "DHT11, ultrasonik, PIR, IR parkir, LDR, sensor air, dan SW-420.",
                icon: Gauge,
              },
              {
                title: "Otomatiskan",
                detail: "Lampu jalan, palang servo, lampu lalu lintas, dan alarm merespons sistem sensor.",
                icon: Radio,
              },
              {
                title: "Kendalikan",
                detail: "Dashboard menyediakan status perangkat dan pilihan kontrol web untuk output terpilih.",
                icon: Lightbulb,
              },
            ].map(({ title, detail, icon: Icon }) => (
              <article key={title} className="dashboard-gallery-feature flex gap-3 rounded-2xl border border-white/[0.07] bg-[#0b110e]/55 p-4">
                <span className="dashboard-gallery-feature-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#b7f36b]/10 text-[#b7f36b]">
                  <Icon size={17} strokeWidth={2.4} />
                </span>
                <div>
                  <h3 className="text-xs font-semibold text-[#e5eee7]">{title}</h3>
                  <p className="mt-1 text-[10px] leading-5 text-[#95a198]">{detail}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.18em] text-[#9daa9f]">DOKUMENTASI</p>
            <h2 className="mt-1 text-xl font-semibold">Galeri prototipe proyek</h2>
            <p className="mt-1 text-xs leading-5 text-[#89968e]">
              Sembilan foto maket: jalur, persimpangan, lampu, parkir, dan detail kawasan.
            </p>
          </div>
          <span className="rounded-full border border-white/[0.08] px-3 py-1.5 text-[10px] text-[#aab5ad]">
            {projectImages.length} foto dokumentasi
          </span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
          {projectImages.map((item, index) => (
            <article
              key={item.image}
              className="group overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101714]/90 transition duration-300 hover:-translate-y-1 hover:border-[#b7f36b]/25 hover:shadow-[0_18px_48px_rgba(0,0,0,0.25)]"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-[#0b110e]">
                <Image
                  src={item.image}
                  alt={item.alt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                  className="object-cover transition duration-500 group-hover:scale-[1.04]"
                />
                <span className="absolute left-3 top-3 rounded-full border border-white/10 bg-[#090e0c]/75 px-2.5 py-1 text-[9px] font-medium tracking-[0.1em] text-[#dce5de] backdrop-blur">
                  FOTO {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <div className="p-4 sm:p-5">
                <h3 className="text-sm font-semibold text-[#e8f0ea]">{item.title}</h3>
                <p className="mt-2 text-xs leading-6 text-[#98a49d]">{item.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4">
          <p className="text-[10px] font-semibold tracking-[0.18em] text-[#9daa9f]">DI BALIK NOVENTRA</p>
          <h2 className="mt-1 text-xl font-semibold">Anggota Kelompok 3</h2>
          <p className="mt-1 text-xs leading-5 text-[#89968e]">
            Tim pengembang proyek IoT Noventra · Fakultas Teknik Informasi.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {teamMembers.map((member, index) => (
            <article
              key={member.name}
              className="group overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101714]/90 transition hover:border-[#b7f36b]/25"
            >
              <div className="relative aspect-[4/4.3] overflow-hidden bg-[#18221b]">
                <Image
                  src={member.image}
                  alt={member.alt}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 25vw"
                  className="object-cover transition duration-500 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#090e0c]/90 to-transparent" />
                <span className="absolute bottom-3 left-4 text-[9px] font-medium tracking-[0.16em] text-[#c7fa8f]">
                  NOVENTRA · 0{index + 1}
                </span>
              </div>
              <div className="p-4">
                <h3 className="text-sm font-semibold text-[#e8f0ea]">{member.name}</h3>
                <p className="mt-1 text-[10px] text-[#89968e]">Anggota Kelompok 3</p>
              </div>
            </article>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] px-5 py-4">
          <div>
            <p className="text-xs font-semibold text-[#dce5de]">NOVENTRA · Proyek IoT Kelompok 3</p>
            <p className="mt-1 text-[10px] text-[#89968e]">Fakultas Teknik Informasi</p>
          </div>
          <span className="rounded-full border border-[#b7f36b]/15 bg-[#b7f36b]/[0.05] px-3 py-1.5 text-[10px] text-[#c7fa8f]">
            Smart Home &amp; City
          </span>
        </div>
      </section>
    </div>
  );
}

function UserManagement({
  currentUserId,
  onUserUpdated,
}: {
  currentUserId: string;
  onUserUpdated: (user: ManagedUser) => void;
}) {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<SessionUser["role"]>("public");
  const [dialog, setDialog] = useState<UserDialogState | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadUsers = useCallback(async (): Promise<ManagedUser[]> => {
    const response = await fetch("/api/admin/users", { cache: "no-store" });
    const result: { users?: ManagedUser[]; error?: string } =
      await response.json();
    if (!response.ok || !result.users) {
      throw new Error(result.error || "Daftar pengguna tidak dapat dimuat.");
    }
    return result.users;
  }, []);

  useEffect(() => {
    let active = true;
    void loadUsers()
      .then((loadedUsers) => {
        if (active) setUsers(loadedUsers);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Daftar pengguna tidak dapat dimuat.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return users;
    return users.filter((user) =>
      [user.name, user.email, user.role].some((value) =>
        value.toLowerCase().includes(query),
      ),
    );
  }, [searchQuery, users]);
  const pageCount = Math.max(1, Math.ceil(filteredUsers.length / USER_PAGE_SIZE));
  const visiblePage = Math.min(currentPage, pageCount);
  const visibleUsers = filteredUsers.slice(
    (visiblePage - 1) * USER_PAGE_SIZE,
    visiblePage * USER_PAGE_SIZE,
  );
  const firstVisibleUser = filteredUsers.length
    ? (visiblePage - 1) * USER_PAGE_SIZE + 1
    : 0;
  const lastVisibleUser = Math.min(visiblePage * USER_PAGE_SIZE, filteredUsers.length);

  const updateUser = async (
    userId: string,
    updates: { name?: string; role?: SessionUser["role"] },
  ): Promise<boolean> => {
    setBusyUserId(userId);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: userId, ...updates }),
      });
      const result: { user?: ManagedUser; error?: string } =
        await response.json();
      if (!response.ok || !result.user) {
        throw new Error(result.error || "Akun pengguna tidak dapat diperbarui.");
      }
      const updatedUser = result.user;
      setCurrentPage(1);
      setUsers((current) =>
        current.map((user) => user.id === userId ? updatedUser : user),
      );
      if (updates.name !== undefined) {
        setName(updatedUser.name);
      }
      onUserUpdated(updatedUser);
      setNotice("Perubahan pengguna berhasil disimpan.");
      return true;
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Akun pengguna tidak dapat diperbarui.",
      );
      return false;
    } finally {
      setBusyUserId(null);
    }
  };

  const deleteUser = async (user: ManagedUser): Promise<boolean> => {
    setBusyUserId(user.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: user.id }),
      });
      const result: { error?: string } = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Akun pengguna tidak dapat dihapus.");
      }
      setUsers((current) => current.filter((item) => item.id !== user.id));
      setCurrentPage(1);
      setDialog(null);
      setNotice("Akun pengguna berhasil dihapus.");
      return true;
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Akun pengguna tidak dapat dihapus.",
      );
      return false;
    } finally {
      setBusyUserId(null);
    }
  };

  const openCreateDialog = () => {
    setName("");
    setEmail("");
    setPassword("");
    setRole("public");
    setError("");
    setNotice("");
    setDialog({ kind: "create" });
  };

  const openDuplicateDialog = (user: ManagedUser) => {
    setName(user.name);
    setEmail("");
    setPassword("");
    setRole(user.role);
    setError("");
    setNotice("");
    setDialog({ kind: "duplicate" });
  };

  const openEditDialog = (user: ManagedUser) => {
    setName(user.name);
    setEmail(user.email);
    setPassword("");
    setRole(user.role);
    setError("");
    setNotice("");
    setDialog({ kind: "edit", user });
  };

  const submitDialog = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!dialog || dialog.kind === "detail" || dialog.kind === "delete") return;

    setError("");
    setNotice("");
    if (dialog.kind === "edit") {
      const saved = await updateUser(dialog.user.id, { name: name.trim(), role });
      if (saved) setDialog(null);
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const result: { user?: ManagedUser; error?: string } =
        await response.json();
      if (!response.ok || !result.user) {
        throw new Error(result.error || "Akun pengguna tidak dapat dibuat.");
      }
      const createdUser = result.user;
      setCurrentPage(1);
      setUsers((current) => [createdUser, ...current]);
      setDialog(null);
      setNotice(
        dialog.kind === "duplicate"
          ? "Duplikat akun berhasil dibuat."
          : "Akun pengguna berhasil dibuat.",
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Akun pengguna tidak dapat dibuat.",
      );
    } finally {
      setSaving(false);
    }
  };

  const dialogTitle = !dialog
    ? ""
    : dialog.kind === "create"
      ? "Tambah pengguna"
      : dialog.kind === "duplicate"
        ? "Duplikat pengguna"
        : dialog.kind === "edit"
          ? "Edit pengguna"
          : dialog.kind === "delete"
            ? "Hapus pengguna"
            : "Detail pengguna";

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-white/[0.08] bg-[#101714]/90 p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Daftar pengguna</h2>
            <p className="mt-1 text-xs text-[#89968e]">
              Kelola akun, akses, dan informasi pengguna dashboard.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-white/[0.05] px-3 py-1.5 text-[10px] text-[#98a49d]">
              {users.length} akun
            </span>
            <button
              type="button"
              onClick={openCreateDialog}
              className="inline-flex items-center gap-2 rounded-lg bg-[#b7f36b] px-3 py-2 text-[11px] font-semibold text-[#17200f] transition hover:bg-[#c7fa8a]"
            >
              <Plus size={14} /> Tambah pengguna
            </button>
          </div>
        </div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <label className="dashboard-user-search flex min-w-0 flex-1 items-center gap-2.5 rounded-xl border px-3.5 py-2.5 sm:max-w-md">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari nama, email, atau role..."
              aria-label="Cari pengguna berdasarkan nama, email, atau role"
              className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-[#89968e]"
            />
          </label>
          <span className="text-[11px] text-[#89968e]" aria-live="polite">
            {filteredUsers.length} hasil
          </span>
        </div>
        {error && !dialog && <p role="alert" className="mb-4 text-xs text-[#f3b58a]">{error}</p>}
        {notice && <p role="status" className="mb-4 text-xs text-[#638d3c]">{notice}</p>}
        {loading ? (
          <div className="flex items-center gap-2 py-8 text-xs text-[#89968e]">
            <LoaderCircle size={15} className="animate-spin" /> Memuat pengguna...
          </div>
        ) : users.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#89968e]">
            Belum ada akun pengguna.
          </p>
        ) : filteredUsers.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#89968e]">
            Tidak ada pengguna yang cocok dengan pencarian.
          </p>
        ) : (
          <div>
            <div className="overflow-x-auto">
              <table className="dashboard-user-table w-full min-w-[760px] border-collapse text-left text-xs">
                <thead>
                  <tr>
                    <th>Pengguna</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Dibuat</th>
                    <th className="text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleUsers.map((user) => {
                    const isBusy = busyUserId === user.id;
                    const isCurrentUser = user.id === currentUserId;
                    return (
                      <tr key={user.id}>
                        <td>
                          <div className="flex items-center gap-2.5">
                            <span className="dashboard-user-avatar flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold">
                              {getInitials(user.name)}
                            </span>
                            <span className="max-w-48 truncate font-medium">{user.name}</span>
                          </div>
                        </td>
                        <td className="text-[#89968e]">{user.email}</td>
                        <td>
                          <span className={`dashboard-user-role rounded-full px-2 py-1 text-[10px] font-medium ${user.role === "admin" ? "is-admin" : ""}`}>
                            {user.role === "admin" ? "Admin" : "Public"}
                          </span>
                        </td>
                        <td className="text-[#89968e]">
                          {new Date(user.createdAt).toLocaleDateString("id-ID")}
                        </td>
                        <td>
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openDuplicateDialog(user)}
                              disabled={isBusy}
                              className="dashboard-user-action dashboard-user-action-duplicate"
                              title={`Duplikat akun ${user.name}`}
                            >
                              <Copy size={12} /> Duplikat
                            </button>
                            <button
                              type="button"
                              onClick={() => setDialog({ kind: "detail", user })}
                              disabled={isBusy}
                              className="dashboard-user-action dashboard-user-action-detail"
                              title={`Detail akun ${user.name}`}
                            >
                              <Eye size={12} /> Detail
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditDialog(user)}
                              disabled={isBusy}
                              className="dashboard-user-action dashboard-user-action-edit"
                              title={`Edit akun ${user.name}`}
                            >
                              <Pencil size={12} /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setError("");
                                setDialog({ kind: "delete", user });
                              }}
                              disabled={isBusy || isCurrentUser}
                              className="dashboard-user-action dashboard-user-action-delete"
                              title={isCurrentUser ? "Akun yang sedang digunakan tidak dapat dihapus" : `Hapus akun ${user.name}`}
                            >
                              {isBusy ? <LoaderCircle size={12} className="animate-spin" /> : <Trash2 size={12} />}
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {pageCount > 1 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-[11px] text-[#89968e]" aria-live="polite">
                  Menampilkan {firstVisibleUser}–{lastVisibleUser} dari {filteredUsers.length} pengguna
                </p>
                <nav className="flex items-center gap-2" aria-label="Paginasi daftar pengguna">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                    disabled={visiblePage === 1}
                    className="dashboard-user-page-button inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-[11px] font-medium transition disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={14} /> Sebelumnya
                  </button>
                  <span className="min-w-20 text-center text-[11px] text-[#aab5ad]">
                    {visiblePage} / {pageCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))}
                    disabled={visiblePage === pageCount}
                    className="dashboard-user-page-button inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-[11px] font-medium transition disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Berikutnya <ChevronRight size={14} />
                  </button>
                </nav>
              </div>
            )}
          </div>
        )}
      </section>
      {dialog && (
        <div
          className="user-dialog-backdrop fixed inset-0 z-[80] grid place-items-center px-4 py-6"
          onClick={(event) => {
            if (event.target === event.currentTarget && !saving && !busyUserId) {
              setDialog(null);
              setError("");
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !saving && !busyUserId) {
              setDialog(null);
              setError("");
            }
          }}
        >
          <section
            className="user-dialog-card relative w-full max-w-[520px] overflow-hidden rounded-2xl"
            role={dialog.kind === "delete" ? "alertdialog" : "dialog"}
            aria-modal="true"
            aria-labelledby="user-dialog-title"
            aria-describedby={dialog.kind === "delete" ? "user-delete-description" : undefined}
          >
            <div className="user-dialog-divider flex items-start justify-between gap-4 border-b px-5 py-4 sm:px-6">
              <div>
                <h2 id="user-dialog-title" className="text-sm font-semibold">{dialogTitle}</h2>
                <p className="user-dialog-muted mt-1 text-[11px]">
                  {dialog.kind === "create"
                    ? "Buat akun dashboard dan tentukan akses awalnya."
                    : dialog.kind === "duplicate"
                      ? "Masukkan email dan password baru untuk membuat salinan akun."
                      : dialog.kind === "edit"
                        ? "Perbarui nama lengkap atau role pengguna."
                        : dialog.kind === "delete"
                          ? "Akun ini akan dihapus dan tidak dapat digunakan untuk login."
                          : "Informasi akun pengguna dashboard."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDialog(null);
                  setError("");
                }}
                disabled={saving || Boolean(busyUserId)}
                className="user-dialog-close flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition disabled:opacity-50"
                aria-label="Tutup"
                autoFocus
              >
                <X size={15} />
              </button>
            </div>
            {dialog.kind === "detail" ? (
              <div className="space-y-4 px-5 py-5 sm:px-6">
                <div className="flex items-center gap-3">
                  <span className="dashboard-user-avatar flex h-12 w-12 items-center justify-center rounded-full text-sm font-semibold">
                    {getInitials(dialog.user.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{dialog.user.name}</p>
                    <p className="user-dialog-muted truncate text-xs">{dialog.user.email}</p>
                  </div>
                </div>
                <dl className="user-dialog-details grid gap-3 rounded-xl border p-4 sm:grid-cols-2">
                  <div>
                    <dt className="user-dialog-muted text-[10px]">Role</dt>
                    <dd className="mt-1 text-xs font-medium">{dialog.user.role === "admin" ? "Admin" : "Public"}</dd>
                  </div>
                  <div>
                    <dt className="user-dialog-muted text-[10px]">Tanggal dibuat</dt>
                    <dd className="mt-1 text-xs font-medium">
                      {new Date(dialog.user.createdAt).toLocaleString("id-ID")}
                    </dd>
                  </div>
                </dl>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setDialog(null)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#b7f36b] px-4 py-2 text-[11px] font-semibold text-[#17200f] hover:bg-[#c7fa8a]"
                  >
                    <X size={13} /> Tutup
                  </button>
                </div>
              </div>
            ) : dialog.kind === "delete" ? (
              <div className="px-5 py-5 sm:px-6">
                <p id="user-delete-description" className="text-xs leading-5">
                  Hapus akun <strong>{dialog.user.name}</strong> ({dialog.user.email})?
                </p>
                {error && <p role="alert" className="mt-3 text-xs text-[#f3b58a]">{error}</p>}
                <div className="mt-5 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDialog(null);
                      setError("");
                    }}
                    disabled={Boolean(busyUserId)}
                    className="user-dialog-secondary inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[11px] font-medium"
                  >
                    <X size={13} /> Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteUser(dialog.user)}
                    disabled={Boolean(busyUserId)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#e54848] px-3 py-2 text-[11px] font-semibold text-white disabled:opacity-60"
                  >
                    {busyUserId ? <LoaderCircle size={13} className="animate-spin" /> : <Trash2 size={13} />}
                    Hapus akun
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={submitDialog} className="space-y-4 px-5 py-5 sm:px-6">
                <label className="block text-xs">
                  Nama lengkap
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className="user-dialog-input mt-2 w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-[#9bcc5b]"
                    autoFocus={dialog.kind !== "edit"}
                  />
                </label>
                {dialog.kind === "edit" ? (
                  <label className="block text-xs">
                    Email
                    <input
                      value={email}
                      readOnly
                      className="user-dialog-input mt-2 w-full rounded-lg border px-3 py-2.5 text-sm opacity-70 outline-none"
                    />
                  </label>
                ) : (
                  <label className="block text-xs">
                    Email
                    <input
                      type="email"
                      required
                      maxLength={254}
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="user-dialog-input mt-2 w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-[#9bcc5b]"
                      autoComplete="email"
                    />
                  </label>
                )}
                {dialog.kind !== "edit" && (
                  <label className="block text-xs">
                    Password awal
                    <input
                      type="password"
                      required
                      minLength={8}
                      maxLength={256}
                      autoComplete="new-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="user-dialog-input mt-2 w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-[#9bcc5b]"
                    />
                  </label>
                )}
                <label className="block text-xs">
                  Role
                  <select
                    value={role}
                    disabled={dialog.kind === "edit" && dialog.user.id === currentUserId}
                    onChange={(event) => {
                      if (event.target.value === "admin" || event.target.value === "public") {
                        setRole(event.target.value);
                      }
                    }}
                    className="user-dialog-input mt-2 w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-[#9bcc5b] disabled:opacity-60"
                  >
                    <option value="public">Public</option>
                    <option value="admin">Admin</option>
                  </select>
                </label>
                {error && <p role="alert" className="text-xs text-[#f3b58a]">{error}</p>}
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setDialog(null);
                      setError("");
                    }}
                    disabled={saving || Boolean(busyUserId)}
                    className="user-dialog-secondary inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[11px] font-medium"
                  >
                    <X size={13} /> Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving || Boolean(busyUserId)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#b7f36b] px-3 py-2 text-[11px] font-semibold text-[#17200f] hover:bg-[#c7fa8a] disabled:cursor-wait disabled:opacity-60"
                  >
                    {saving || busyUserId ? <LoaderCircle size={13} className="animate-spin" /> : <Check size={13} />}
                    {dialog.kind === "edit" ? "Simpan perubahan" : "Buat pengguna"}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

async function fetchContactInbox() {
  const response = await fetch("/api/contact", { cache: "no-store" });
  const result: {
    messages?: ContactMessage[];
    unreadCount?: number;
    error?: string;
  } = await response.json();
  if (
    !response.ok ||
    !Array.isArray(result.messages) ||
    typeof result.unreadCount !== "number"
  ) {
    throw new Error(result.error || "Pesan kontak tidak dapat dimuat.");
  }
  return { messages: result.messages, unreadCount: result.unreadCount };
}

function ContactInbox() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadMessages = useCallback(async () => {
    try {
      const result = await fetchContactInbox();
      setError("");
      setMessages(result.messages);
      setUnreadCount(result.unreadCount);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Pesan kontak tidak dapat dimuat.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const loadInitialMessages = async () => {
      try {
        const result = await fetchContactInbox();
        if (active) {
          setMessages(result.messages);
          setUnreadCount(result.unreadCount);
        }
      } catch (cause) {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Pesan kontak tidak dapat dimuat.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadInitialMessages();
    return () => {
      active = false;
    };
  }, []);

  const updateReadStatus = async (id?: string) => {
    setActionId(id ?? "all");
    setError("");
    try {
      const response = await fetch("/api/contact", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(id ? { id } : { all: true }),
      });
      const result: { error?: string } = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Status pesan kontak gagal diperbarui.");
      }
      await loadMessages();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Status pesan kontak gagal diperbarui.");
    } finally {
      setActionId(null);
    }
  };

  return (
    <section className="dashboard-contact-inbox rounded-2xl border p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Pesan dari formulir Contact</h2>
          <p className="dashboard-contact-muted mt-1 text-xs">
            {unreadCount} pesan belum dibaca · Maksimal 100 pesan terbaru
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadMessages();
            }}
            disabled={loading}
            className="dashboard-contact-secondary inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Perbarui
          </button>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void updateReadStatus()}
              disabled={actionId !== null}
              className="dashboard-contact-primary inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition disabled:opacity-50"
            >
              <CheckCheck size={14} />
              Tandai semua dibaca
            </button>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-[#f5a76e]/25 bg-[#f5a76e]/[0.08] px-4 py-3 text-xs text-[#99421f]">
          {error}
        </p>
      )}

      {loading && messages.length === 0 ? (
        <div className="dashboard-contact-empty flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-4 text-center">
          <LoaderCircle size={22} className="animate-spin text-[#6b9d3e]" />
          <p className="text-xs">Memuat pesan kontak...</p>
        </div>
      ) : messages.length === 0 ? (
        <div className="dashboard-contact-empty flex min-h-56 flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-4 text-center">
          <span className="dashboard-icon-badge dashboard-icon-badge-green flex h-12 w-12 items-center justify-center rounded-2xl">
            <Mail size={21} strokeWidth={2.4} />
          </span>
          <p className="text-sm font-semibold">Belum ada pesan kontak</p>
          <p className="dashboard-contact-muted max-w-sm text-xs leading-5">
            Pesan yang dikirim melalui formulir landing page akan tampil di sini.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((message) => (
            <article
              key={message.id}
              className={`dashboard-contact-message rounded-xl border p-4 sm:p-5 ${message.isRead ? "is-read" : ""}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className={`dashboard-icon-badge flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${message.isRead ? "dashboard-icon-badge-blue" : "dashboard-icon-badge-green"}`}>
                    <Mail size={18} strokeWidth={2.4} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold">{message.subject}</h3>
                      {!message.isRead && <span className="h-2 w-2 rounded-full bg-[#6b9d3e]" title="Belum dibaca" />}
                    </div>
                    <p className="dashboard-contact-muted mt-1 text-xs">
                      {message.name} · <a className="dashboard-contact-email" href={`mailto:${message.email}`}>{message.email}</a>
                    </p>
                    <p className="dashboard-contact-muted mt-1 flex items-center gap-1.5 text-[10px]">
                      <Clock3 size={12} />
                      {new Date(message.createdAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}
                    </p>
                  </div>
                </div>
                <span className="dashboard-contact-category rounded-full px-2.5 py-1 text-[10px] font-medium">
                  {contactCategoryLabels[message.category]}
                </span>
              </div>
              <p className="dashboard-contact-body mt-4 whitespace-pre-wrap text-xs leading-6">{message.message}</p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <a
                  href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`}
                  className="dashboard-contact-email inline-flex items-center gap-2 text-xs font-semibold"
                >
                  Balas melalui email <ArrowRight size={14} />
                </a>
                {!message.isRead && (
                  <button
                    type="button"
                    onClick={() => void updateReadStatus(message.id)}
                    disabled={actionId !== null}
                    className="dashboard-contact-secondary rounded-lg border px-3 py-2 text-xs font-medium transition disabled:opacity-50"
                  >
                    <Check size={13} />
                    Tandai dibaca
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function PageArtwork({ page, user }: { page: Page; user: SessionUser }) {
  const artwork = pageArtwork[page];
  const hour = new Date().getHours();
  const greeting = hour < 11 ? "pagi" : hour < 15 ? "siang" : hour < 18 ? "sore" : "malam";
  const Icon = artwork.icon;

  return (
    <article className="dashboard-page-artwork relative mb-6 flex min-h-[164px] items-center justify-between gap-5 overflow-hidden rounded-2xl border p-5 sm:min-h-[176px] sm:px-7">
      <div className="dashboard-page-artwork-texture pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative z-[1] min-w-0 max-w-2xl">
        <p className="dashboard-page-artwork-brand inline-flex items-center gap-2 rounded-full border px-2.5 py-1.5 text-[9px] font-semibold tracking-[0.17em] sm:text-[10px]">
          <span className="dashboard-page-artwork-brand-dot h-1.5 w-1.5 shrink-0 rounded-full" aria-hidden="true" />
          SMART HOME &amp; CITY
        </p>
        <p className="dashboard-page-artwork-kicker mt-3 text-[9px] font-semibold tracking-[0.16em] sm:text-[10px]">
          {artwork.kicker}
        </p>
        <h2 className="dashboard-page-artwork-title mt-1.5 break-words text-xl font-semibold tracking-tight sm:text-2xl">
          Selamat {greeting}, {user.name}
        </h2>
        <p className="dashboard-page-artwork-description mt-1.5 max-w-xl text-xs leading-5 sm:text-sm">
          {artwork.description}
        </p>
      </div>
      <span className="dashboard-page-artwork-icon relative z-[1] hidden h-[4.5rem] w-[4.5rem] shrink-0 items-center justify-center rounded-2xl sm:flex">
        <Icon size={34} strokeWidth={2.1} />
      </span>
    </article>
  );
}

function OverrideControl({
  value,
  disabled,
  onChange,
}: {
  value: boolean | null;
  disabled: boolean;
  onChange: (value: boolean | null) => void;
}) {
  const options: Array<{ label: string; value: boolean | null; icon: typeof RefreshCw }> = [
    { label: "Otomatis", value: null, icon: RefreshCw },
    { label: "Web ON", value: true, icon: Power },
    { label: "Web OFF", value: false, icon: PowerOff },
  ];

  return (
    <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-3" role="group" aria-label="Mode kontrol perangkat">
      {options.map((option) => (
        <button
          key={option.label}
          type="button"
          disabled={disabled}
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
          className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-[11px] font-medium transition disabled:cursor-wait disabled:opacity-60 ${
            value === option.value
              ? "border-[#b7f36b] bg-[#b7f36b] text-[#17200f]"
              : "border-white/[0.07] bg-white/[0.02] text-[#98a49d] hover:bg-white/[0.06]"
          }`}
        >
          <option.icon size={13} />
          {option.label}
        </button>
      ))}
    </div>
  );
}

type PumpFormDraft = {
  scheduleEnabled: boolean;
  scheduleTime: string;
  durationSeconds: string;
  minWaterLevelCm: string;
};

function PumpControl({
  settings,
  pumpOn,
  waterLevelCm,
  lowWaterAlert,
  wateringStatus,
  disabled,
  onSave,
}: {
  settings: PumpSettings;
  pumpOn?: boolean;
  waterLevelCm?: number;
  lowWaterAlert?: boolean;
  wateringStatus?: string;
  disabled: boolean;
  onSave: (settings: PumpSettings) => void;
}) {
  const [draft, setDraft] = useState<PumpFormDraft>(() => ({
    scheduleEnabled: settings.scheduleEnabled,
    scheduleTime: settings.scheduleTime,
    durationSeconds: String(settings.durationSeconds),
    minWaterLevelCm: String(settings.minWaterLevelCm),
  }));

  const buildScheduleSettings = (): PumpSettings | null => {
    const nextSettings = {
      scheduleEnabled: draft.scheduleEnabled,
      scheduleTime: draft.scheduleTime,
      durationSeconds: Number(draft.durationSeconds),
      minWaterLevelCm: Number(draft.minWaterLevelCm),
    };
    return isPumpSettings(nextSettings) ? nextSettings : null;
  };

  const saveSchedule = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextSettings = buildScheduleSettings();
    if (nextSettings) onSave(nextSettings);
  };

  const statusLabel =
    wateringStatus === "watering"
      ? "Pompa sedang menyiram"
      : wateringStatus === "done"
        ? "Penyiraman terjadwal selesai"
        : wateringStatus === "skipped_low_water"
          ? "Jadwal dilewati · air belum cukup"
          : settings.scheduleEnabled
            ? `Menunggu jadwal ${settings.scheduleTime} WIB`
            : "Jadwal otomatis dinonaktifkan";

  return (
    <article className="rounded-2xl border border-white/[0.08] bg-[#101714]/90 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="dashboard-icon-badge dashboard-icon-badge-blue flex h-11 w-11 items-center justify-center rounded-xl">
            <Droplets size={21} strokeWidth={2.4} />
          </span>
          <div>
            <h2 className="text-sm font-semibold">Pompa air</h2>
            <p className="mt-1 text-[11px] text-[#89968e]">Relay · GPIO32</p>
          </div>
        </div>
        <StatusPill
          active={pumpOn === true}
          onText="MENYALA"
          offText={pumpOn === false ? "MATI" : "MENUNGGU"}
        />
      </div>

      <div className="my-5 rounded-xl border border-white/[0.06] bg-[#0b100d] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">{statusLabel}</p>
            <p className="mt-1 text-[11px] text-[#87948b]">
              Tinggi air {waterLevelCm === undefined ? "--" : `${waterLevelCm.toFixed(2)} cm`}
              {lowWaterAlert ? " · di bawah ambang jadwal" : ""}
            </p>
          </div>
          <span className="text-[10px] font-medium uppercase tracking-wide text-[#aab5ad]">
            {settings.scheduleEnabled ? "Mode jadwal" : "Jadwal nonaktif"}
          </span>
        </div>
      </div>

      <form onSubmit={saveSchedule} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs text-[#c3cdc6]">
            Waktu penyiraman · WIB
            <input
              type="time"
              required
              value={draft.scheduleTime}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  scheduleTime: event.target.value,
                }))
              }
              className="mt-2 w-full rounded-lg border border-white/[0.1] bg-[#0b100d] px-3 py-2.5 text-sm text-[#eef4ef] outline-none focus:border-[#b7f36b]"
            />
          </label>
          <label className="text-xs text-[#c3cdc6]">
            Durasi pompa · detik
            <input
              type="number"
              required
              min={1}
              max={3600}
              step={1}
              value={draft.durationSeconds}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  durationSeconds: event.target.value,
                }))
              }
              className="mt-2 w-full rounded-lg border border-white/[0.1] bg-[#0b100d] px-3 py-2.5 text-sm text-[#eef4ef] outline-none focus:border-[#b7f36b]"
            />
          </label>
          <label className="text-xs text-[#c3cdc6] sm:col-span-2">
            Ambang ketinggian air · cm
            <input
              type="number"
              required
              min={0}
              max={5}
              step={0.1}
              value={draft.minWaterLevelCm}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  minWaterLevelCm: event.target.value,
                }))
              }
              className="mt-2 w-full rounded-lg border border-white/[0.1] bg-[#0b100d] px-3 py-2.5 text-sm text-[#eef4ef] outline-none focus:border-[#b7f36b]"
            />
            <span className="mt-1 block text-[10px] text-[#7f8c83]">
              Pompa otomatis hanya menyala jika tinggi air mencapai atau melebihi nilai ini (0–5 cm).
            </span>
          </label>
        </div>

        <label className="flex items-center gap-2 text-xs text-[#c3cdc6]">
          <input
            type="checkbox"
            checked={draft.scheduleEnabled}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                scheduleEnabled: event.target.checked,
              }))
            }
            className="h-4 w-4 accent-[#b7f36b]"
          />
          Aktifkan jadwal harian
        </label>

        <button
          type="submit"
          disabled={disabled}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#b7f36b] px-4 py-3 text-xs font-semibold text-[#17200f] transition hover:bg-[#c7fa8a] disabled:cursor-wait disabled:opacity-60"
        >
          {disabled ? <LoaderCircle size={15} className="animate-spin" /> : <Clock3 size={15} />}
          {draft.scheduleEnabled ? "Simpan & aktifkan jadwal" : "Simpan & nonaktifkan jadwal"}
        </button>
      </form>
    </article>
  );
}

const formatTime = (date: string) =>
  new Date(date).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

function MetricCard({
  label,
  value,
  unit,
  icon: Icon,
  detail,
  iconTone = "green",
}: {
  label: string;
  value: string;
  unit: string;
  icon: typeof Thermometer;
  detail: string;
  iconTone?: DashboardIconTone;
}) {
  return (
    <article className={`dashboard-metric-card dashboard-metric-card-${iconTone} rounded-2xl border p-5 transition hover:-translate-y-0.5`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="dashboard-metric-label text-sm">{label}</p>
          <div className="mt-4 flex items-baseline gap-1.5">
            <span className="dashboard-metric-value text-3xl font-semibold tracking-tight">{value}</span>
            <span className="dashboard-metric-unit text-sm">{unit}</span>
          </div>
        </div>
        <span className={`dashboard-icon-badge dashboard-icon-badge-${iconTone} flex h-10 w-10 items-center justify-center rounded-xl`}>
          <Icon size={20} strokeWidth={2.35} />
        </span>
      </div>
      <p className="dashboard-metric-detail mt-4 border-t pt-3 text-xs">{detail}</p>
    </article>
  );
}

function StatusPill({ active, onText, offText }: { active: boolean; onText: string; offText: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
        active ? "bg-[#b7f36b] text-[#17200f]" : "bg-white/[0.06] text-[#98a49d]"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-[#b7f36b]" : "bg-[#6c7770]"}`} />
      {active ? onText : offText}
    </span>
  );
}

export default function Home() {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === "undefined") return "light";
    return window.localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
  });
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [page, setPage] = useState<Page>("dashboard");
  const [readings, setReadings] = useState<Reading[]>([]);
  const [deviceCommands, setDeviceCommands] = useState<DeviceCommands>({
    rgbLedOn: false,
    streetLightOverride: null,
    temperatureServoOverride: null,
    pump: DEFAULT_PUMP_SETTINGS,
    updatedAt: null,
  });
  const [loadingCommand, setLoadingCommand] = useState(false);
  const [online, setOnline] = useState(false);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [selectedMessage, setSelectedMessage] = useState<InboxMessage | null>(null);
  const [readingMessageId, setReadingMessageId] = useState<string | null>(null);
  const [chatEntries, setChatEntries] = useState<ChatEntry[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakingEntryIndex, setSpeakingEntryIndex] = useState<number | null>(null);
  const [autoSpeakAnswers, setAutoSpeakAnswers] = useState(true);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const recognitionBaseTextRef = useRef("");
  const recognitionTranscriptRef = useRef("");
  const autoSendTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [showLanding, setShowLanding] = useState(false);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [welcomeUser, setWelcomeUser] = useState<SessionUser | null>(null);
  const [welcomeCountdown, setWelcomeCountdown] = useState(6);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const dashboardLoadingTimerRef = useRef<number | null>(null);
  const enteringDashboard = true;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const previousOverflow = document.body.style.overflow;
    const desktopViewport = window.matchMedia("(min-width: 64rem)");
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setMobileMenuOpen(false);
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    desktopViewport.addEventListener("change", closeOnDesktop);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
      desktopViewport.removeEventListener("change", closeOnDesktop);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!profileMenuOpen) return;

    const closeOnPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && !profileMenuRef.current?.contains(target)) {
        setProfileMenuOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setProfileMenuOpen(false);
    };

    document.addEventListener("pointerdown", closeOnPointerDown);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnPointerDown);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [profileMenuOpen]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowSplash(false);
      setShowLanding(true);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!welcomeUser) return;

    const closeTimer = window.setTimeout(() => setWelcomeUser(null), 6000);
    const countdownTimer = window.setInterval(
      () => setWelcomeCountdown((remaining) => Math.max(0, remaining - 1)),
      1000,
    );
    return () => {
      window.clearTimeout(closeTimer);
      window.clearInterval(countdownTimer);
    };
  }, [welcomeUser]);

  useEffect(() => {
    let active = true;
    const checkSession = async () => {
      try {
        const response = await fetch("/api/auth/me", { cache: "no-store" });
        if (response.status === 401) return;
        const result: { user?: SessionUser; error?: string } = await response.json();
        if (!response.ok || !result.user) {
          throw new Error(result.error || "Sesi login tidak dapat diperiksa.");
        }
        if (
          result.user.role !== "admin" &&
          result.user.role !== "public"
        ) {
          throw new Error("Role akun tidak valid.");
        }
        if (active) setCurrentUser(result.user);
      } catch (cause) {
        if (active) {
          setAuthError(
            cause instanceof Error
              ? cause.message
              : "Sesi login tidak dapat diperiksa.",
          );
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    };
    void checkSession();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
      if (autoSendTimerRef.current) {
        clearTimeout(autoSendTimerRef.current);
      }
      if (dashboardLoadingTimerRef.current) {
        window.clearTimeout(dashboardLoadingTimerRef.current);
      }
    };
  }, []);

  const refresh = useCallback(async () => {
    try {
      const [readingsResponse, commandResponse, messagesResponse] = await Promise.all([
        fetch("/api/readings?limit=50", { cache: "no-store" }),
        fetch("/api/commands", { cache: "no-store" }),
        fetch("/api/messages", { cache: "no-store" }),
      ]);
      if (
        readingsResponse.status === 401 ||
        messagesResponse.status === 401
      ) {
        setCurrentUser(null);
        setOnline(false);
        setAuthError("Sesi login berakhir. Silakan masuk kembali.");
        return;
      }
      if (!readingsResponse.ok || !commandResponse.ok || !messagesResponse.ok) {
        throw new Error("Tidak dapat terhubung ke API atau MongoDB.");
      }
      const readingsData: { readings: Reading[] } = await readingsResponse.json();
      const commandData: DeviceCommands = await commandResponse.json();
      const messagesData: { messages: InboxMessage[]; unreadCount: number } =
        await messagesResponse.json();
      setReadings(readingsData.readings);
      setDeviceCommands(commandData);
      setMessages(messagesData.messages);
      setUnreadCount(messagesData.unreadCount);
      const latestReading = readingsData.readings[0];
      const latestReadingAge = latestReading
        ? Date.now() - new Date(latestReading.recordedAt).getTime()
        : Number.POSITIVE_INFINITY;
      setOnline(
        Number.isFinite(latestReadingAge) &&
          latestReadingAge >= 0 &&
          latestReadingAge <= DEVICE_ONLINE_TIMEOUT_MS,
      );
      setError("");
    } catch (cause) {
      setOnline(false);
      setError(cause instanceof Error ? cause.message : "Terjadi kesalahan koneksi.");
    }
  }, []);

  useEffect(() => {
    if (authLoading || !currentUser) return;

    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      await refresh();
      if (active) timer = setTimeout(poll, 1500);
    };
    void poll();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [refresh, authLoading, currentUser]);

  const latest = readings[0];
  const temperatureServoOpen =
    latest?.temperatureServoOpen ??
    (deviceCommands.temperatureServoOverride ??
      (latest?.temperatureC != null && latest.temperatureC > 28));
  const chartData = useMemo(
    () =>
      [...readings]
        .reverse()
        .map((reading) => ({
          time: formatTime(reading.recordedAt),
          suhu: reading.temperatureC,
          kelembapan: reading.humidityPercent,
        })),
    [readings],
  );

  const persistDeviceCommands = async (updates: Partial<DeviceCommands>) => {
    const response = await fetch("/api/commands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    const result: DeviceCommands & { error?: string } = await response.json();
    if (!response.ok) {
      throw new Error(result.error || "Perintah perangkat gagal dikirim.");
    }
    setDeviceCommands(result);
    setError("");
  };

  const updateDeviceCommands = async (updates: Partial<DeviceCommands>) => {
    setLoadingCommand(true);
    try {
      await persistDeviceCommands(updates);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal mengirim perintah.");
    } finally {
      setLoadingCommand(false);
    }
  };

  const rgbLedOn = deviceCommands.rgbLedOn;

  const markMessageRead = async (messageId: string) => {
    setReadingMessageId(messageId);
    setError("");
    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [messageId] }),
      });
      if (!response.ok) throw new Error("Status pesan gagal diperbarui.");
      const result: { unreadCount: number } = await response.json();
      setMessages((current) =>
        current.map((message) =>
          message._id === messageId ? { ...message, isRead: true } : message,
        ),
      );
      setSelectedMessage((current) =>
        current?._id === messageId ? { ...current, isRead: true } : current,
      );
      setUnreadCount(result.unreadCount);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal memperbarui pesan.");
    } finally {
      setReadingMessageId(null);
    }
  };

  const markAllMessagesRead = async () => {
    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true }),
      });
      if (!response.ok) throw new Error("Pesan gagal ditandai sudah dibaca.");
      const result: { unreadCount: number } = await response.json();
      setMessages((current) => current.map((message) => ({ ...message, isRead: true })));
      setUnreadCount(result.unreadCount);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal memperbarui pesan.");
    }
  };

  const speakAssistantText = (content: string, entryIndex: number | null = null) => {
    if (!("speechSynthesis" in window)) {
      setError("Text-to-speech tidak didukung oleh browser ini.");
      return;
    }

    const plainText = content
      .replace(/[*_`>#]/g, "")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
    if (!plainText) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(plainText);
    utterance.lang = "id-ID";
    utterance.rate = 1;
    utterance.pitch = 1;

    const indonesianVoice = window.speechSynthesis
      .getVoices()
      .find((voice) => voice.lang.toLowerCase().startsWith("id"));
    if (indonesianVoice) utterance.voice = indonesianVoice;

    utterance.onend = () => setSpeakingEntryIndex(null);
    utterance.onerror = () => setSpeakingEntryIndex(null);
    setSpeakingEntryIndex(entryIndex);
    window.speechSynthesis.speak(utterance);
  };

  const appendAssistantMessage = (content: string) => {
    setChatEntries((current) =>
      [
        ...current,
        { role: "assistant" as const, content },
      ].slice(-60),
    );
    if (autoSpeakAnswers) {
      speakAssistantText(content);
    }
  };

  const toggleSpeechRecognition = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const speechWindow = window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const Recognition =
      speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;

    if (!Recognition) {
      setError("Speech-to-text tidak didukung oleh browser ini. Gunakan Chrome atau Edge.");
      return;
    }

    const recognition = new Recognition();
    recognition.lang = "id-ID";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onstart = () => {
      recognitionBaseTextRef.current = chatInput;
      recognitionTranscriptRef.current = "";
      setIsListening(true);
    };
    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.isFinal) finalText += result[0].transcript;
        else interimText += result[0].transcript;
      }
      const transcript = `${finalText}${interimText}`.trim();
      const base = recognitionBaseTextRef.current.trim();
      const recognizedText =
        base && transcript ? `${base} ${transcript}` : base || transcript;
      recognitionTranscriptRef.current = recognizedText;
      setChatInput(recognizedText);

      if (autoSendTimerRef.current) {
        clearTimeout(autoSendTimerRef.current);
      }
      autoSendTimerRef.current = setTimeout(() => {
        const message = recognitionTranscriptRef.current.trim();
        recognitionTranscriptRef.current = "";
        if (message) {
          void sendChatMessageText(message);
        }
      }, 1200);
    };
    recognition.onend = () => {
      setIsListening(false);
      if (autoSendTimerRef.current) {
        clearTimeout(autoSendTimerRef.current);
        autoSendTimerRef.current = null;
      }
      const message = recognitionTranscriptRef.current.trim();
      recognitionTranscriptRef.current = "";
      if (message) {
        void sendChatMessageText(message);
      }
    };
    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error !== "aborted") {
        setError("Speech-to-text gagal mengenali suara. Periksa izin mikrofon.");
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setIsListening(false);
      setError("Speech-to-text tidak dapat dimulai.");
    }
  };

  const toggleAssistantSpeech = (entryIndex: number, content: string) => {
    if (speakingEntryIndex === entryIndex) {
      window.speechSynthesis.cancel();
      setSpeakingEntryIndex(null);
      return;
    }
    speakAssistantText(content, entryIndex);
  };

  const sendChatMessageText = async (rawMessage: string) => {
    const message = rawMessage.trim();
    if (!message || chatLoading) return;

    const history: ChatEntry[] = chatEntries
      .filter((entry) => !entry.transient)
      .slice(-8)
      .map((entry) => ({
        role: entry.role,
        content: entry.content.slice(0, 1200),
      }));
    setChatEntries((current) =>
      [...current, { role: "user" as const, content: message }].slice(-60),
    );
    setChatInput("");
    setChatLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history }),
      });
      const result: {
        answer?: string;
        error?: string;
        routeAction?: ChatRouteAction;
      } = await response.json();
      const answer = result.answer;
      if (!response.ok || !answer) {
        throw new Error(result.error || "AI gagal menjawab.");
      }

      const routeAction = result.routeAction;
      appendAssistantMessage(answer);

      if (
        routeAction?.type === "set-rgb-led" ||
        routeAction?.type === "set-street-light"
      ) {
        await new Promise<void>((resolve) => {
          window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => resolve());
          });
        });
        const command =
          routeAction.type === "set-rgb-led"
            ? { rgbLedOn: routeAction.on }
            : { streetLightOverride: routeAction.on };
        try {
          await persistDeviceCommands(command);
          const target =
            routeAction.type === "set-rgb-led" ? "lampu RGB/LED" : "lampu jalan";
          appendAssistantMessage(
            `Perintah Web ${routeAction.on ? "ON" : "OFF"} untuk ${target} sudah tersimpan. ESP32 akan mengambilnya saat polling berikutnya.`,
          );
          void refresh();
        } catch {
          appendAssistantMessage(
            "Maaf, perintah belum berhasil disimpan. Silakan coba lagi.",
          );
        }
        return;
      }

      void refresh();
    } catch {
      appendAssistantMessage(
        "Maaf, asisten belum bisa menjawab saat ini. Silakan coba lagi sebentar lagi. Data sensor terbaru tetap bisa dilihat di Data Dashboard.",
      );
    } finally {
      setChatLoading(false);
    }
  };

  const sendChatMessage = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendChatMessageText(chatInput);
  };

  const logout = async () => {
    setLogoutLoading(true);
    setLogoutError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Logout gagal. Silakan coba lagi.");
      setLogoutDialogOpen(false);
      setCurrentUser(null);
      setChatEntries([]);
      setChatInput("");
      setProfileMenuOpen(false);
      setProfileDialogOpen(false);
      setPage("dashboard");
      setError("");
      setAuthError("");
    } catch (cause) {
      setLogoutError(cause instanceof Error ? cause.message : "Logout gagal.");
    } finally {
      setLogoutLoading(false);
    }
  };

  const selectPage = (nextPage: Page) => {
    setPage(nextPage);
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
    if (nextPage === "messages") void refresh();
  };

  const sidebarItemClass = (active: boolean) =>
    `dashboard-sidebar-link relative flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
      sidebarCollapsed ? "lg:justify-center lg:px-0" : ""
    } ${active ? "dashboard-sidebar-link-active" : ""}`;

  const occupied = latest?.parking.occupied ?? 0;
  const slots = [
    { name: "Slot A", occupied: latest?.parking.slotBOccupied ?? false },
    { name: "Slot B", occupied: latest?.parking.slotAOccupied ?? false },
    { name: "Slot C", occupied: latest?.parking.slotCOccupied ?? false },
  ];
  const pageTitle = ({
    dashboard: "Data Dashboard",
    control: "Kontrol ESP32",
    messages: "Notifikasi",
    contactMessages: "Pesan Kontak",
    chat: "Chatbot AI",
    gallery: "Galeri Noventra",
    users: "Manage User",
  } satisfies Record<Page, string>)[page];

  if (showSplash) return <SplashScreen />;

  if (authLoading) {
    return (
      <main className="grid-lines flex min-h-screen items-center justify-center px-5">
        <div className="flex items-center gap-3 text-sm text-[#aab5ad]">
          <LoaderCircle size={18} className="animate-spin text-[#b7f36b]" />
          Memeriksa sesi akun...
        </div>
      </main>
    );
  }

  if (!currentUser) {
    if (showLanding) {
      return (
        <LandingPage
          theme={theme}
          onToggleTheme={() => setTheme((current) => current === "light" ? "dark" : "light")}
          onLogin={() => setShowLanding(false)}
        />
      );
    }

    return (
      <AuthenticationScreen
        initialError={authError}
        theme={theme}
        onBack={() => setShowLanding(true)}
        onToggleTheme={() => setTheme((current) => current === "light" ? "dark" : "light")}
        onAuthenticated={(user) => {
          setCurrentUser(user);
          setDashboardLoading(true);
          if (dashboardLoadingTimerRef.current) {
            window.clearTimeout(dashboardLoadingTimerRef.current);
          }
          dashboardLoadingTimerRef.current = window.setTimeout(() => {
            setDashboardLoading(false);
            setWelcomeCountdown(6);
            setWelcomeUser(user);
            dashboardLoadingTimerRef.current = null;
          }, 500);
          setAuthError("");
          setError("");
        }}
      />
    );
  }

  if (dashboardLoading) {
    return (
      <main className="grid-lines flex min-h-screen items-center justify-center px-5">
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#b7f36b]/10 text-[#b7f36b]">
            <LoaderCircle size={26} className="animate-spin" />
          </span>
          <div>
            <p className="text-sm font-medium text-white">Menyiapkan dashboard</p>
            <p className="mt-1 text-xs text-[#89968e]">Memuat data sensor dan perangkat...</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="grid-lines dashboard-shell min-h-screen">
      {showSplash && (
        <section
          className="intro-screen fixed inset-0 z-[100] overflow-hidden bg-[#080d0a]"
          aria-label="Selamat datang"
        >
          <div className="splash-grid pointer-events-none absolute inset-0" />
          <div className="intro-noise pointer-events-none absolute inset-0" />
          <div className="relative h-full w-full max-w-[1440px] animate-[splash-in_.7s_ease-out_both] px-5 py-7 sm:px-10 sm:py-10 lg:px-14">
            <div className="flex items-center gap-3">
              <span className="splash-logo flex h-12 w-12 items-center justify-center rounded-2xl bg-[#b7f36b] text-[#11180e] shadow-[0_0_38px_rgba(183,243,107,0.2)]">
                <Activity size={25} strokeWidth={2.4} />
              </span>
              <div>
                <p className="text-sm font-semibold tracking-wide">NOVEN<span className="text-[#b7f36b]">TRA</span></p>
                <p className="mt-0.5 text-[10px] tracking-[0.2em] text-[#86948a]">SMART CITY SYSTEM</p>
              </div>
              <span className="ml-auto hidden items-center gap-2 rounded-full border border-[#b7f36b]/15 bg-[#b7f36b]/[0.05] px-3 py-1.5 text-[10px] text-[#c7fa8f] sm:flex">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#b7f36b]" /> LIVE MONITORING
              </span>
            </div>

            <div className="mt-12 max-w-xl">
              <p className="flex items-center gap-2 text-[11px] font-medium tracking-[0.22em] text-[#a5b497]">
                <span className="h-px w-6 bg-[#b7f36b]" /> SMART HOME &amp; CITY
              </p>
              <h1 className="mt-5 text-[clamp(3.1rem,6.5vw,6.8rem)] font-semibold leading-[0.91] tracking-[-0.065em] text-white">
                Kota <span className="intro-outline">hidup.</span><br />Data <span className="text-[#b7f36b]">bergerak.</span>
              </h1>
              <p className="mt-5 max-w-lg text-sm leading-7 text-[#9ba79e] sm:text-base">
                Pantau sensor, baca peringatan, dan kendalikan ESP32 dari satu dashboard—dengan bantuan AI untuk memahami kondisi perangkat.
              </p>
            </div>

            <div className="mt-9 grid gap-2 sm:grid-cols-3">
              {[
                { label: "Monitoring", value: "Data sensor realtime", icon: Radio },
                { label: "Notifikasi", value: "Peringatan perangkat", icon: MessageSquare },
                { label: "AI Assistant", value: "Analisis kondisi ESP32", icon: Bot },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} className="splash-feature rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5">
                  <Icon size={16} className="text-[#b7f36b]" />
                  <p className="mt-3 text-[10px] tracking-[0.12em] text-[#76837a]">{label}</p>
                  <p className="mt-1 text-xs font-medium text-[#dce5de]">{value}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
              <span className="flex items-center gap-2 text-[11px] text-[#7d8a81]">
                {enteringDashboard ? (
                  <span id="dashboard-loading" role="status" aria-live="polite">
                    Dashboard akan terbuka dalam 5 detik
                  </span>
                ) : (
                  <><CheckCircle2 size={14} className="text-[#b7f36b}" /> Tanpa login · ESP32 terhubung</>
                )}
              </span>
            </div>
            {enteringDashboard && (
              <div
                className="mt-5 h-1 overflow-hidden rounded-full bg-white/10"
                role="progressbar"
                aria-label="Menyiapkan dashboard"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuetext="Menyiapkan dashboard selama 5 detik"
              >
                <div className="h-full w-full origin-left animate-[dashboard-loading_5s_linear_forwards] rounded-full bg-[#b7f36b]" />
              </div>
            )}
            <div className="intro-world pointer-events-none absolute -right-[2%] bottom-[-2%] h-[76%] w-[58%] max-lg:opacity-35" aria-hidden="true">
              <div className="world-glow absolute left-[44%] top-[43%] h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full" />
              <div className="orbit-ring orbit-ring-1 absolute left-[44%] top-[48%] h-[21rem] w-[21rem] -translate-x-1/2 -translate-y-1/2 rounded-full" />
              <div className="orbit-ring orbit-ring-2 absolute left-[44%] top-[48%] h-[31rem] w-[31rem] -translate-x-1/2 -translate-y-1/2 rounded-full" />
              <div className="floating-node node-temperature absolute left-[14%] top-[25%]"><Thermometer size={18} /><span>28°C</span></div>
              <div className="floating-node node-water absolute right-[8%] top-[20%]"><Droplets size={18} /><span>STABLE</span></div>
              <div className="floating-node node-car absolute bottom-[22%] left-[10%]"><CarFront size={18} /><span>2 / 3</span></div>
              <div className="floating-node node-wifi absolute bottom-[14%] right-[10%]"><Wifi size={18} /><span>ONLINE</span></div>
              <div className="city-core absolute left-[24%] top-[30%] h-[53%] w-[52%]">
                <div className="building building-main"><span /><span /><span /><span /><span /></div>
                <div className="building building-side"><span /><span /><span /></div>
                <div className="building building-small"><span /><span /></div>
                <div className="road-road"><span className="road-line" /><div className="intro-car"><span /><span /></div></div>
                <div className="street-light street-light-a"><i /></div>
                <div className="street-light street-light-b"><i /></div>
                <div className="city-pulse pulse-a" /><div className="city-pulse pulse-b" />
              </div>
              <div className="drone"><span className="drone-body"><Activity size={12} /></span><i className="rotor rotor-a" /><i className="rotor rotor-b" /></div>
              <div className="data-line data-line-a"><span /></div>
              <div className="data-line data-line-b"><span /></div>
            </div>
          </div>
          <style jsx>{`@keyframes splash-in { from { opacity: 0; transform: translateY(14px) scale(.985); } to { opacity: 1; transform: translateY(0) scale(1); } }`}</style>
        </section>
      )}
      {welcomeUser && (
        <WelcomeDialog
          user={welcomeUser}
          secondsRemaining={welcomeCountdown}
          onClose={() => setWelcomeUser(null)}
        />
      )}
      {profileDialogOpen && currentUser && (
        <ProfileDialog
          user={currentUser}
          onClose={() => setProfileDialogOpen(false)}
        />
      )}
      {logoutDialogOpen && currentUser && (
        <LogoutDialog
          user={currentUser}
          loading={logoutLoading}
          error={logoutError}
          onCancel={() => {
            setLogoutDialogOpen(false);
            setLogoutError("");
          }}
          onConfirm={() => void logout()}
        />
      )}
      <div className="flex min-h-screen w-full">
        {mobileMenuOpen && (
          <button
            type="button"
            className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm lg:hidden"
            aria-label="Tutup menu"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}
        <aside
          id="dashboard-sidebar"
          aria-label="Menu dashboard"
          className={`sidebar-drawer fixed inset-y-0 left-0 z-50 flex h-screen w-[280px] shrink-0 flex-col border border-white/[0.07] bg-[#0b110e] px-5 py-7 shadow-xl transition-[translate,width,padding] duration-300 lg:sticky lg:top-0 lg:z-40 ${sidebarCollapsed ? "lg:w-[76px] lg:px-3" : "lg:w-[248px]"} ${mobileMenuOpen ? "is-open" : ""}`}
        >
          <div className="sidebar-brand-row relative flex h-9 items-center">
            <a
              className={`flex items-center gap-3 px-2 ${sidebarCollapsed ? "lg:w-full lg:justify-center lg:gap-0 lg:px-0" : ""}`}
              href="#"
              onClick={() => selectPage("dashboard")}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#b7f36b] text-[#121a10]">
                <Activity size={20} strokeWidth={2.5} />
              </span>
              <span className={sidebarCollapsed ? "lg:hidden" : ""}>
                <span className="block text-sm font-semibold tracking-wide">NOVEN<span className="text-[#b7f36b]">TRA</span></span>
                <span className="mt-0.5 block text-[10px] tracking-[0.18em] text-[#87948b]">SMART CITY SYSTEM</span>
              </span>
            </a>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
              className={`sidebar-collapse-button absolute top-1/2 z-50 hidden h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border p-0 transition-colors lg:flex ${sidebarCollapsed ? "lg:-right-6" : "lg:-right-8"}`}
              aria-label={sidebarCollapsed ? "Perlebar sidebar" : "Minimalkan sidebar"}
              title={sidebarCollapsed ? "Perlebar sidebar" : "Minimalkan sidebar"}
            >
              <ChevronRight size={11} className={`transition-transform ${sidebarCollapsed ? "" : "rotate-180"}`} />
            </button>
          </div>
          <div className={`mt-12 px-3 text-[10px] font-semibold tracking-[0.18em] text-[#69766d] ${sidebarCollapsed ? "lg:hidden" : ""}`}>
            MENU UTAMA
          </div>
          <nav className="mt-3 min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain">
            <button
              onClick={() => selectPage("dashboard")}
              className={sidebarItemClass(page === "dashboard")}
              aria-current={page === "dashboard" ? "page" : undefined}
            >
              <Activity size={18} />
              <span className={sidebarCollapsed ? "lg:hidden" : ""}>Data Dashboard</span>
              {page === "dashboard" && !sidebarCollapsed && <ChevronRight className="ml-auto" size={15} />}
            </button>
            <button
              onClick={() => selectPage("control")}
              className={sidebarItemClass(page === "control")}
              aria-current={page === "control" ? "page" : undefined}
            >
              <Lightbulb size={18} />
              <span className={sidebarCollapsed ? "lg:hidden" : ""}>Kontrol ESP32</span>
              {page === "control" && !sidebarCollapsed && <ChevronRight className="ml-auto" size={15} />}
            </button>
            <button
              onClick={() => selectPage("messages")}
              className={sidebarItemClass(page === "messages")}
              aria-current={page === "messages" ? "page" : undefined}
            >
              <MessageSquare size={18} />
              <span className={sidebarCollapsed ? "lg:hidden" : ""}>Notifikasi</span>
              {unreadCount > 0 && (
                <>
                  <span className={`dashboard-notification-badge ml-auto flex min-h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${sidebarCollapsed ? "lg:hidden" : ""}`}>
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                  {sidebarCollapsed && (
                    <span
                      className="dashboard-notification-dot absolute right-1 top-1 hidden h-2 w-2 rounded-full lg:block"
                      aria-label={`${unreadCount} pesan belum dibaca`}
                    />
                  )}
                </>
              )}
              {page === "messages" && !sidebarCollapsed && <ChevronRight className="ml-auto" size={15} />}
            </button>
            <button
              onClick={() => selectPage("chat")}
              className={sidebarItemClass(page === "chat")}
              aria-current={page === "chat" ? "page" : undefined}
            >
              <Bot size={18} />
              <span className={sidebarCollapsed ? "lg:hidden" : ""}>Chatbot AI</span>
              {page === "chat" && !sidebarCollapsed && <ChevronRight className="ml-auto" size={15} />}
            </button>
            <button
              onClick={() => selectPage("gallery")}
              className={sidebarItemClass(page === "gallery")}
              aria-current={page === "gallery" ? "page" : undefined}
            >
              <Images size={18} />
              <span className={sidebarCollapsed ? "lg:hidden" : ""}>Galeri Noventra</span>
              {page === "gallery" && !sidebarCollapsed && <ChevronRight className="ml-auto" size={15} />}
            </button>
            {currentUser.role === "admin" && (
              <button
                onClick={() => selectPage("contactMessages")}
                className={sidebarItemClass(page === "contactMessages")}
                aria-current={page === "contactMessages" ? "page" : undefined}
                title={sidebarCollapsed ? "Pesan Kontak" : undefined}
              >
                <Mail size={18} />
                <span className={sidebarCollapsed ? "lg:hidden" : ""}>Pesan Kontak</span>
                {page === "contactMessages" && !sidebarCollapsed && <ChevronRight className="ml-auto" size={15} />}
              </button>
            )}
            {currentUser.role === "admin" && (
              <button
                onClick={() => selectPage("users")}
                className={sidebarItemClass(page === "users")}
                aria-current={page === "users" ? "page" : undefined}
                title={sidebarCollapsed ? "Manage User" : undefined}
              >
                <Users size={18} />
                <span className={sidebarCollapsed ? "lg:hidden" : ""}>Manage User</span>
                {page === "users" && !sidebarCollapsed && <ChevronRight className="ml-auto" size={15} />}
              </button>
            )}
          </nav>

          <div className="mt-auto w-full">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setLogoutError("");
                setLogoutDialogOpen(true);
              }}
              className={`dashboard-sidebar-logout mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${sidebarCollapsed ? "lg:justify-center lg:px-0" : ""}`}
              aria-label="Keluar dari akun"
              aria-haspopup="dialog"
              aria-expanded={logoutDialogOpen}
              title={sidebarCollapsed ? "Keluar dari akun" : undefined}
            >
              <LogOut size={18} />
              <span className={sidebarCollapsed ? "lg:hidden" : ""}>Keluar</span>
            </button>
          </div>
        </aside>

        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          <header className="sticky top-3 z-30 mx-3 mt-3 flex min-h-[76px] items-center justify-between rounded-2xl border border-white/[0.07] bg-[#090e0c]/85 px-4 backdrop-blur-xl sm:mx-5 sm:mt-5 sm:px-8">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] text-[#b8c4bb] hover:bg-white/[0.05] lg:hidden"
                aria-label="Buka menu"
                aria-controls="dashboard-sidebar"
                aria-expanded={mobileMenuOpen}
              >
                <Menu size={18} />
              </button>
              <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#b7f36b] text-[#121a10] sm:flex lg:hidden">
                <Activity size={19} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{pageTitle}</p>
                <p className="mt-0.5 hidden text-[11px] text-[#839087] sm:block">Smart Home &amp; City · Monitoring System</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => selectPage("messages")}
                className="dashboard-header-action relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition"
                aria-label={unreadCount > 0 ? `${unreadCount} notifikasi belum dibaca` : "Buka notifikasi"}
                title="Notifikasi"
              >
                <Bell size={16} />
                {unreadCount > 0 && (
                  <span className="dashboard-header-notification-badge absolute -right-1 -top-1 flex min-h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>
              <div className="relative" ref={profileMenuRef}>
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((open) => !open)}
                  className="dashboard-profile-trigger flex h-10 w-10 shrink-0 items-center gap-2 rounded-xl border px-1.5 transition sm:w-[188px] sm:pr-2.5"
                  aria-label={`Buka menu akun ${currentUser.name}`}
                  aria-haspopup="menu"
                  aria-expanded={profileMenuOpen}
                  title={currentUser.name}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#b7f36b] text-xs font-semibold text-[#17200f]">
                    {getInitials(currentUser.name)}
                  </span>
                  <span className="hidden min-w-0 flex-1 text-left sm:block">
                    <span className="block w-full truncate text-xs font-semibold">
                      {currentUser.name}
                    </span>
                    <span className="mt-0.5 block text-[10px]">
                      {currentUser.role === "admin" ? "Administrator" : "Public"}
                    </span>
                  </span>
                  <ChevronDown size={14} className={`hidden shrink-0 transition-transform sm:block ${profileMenuOpen ? "rotate-180" : ""}`} />
                </button>
                {profileMenuOpen && (
                  <div
                    className="dashboard-profile-menu absolute right-0 top-full z-[60] mt-3 w-[26rem] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border shadow-xl"
                    role="menu"
                    aria-label="Menu akun"
                  >
                    <div className="flex items-start gap-3 p-4">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#b7f36b] text-sm font-semibold text-[#17200f]">
                        {getInitials(currentUser.name)}
                      </span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <p className="truncate text-sm font-semibold">{currentUser.name}</p>
                        <p className="dashboard-profile-menu-muted mt-0.5 truncate text-[11px]">
                          {currentUser.email}
                        </p>
                        <span className="dashboard-profile-menu-role mt-2 inline-flex rounded-full px-2.5 py-1 text-[9px] font-semibold">
                          {currentUser.role === "admin" ? "Administrator" : "Public"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setProfileMenuOpen(false)}
                        className="dashboard-profile-menu-close flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition"
                        aria-label="Tutup menu akun"
                      >
                        <X size={14} />
                      </button>
                    </div>

                    <div className="dashboard-profile-menu-divider border-t p-2">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setProfileDialogOpen(true);
                        }}
                        className="dashboard-profile-menu-item flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-xs transition"
                      >
                        <Users size={16} />
                        <span className="flex-1">Profil Saya</span>
                        <ChevronRight size={14} />
                      </button>
                      <div className="flex items-center gap-3 rounded-xl px-3 py-3">
                        <span className="dashboard-profile-menu-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                          {theme === "dark" ? <Moon size={15} /> : <Sun size={15} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-medium">Tampilan</span>
                          <span className="dashboard-profile-menu-muted mt-0.5 block text-[10px]">
                            Mode {theme === "dark" ? "gelap" : "terang"}
                          </span>
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={theme === "dark"}
                          aria-label="Ubah tema tampilan"
                          data-active={theme === "dark"}
                          onClick={() => setTheme((current) => current === "light" ? "dark" : "light")}
                          className={`dashboard-profile-switch flex h-5 w-10 shrink-0 items-center rounded-full p-0.5 transition ${theme === "dark" ? "justify-end" : "justify-start"}`}
                        >
                          <span className="h-4 w-4 rounded-full bg-white shadow-sm" />
                        </button>
                      </div>
                    </div>

                    <div className="dashboard-profile-menu-divider border-t p-2">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setLogoutError("");
                          setLogoutDialogOpen(true);
                        }}
                        className="dashboard-profile-menu-item flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-xs transition"
                      >
                        <LogOut size={16} />
                        Keluar dari akun
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          <section className={`px-5 py-7 sm:px-8 sm:py-9 ${page === "chat" ? "flex flex-1 flex-col" : ""}`}>
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium tracking-[0.16em] text-[#9daa9f]">{page === "messages" ? "PUSAT NOTIFIKASI" : page === "contactMessages" ? "INBOX ADMIN" : page === "chat" ? "ASISTEN SENSOR" : page === "gallery" ? "CERITA PROYEK" : page === "users" ? "AKSES & AKUN" : "MONITORING PERANGKAT"}</p>
                <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[30px]">
                  {page === "dashboard" ? <>Kondisi <span className="text-[#b7f36b]">saat ini</span></> : page === "control" ? <>Kontrol <span className="text-[#b7f36b]">perangkat</span></> : page === "messages" ? <>Notifikasi <span className="text-[#b7f36b]">sensor</span></> : page === "contactMessages" ? <>Pesan <span className="text-[#b7f36b]">kontak</span></> : page === "gallery" ? <>Galeri <span className="text-[#b7f36b]">Noventra</span></> : page === "users" ? <>Kelola <span className="text-[#b7f36b]">pengguna</span></> : <>Chatbot <span className="text-[#b7f36b]">Gen AI</span></>}
                </h1>
                <p className="mt-2 text-sm text-[#8d9a91]">
                  {page === "dashboard" ? "Ringkasan sensor dan aktivitas ESP32 secara realtime." : page === "control" ? currentUser.role === "admin" ? "Kendalikan lampu jalan LDR dan pompa air." : "Kendalikan LED RGB rumah dan servo suhu DHT11." : page === "messages" ? "Baca dan kelola peringatan yang dikirim dari sensor ESP32." : page === "contactMessages" ? "Tinjau pertanyaan dan masukan yang dikirim dari landing page." : page === "gallery" ? "Kenali visi proyek, dokumentasi maket, dan anggota tim Kelompok 3." : page === "users" ? "Buat akun dashboard serta perbarui nama, role, dan akses pengguna." : "Tanya kondisi ESP32; data terbaru dibaca langsung sebelum AI menjawab."}
                </p>
              </div>
              <button onClick={() => void refresh()} className="flex items-center gap-2 rounded-xl bg-[#b7f36b] px-3.5 py-2.5 text-xs font-semibold text-[#17200f] transition hover:bg-[#c7fa8a]">
                <RefreshCw size={14} /> Perbarui data
              </button>
            </div>

            <PageArtwork page={page} user={currentUser} />

            {error && (
              <div className="mb-5 flex items-center gap-2 rounded-xl border border-[#f5a76e]/20 bg-[#f5a76e]/[0.07] px-4 py-3 text-xs text-[#f3b58a]">
                <WifiOff size={15} /> {error}
              </div>
            )}

            {page === "dashboard" ? (
              <>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#101714]/90 px-5 py-4">
                  <div className="flex items-center gap-3">
                    <span className="dashboard-icon-badge dashboard-icon-badge-green flex h-10 w-10 items-center justify-center rounded-xl"><Radio size={19} strokeWidth={2.4} /></span>
                    <div><p className="text-sm font-medium">ESP32 Smart City</p><p className="mt-1 text-xs text-[#87948b]">ID perangkat · esp32-smart-city</p></div>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusPill
                      active={online}
                      onText="TERHUBUNG"
                      offText={latest ? "ESP32 OFFLINE" : "MENUNGGU DATA"}
                    />
                    <span className="hidden text-xs text-[#849188] sm:block">{latest ? `Update ${formatTime(latest.recordedAt)}` : "Belum ada data"}</span>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <MetricCard label="Suhu udara" value={latest?.temperatureC == null ? "--" : latest.temperatureC.toFixed(1)} unit="°C" icon={Thermometer} detail="Sensor DHT11 · GPIO4" />
                  <MetricCard label="Kelembapan" value={latest?.humidityPercent == null ? "--" : latest.humidityPercent.toFixed(0)} unit="%" icon={Droplets} detail="Sensor DHT11 · GPIO4" iconTone="blue" />
                  <MetricCard label="Parkir terisi" value={String(occupied)} unit="/ 3 slot" icon={CarFront} detail={`${3 - occupied} slot tersedia`} iconTone="purple" />
                  <MetricCard
                    label="Ketinggian air"
                    value={latest?.waterLevelCm == null ? "--" : latest.waterLevelCm.toFixed(1)}
                    unit="cm"
                    icon={CloudRain}
                    detail={
                      latest?.waterLevelCm == null
                        ? `Firmware belum kirim cm · ADC ${latest?.waterLevelRaw ?? "--"}`
                        : latest.floodDetected
                          ? `Banjir terdeteksi · ADC ${latest.waterLevelRaw}`
                          : `Sensor GPIO35 · ADC ${latest.waterLevelRaw}`
                    }
                    iconTone={latest?.floodDetected ? "red" : "blue"}
                  />
                </div>

                <div className="mt-5 grid gap-5 xl:grid-cols-[1.65fr_1fr]">
                  <article className="rounded-2xl border border-white/[0.08] bg-[#101714]/90 p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div><h2 className="text-sm font-semibold">Tren suhu &amp; kelembapan</h2><p className="mt-1 text-xs text-[#89968e]">Maksimal 50 pembacaan terakhir</p></div>
                      <div className="flex gap-4 text-[11px]"><span className="flex items-center gap-1.5 text-[#b7f36b]"><span className="h-2 w-2 rounded-full bg-[#b7f36b]" /> Suhu °C</span><span className="flex items-center gap-1.5 text-[#83c9ff]"><span className="h-2 w-2 rounded-full bg-[#83c9ff]" /> Kelembapan %</span></div>
                    </div>
                    <div className="mt-6 h-[250px]">
                      {chartData.length ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={chartData} margin={{ top: 4, right: 6, left: -20, bottom: 0 }}>
                            <CartesianGrid stroke="rgba(255,255,255,0.07)" strokeDasharray="3 5" vertical={false} />
                            <XAxis dataKey="time" tick={{ fill: "#829087", fontSize: 10 }} tickLine={false} axisLine={false} minTickGap={34} />
                            <YAxis tick={{ fill: "#829087", fontSize: 10 }} tickLine={false} axisLine={false} />
                            <Tooltip contentStyle={{ background: "#151d18", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, fontSize: 12 }} labelStyle={{ color: "#dce5de" }} />
                            <Line type="monotone" dataKey="suhu" name="Suhu °C" stroke="#b7f36b" strokeWidth={2} dot={false} connectNulls />
                            <Line type="monotone" dataKey="kelembapan" name="Kelembapan %" stroke="#83c9ff" strokeWidth={2} dot={false} connectNulls />
                          </LineChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-xs text-[#89968e]">
                          <span className="dashboard-icon-badge dashboard-icon-badge-green flex h-10 w-10 items-center justify-center rounded-xl"><Activity size={19} strokeWidth={2.4} /></span> Menunggu data pertama dari ESP32
                        </div>
                      )}
                    </div>
                  </article>

                  <article className="rounded-2xl border border-white/[0.08] bg-[#101714]/90 p-5 sm:p-6">
                    <div className="flex items-center justify-between"><div><h2 className="text-sm font-semibold">Status sensor</h2><p className="mt-1 text-xs text-[#89968e]">Kondisi pembacaan terakhir</p></div><span className="dashboard-inline-icon dashboard-inline-icon-green"><Gauge size={16} strokeWidth={2.4} /></span></div>
                    <div className="mt-5 space-y-3">
                      <div className="flex items-center justify-between rounded-xl bg-white/[0.025] px-3.5 py-3"><span className="flex items-center gap-2.5 text-xs text-[#c3cdc6]"><span className="dashboard-inline-icon dashboard-inline-icon-green"><Vibrate size={15} strokeWidth={2.4} /></span> Sensor getaran</span><StatusPill active={latest?.vibrationDetected ?? false} onText="GETARAN" offText="NORMAL" /></div>
                      <div className="flex items-center justify-between rounded-xl bg-white/[0.025] px-3.5 py-3"><span className="flex items-center gap-2.5 text-xs text-[#c3cdc6]"><span className="dashboard-inline-icon dashboard-inline-icon-blue"><CloudRain size={15} strokeWidth={2.4} /></span> Deteksi banjir</span><StatusPill active={latest?.floodDetected ?? false} onText="TERDETEKSI" offText="NORMAL" /></div>
                      <div className="flex items-center justify-between rounded-xl bg-white/[0.025] px-3.5 py-3"><span className="flex items-center gap-2.5 text-xs text-[#c3cdc6]"><span className="dashboard-inline-icon dashboard-inline-icon-green"><Droplets size={15} strokeWidth={2.4} /></span> Pompa air</span><StatusPill active={latest?.pumpOn === true} onText="MENYALA" offText={latest?.pumpOn === false ? "MATI" : "MENUNGGU"} /></div>
                      <div className="flex items-center justify-between rounded-xl bg-white/[0.025] px-3.5 py-3"><span className="flex items-center gap-2.5 text-xs text-[#c3cdc6]"><span className="dashboard-inline-icon dashboard-inline-icon-amber"><Lightbulb size={15} strokeWidth={2.4} /></span> Lampu jalan</span><StatusPill active={latest?.streetLightOn ?? false} onText="MENYALA" offText="MATI" /></div>
                      <div className="flex items-center justify-between rounded-xl bg-white/[0.025] px-3.5 py-3"><span className="flex items-center gap-2.5 text-xs text-[#c3cdc6]"><span className="dashboard-inline-icon dashboard-inline-icon-purple"><Activity size={15} strokeWidth={2.4} /></span> Gerakan PIR</span><StatusPill active={latest?.pirDetected ?? false} onText="TERDETEKSI" offText="NORMAL" /></div>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-4"><span className="text-xs text-[#89968e]">LED RGB · GPIO19</span><StatusPill active={rgbLedOn} onText="MENYALA" offText="MATI" /></div>
                  </article>
                </div>

                <article className="mt-5 rounded-2xl border border-white/[0.08] bg-[#101714]/90 p-5 sm:p-6">
                  <div className="flex items-center justify-between"><div><h2 className="text-sm font-semibold">Ketersediaan slot parkir</h2><p className="mt-1 text-xs text-[#89968e]">Sensor IR pada masing-masing slot</p></div><span className="text-xs text-[#aeb9b1]">{occupied} / 3 terisi</span></div>
                  <div className="mt-5 grid gap-3 sm:grid-cols-3">
                    {slots.map((slot) => (
                      <div key={slot.name} className={`flex items-center justify-between rounded-xl border px-4 py-3.5 ${slot.occupied ? "border-[#f5a76e]/15 bg-[#f5a76e]/[0.04]" : "border-[#b7f36b]/10 bg-[#b7f36b]/[0.035]"}`}>
                        <div className="flex items-center gap-3"><span className={`h-2.5 w-2.5 rounded-full ${slot.occupied ? "bg-[#f5a76e]" : "bg-[#b7f36b]"}`} /><span className="text-sm">{slot.name}</span></div>
                        <span className={`text-xs ${slot.occupied ? "text-[#f5b586]" : "text-[#b7f36b]"}`}>{slot.occupied ? "Terisi" : "Kosong"}</span>
                      </div>
                    ))}
                  </div>
                </article>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 px-1 text-[11px] text-[#7f8c83]">
                  <span className="flex items-center gap-2"><RefreshCw size={12} /> Sinkronisasi otomatis setiap 1,5 detik</span>
                  <span className="flex items-center gap-1">Maksimum 50 data tersimpan di MongoDB <ArrowDown size={12} /></span>
                </div>
              </>
            ) : page === "control" ? (
              <div className={`grid gap-5 ${currentUser.role === "admin" ? "xl:grid-cols-1" : "xl:grid-cols-2"}`}>
                {currentUser.role === "public" && (
                <article className="rounded-2xl border border-white/[0.08] bg-[#101714]/90 p-5 sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="dashboard-icon-badge dashboard-icon-badge-green flex h-11 w-11 items-center justify-center rounded-xl"><Lightbulb size={21} strokeWidth={2.4} /></span>
                    <div><h2 className="text-sm font-semibold">Lampu RGB</h2><p className="mt-1 text-[11px] text-[#89968e]">LED biru · GPIO19</p></div>
                  </div>
                  <div className="my-6 flex items-center gap-4 rounded-xl border border-white/[0.06] bg-[#0b100d] p-4">
                    <span className={`dashboard-icon-badge dashboard-icon-badge-green flex h-16 w-16 shrink-0 items-center justify-center rounded-full ${rgbLedOn ? "is-active" : ""}`}><Lightbulb size={30} strokeWidth={2.1} /></span>
                    <div><p className="text-sm font-semibold">{rgbLedOn ? "Lampu menyala" : "Lampu mati"}</p><p className="mt-1 text-[11px] text-[#87948b]">Kontrol langsung dari web</p></div>
                  </div>
                  <button
                    onClick={() =>
                      void updateDeviceCommands({
                        rgbLedOn: !rgbLedOn,
                      })
                    }
                    disabled={loadingCommand}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#b7f36b] px-4 py-3 text-xs font-semibold text-[#17200f] transition hover:bg-[#c7fa8a] disabled:cursor-wait disabled:opacity-60"
                  >
                    {loadingCommand ? <LoaderCircle size={15} className="animate-spin" /> : rgbLedOn ? <Check size={15} /> : <Lightbulb size={15} />}
                    {rgbLedOn ? "Matikan RGB" : "Nyalakan RGB"}
                  </button>
                </article>
                )}

                {currentUser.role === "admin" && (
                <article className="rounded-2xl border border-white/[0.08] bg-[#101714]/90 p-5 sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="dashboard-icon-badge dashboard-icon-badge-amber flex h-11 w-11 items-center justify-center rounded-xl"><Lightbulb size={21} strokeWidth={2.4} /></span>
                    <div><h2 className="text-sm font-semibold">Lampu jalan</h2><p className="mt-1 text-[11px] text-[#89968e]">LDR · GPIO34 / LED GPIO26</p></div>
                  </div>
                  <div className="my-6 flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0b100d] p-4">
                    <div><p className="text-sm font-semibold">{latest?.streetLightOn ? "Lampu menyala" : "Lampu mati"}</p><p className="mt-1 text-[11px] text-[#87948b]">LDR {latest?.ldrRaw ?? "--"} · {deviceCommands.streetLightOverride === null ? "otomatis" : "kontrol web"}</p></div>
                    <StatusPill active={latest?.streetLightOn ?? false} onText="ON" offText="OFF" />
                  </div>
                  <OverrideControl
                    value={deviceCommands.streetLightOverride}
                    disabled={loadingCommand}
                    onChange={(value) => void updateDeviceCommands({ streetLightOverride: value })}
                  />
                  <p className="mt-3 text-[10px] leading-5 text-[#7f8c83]">LDR tetap bekerja di mode otomatis. Perintah web diterapkan langsung tanpa jeda.</p>
                </article>
                )}

                {currentUser.role === "admin" && (
                  <PumpControl
                    key={deviceCommands.updatedAt ?? "initial"}
                    settings={deviceCommands.pump}
                    pumpOn={latest?.pumpOn}
                    waterLevelCm={latest?.waterLevelCm}
                    lowWaterAlert={latest?.lowWaterAlert}
                    wateringStatus={latest?.wateringStatus}
                    disabled={loadingCommand}
                    onSave={(settings) => void updateDeviceCommands({ pump: settings })}
                  />
                )}

                {currentUser.role === "public" && (
                <article className="rounded-2xl border border-white/[0.08] bg-[#101714]/90 p-5 sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="dashboard-icon-badge dashboard-icon-badge-blue flex h-11 w-11 items-center justify-center rounded-xl"><Gauge size={21} strokeWidth={2.4} /></span>
                    <div><h2 className="text-sm font-semibold">Servo suhu</h2><p className="mt-1 text-[11px] text-[#89968e]">DHT11 · GPIO4 / servo GPIO23</p></div>
                  </div>
                  <div className="my-6 flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0b100d] p-4">
                    <div><p className="text-sm font-semibold">{temperatureServoOpen ? "Servo terbuka" : "Servo tertutup"}</p><p className="mt-1 text-[11px] text-[#87948b]">Suhu {latest?.temperatureC == null ? "--" : `${latest.temperatureC.toFixed(1)} °C`} · {deviceCommands.temperatureServoOverride === null ? "otomatis" : "kontrol web"}</p></div>
                    <StatusPill active={temperatureServoOpen} onText="BUKA" offText="TUTUP" />
                  </div>
                  <OverrideControl
                    value={deviceCommands.temperatureServoOverride}
                    disabled={loadingCommand}
                    onChange={(value) => void updateDeviceCommands({ temperatureServoOverride: value })}
                  />
                  <p className="mt-3 text-[10px] leading-5 text-[#7f8c83]">DHT11 tetap mengatur servo di mode otomatis. Perintah web diterapkan langsung tanpa jeda.</p>
                </article>
                )}
              </div>
            ) : page === "gallery" ? (
              <GalleryContent />
            ) : page === "contactMessages" && currentUser.role === "admin" ? (
              <ContactInbox />
            ) : page === "contactMessages" ? (
              <p role="alert" className="rounded-xl border border-[#f5a76e]/20 bg-[#f5a76e]/[0.07] p-4 text-sm text-[#f3b58a]">
                Hanya admin yang dapat melihat pesan kontak.
              </p>
            ) : page === "users" && currentUser.role === "admin" ? (
              <UserManagement
                currentUserId={currentUser.id}
                onUserUpdated={(updatedUser) => {
                  if (updatedUser.id === currentUser.id) {
                    setCurrentUser((user) =>
                      user ? { ...user, name: updatedUser.name } : user,
                    );
                  }
                }}
              />
            ) : page === "users" ? (
              <p role="alert" className="rounded-xl border border-[#f5a76e]/20 bg-[#f5a76e]/[0.07] p-4 text-sm text-[#f3b58a]">
                Hanya admin yang dapat mengelola pengguna.
              </p>
            ) : page === "messages" ? (
              <article className="rounded-2xl border border-white/[0.08] bg-[#101714]/90 p-5 sm:p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold">Notifikasi peringatan sensor</h2>
                    <p className="mt-1 text-xs text-[#89968e]">
                      Notifikasi muncul saat sensor berubah menjadi kondisi peringatan.
                    </p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={() => void markAllMessagesRead()}
                      className="flex items-center gap-2 rounded-lg bg-[#b7f36b] px-3 py-2 text-xs font-semibold text-[#17200f] hover:bg-[#c7fa8a]"
                    >
                      <CheckCheck size={14} /> Tandai semua dibaca
                    </button>
                  )}
                </div>
                {messages.length === 0 ? (
                  <div className="flex min-h-52 flex-col items-center justify-center gap-3 text-center">
                    <span className="dashboard-icon-badge dashboard-icon-badge-green flex h-12 w-12 items-center justify-center rounded-2xl">
                      <MessageSquare size={21} strokeWidth={2.4} />
                    </span>
                    <p className="text-sm text-[#c3cdc6]">Belum ada notifikasi sensor</p>
                    <p className="max-w-sm text-xs leading-5 text-[#849188]">
                      Peringatan banjir, getaran, gerakan, suhu tinggi, dan parkir penuh akan muncul di sini saat terdeteksi.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {messages.map((message) => {
                      const severityClass =
                        message.severity === "critical"
                          ? "border-[#ff896f]/20 bg-[#ff896f]/[0.045]"
                          : message.severity === "warning"
                            ? "border-[#f5b586]/15 bg-[#f5b586]/[0.035]"
                            : "border-white/[0.07] bg-white/[0.02]";
                      return (
                        <article
                          key={message._id}
                          className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-start ${severityClass} ${message.isRead ? "opacity-70" : ""}`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setError("");
                              setSelectedMessage(message);
                            }}
                            aria-haspopup="dialog"
                            aria-label={`Buka notifikasi ${message.title}`}
                            className="flex min-w-0 flex-1 items-start gap-3 text-left"
                          >
                            <span className={`dashboard-inline-icon mt-0.5 ${message.severity === "critical" ? "dashboard-inline-icon-red" : message.severity === "warning" ? "dashboard-inline-icon-amber" : "dashboard-inline-icon-green"}`}>
                              <ShieldAlert size={16} strokeWidth={2.4} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-medium text-[#eef4ef]">{message.title}</span>
                                {!message.isRead && <span className="h-2 w-2 rounded-full bg-[#f45f57]" title="Belum dibaca" />}
                                <span className="dashboard-notification-label rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wide">{message.severity}</span>
                              </span>
                              <span className="mt-1.5 block line-clamp-2 text-xs leading-5 text-[#a5b0a8]">{message.body}</span>
                              <span className="mt-2 block text-[10px] text-[#758279]">{new Date(message.occurredAt).toLocaleString("id-ID")}</span>
                            </span>
                          </button>
                          {!message.isRead && (
                            <button
                              type="button"
                              onClick={() => void markMessageRead(message._id)}
                              disabled={readingMessageId === message._id}
                              className="inline-flex self-start items-center gap-1.5 rounded-lg bg-[#b7f36b] px-3 py-2 text-xs font-semibold text-[#17200f] hover:bg-[#c7fa8a] disabled:cursor-wait disabled:opacity-60"
                            >
                              {readingMessageId === message._id
                                ? <LoaderCircle size={13} className="animate-spin" />
                                : <Check size={13} />}
                              Tandai dibaca
                            </button>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </article>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col gap-5">
                <article className="flex min-h-[420px] flex-1 flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101714]/90">
                  <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
                    <div className="flex items-center gap-3">
                      <span className="dashboard-icon-badge dashboard-icon-badge-green flex h-10 w-10 items-center justify-center rounded-xl"><Bot size={20} strokeWidth={2.4} /></span>
                      <div><h2 className="text-sm font-semibold">AI Monitoring ESP32</h2><p className="mt-1 text-[11px] text-[#89968e]">Konteks sensor terbaru dari MongoDB</p></div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (autoSpeakAnswers) {
                          window.speechSynthesis?.cancel();
                          setSpeakingEntryIndex(null);
                        }
                        setAutoSpeakAnswers((current) => !current);
                      }}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition ${
                        autoSpeakAnswers
                          ? "border-[#b7f36b] bg-[#b7f36b] text-[#17200f]"
                          : "border-white/[0.08] bg-white/[0.03] text-[#89968e]"
                      }`}
                      aria-label={autoSpeakAnswers ? "Matikan jawaban otomatis berbicara" : "Aktifkan jawaban otomatis berbicara"}
                      aria-pressed={autoSpeakAnswers}
                      title={autoSpeakAnswers ? "Matikan suara otomatis jawaban AI" : "Aktifkan suara otomatis jawaban AI"}
                    >
                      {autoSpeakAnswers ? <Volume2 size={16} /> : <VolumeX size={16} />}
                    </button>
                  </div>
                  <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
                    {chatEntries.length === 0 && (
                      <div className="mx-auto mt-10 max-w-md text-center">
                        <span className="dashboard-icon-badge dashboard-icon-badge-green mx-auto flex h-12 w-12 items-center justify-center rounded-2xl"><MessageCircle size={22} strokeWidth={2.4} /></span>
                        <h3 className="mt-4 text-sm font-medium">Tanyakan kondisi perangkat</h3>
                        <p className="mt-2 text-xs leading-5 text-[#89968e]">AI memahami pin, sensor, ambang, dan data ESP32. Snapshot terbaru dibaca dari server setiap kali Anda bertanya.</p>
                        <div className="mt-5 flex flex-wrap justify-center gap-2">
                          {["Bagaimana kondisi sensor sekarang?", "Apakah ada peringatan banjir?", "Slot parkir mana yang kosong?"].map((suggestion) => (
                            <button
                              key={suggestion}
                              type="button"
                              onClick={() => void sendChatMessageText(suggestion)}
                              disabled={chatLoading}
                              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] px-3 py-2 text-[11px] text-[#aab5ad] hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <MessageCircle size={12} />
                              {suggestion}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {chatEntries.map((entry, index) => (
                      <div key={`${entry.role}-${index}`} className={`flex ${entry.role === "user" ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-6 ${entry.role === "user" ? "whitespace-pre-wrap bg-[#b7f36b] text-[#17200f]" : "chat-markdown border border-white/[0.07] bg-white/[0.035] text-[#dce5de]"}`}>
                          {entry.role === "assistant" ? (
                            <>
                              <ReactMarkdown remarkPlugins={[remarkGfm]}>{entry.content}</ReactMarkdown>
                              <button
                                type="button"
                                onClick={() => toggleAssistantSpeech(index, entry.content)}
                                className="mt-2 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#b7f36b]/15 bg-[#b7f36b]/[0.06] text-[#c7fa8f] hover:bg-[#b7f36b]/10"
                                aria-label={speakingEntryIndex === index ? "Hentikan jawaban suara" : "Dengarkan jawaban"}
                                title={speakingEntryIndex === index ? "Hentikan jawaban suara" : "Dengarkan jawaban"}
                              >
                                {speakingEntryIndex === index ? <VolumeX size={14} /> : <Volume2 size={14} />}
                              </button>
                            </>
                          ) : entry.content}
                        </div>
                      </div>
                    ))}
                    {chatLoading && (
                      <div className="flex items-center gap-2 text-xs text-[#a4b09f]"><LoaderCircle size={15} className="animate-spin" /> Memproses pesan dan menjalankan perintah bila diminta...</div>
                    )}
                  </div>
                  <form onSubmit={sendChatMessage} className="border-t border-white/[0.07] p-4">
                    <div className="mb-2 flex flex-wrap gap-2">
                      {["Status sensor", "Lampu jalan", "Slot parkir"].map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => void sendChatMessageText(suggestion)}
                          disabled={chatLoading}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#b7f36b]/15 bg-[#b7f36b]/[0.06] px-3 py-1.5 text-[10px] text-[#c7fa8f] hover:bg-[#b7f36b]/10 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <MessageCircle size={11} />
                          {suggestion}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2 rounded-xl border border-white/[0.1] bg-[#0b100d] p-2 focus-within:border-[#b7f36b]/35">
                      <input
                        value={chatInput}
                        onChange={(event) => setChatInput(event.target.value)}
                        maxLength={1500}
                        placeholder="Tanya tentang data sensor..."
                        className="min-w-0 flex-1 bg-transparent px-2 text-sm text-white outline-none placeholder:text-[#66736a]"
                        disabled={chatLoading}
                      />
                      <button
                        type="button"
                        onClick={toggleSpeechRecognition}
                        disabled={chatLoading}
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition disabled:cursor-not-allowed disabled:opacity-40 ${
                          isListening
                            ? "border-[#b7f36b] bg-[#b7f36b] text-[#17200f]"
                            : "border-white/[0.08] bg-white/[0.04] text-[#c7fa8f] hover:bg-white/[0.08]"
                        }`}
                        aria-label={isListening ? "Hentikan input suara" : "Mulai input suara"}
                        title={isListening ? "Hentikan input suara" : "Speech-to-text"}
                      >
                        {isListening ? <MicOff size={16} /> : <Mic size={16} />}
                      </button>
                      <button type="submit" disabled={!chatInput.trim() || chatLoading} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#b7f36b] text-[#17200f] transition hover:bg-[#c7fa8a] disabled:cursor-not-allowed disabled:opacity-40" aria-label="Kirim pertanyaan">
                        {chatLoading ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />}
                      </button>
                    </div>
                    <p className="mt-2 px-1 text-[10px] text-[#718078]">Hanya model Free Endpoint NVIDIA NIM. Jika key terkena batas penggunaan, server mencoba key berikutnya yang sudah diatur.</p>
                  </form>
                </article>
              </div>
            )}
          </section>

          {selectedMessage && (
            <div
              className="notification-dialog-backdrop fixed inset-0 z-[90] grid place-items-center px-4 py-6"
              onClick={(event) => {
                if (event.target === event.currentTarget) setSelectedMessage(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") setSelectedMessage(null);
              }}
            >
              <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="notification-dialog-title"
                className="notification-dialog relative w-full max-w-lg overflow-hidden rounded-2xl border shadow-2xl"
              >
                <header className="flex items-start gap-3 border-b px-5 py-5 sm:px-6">
                  <span className={`dashboard-icon-badge dashboard-icon-badge-${selectedMessage.severity === "critical" ? "red" : selectedMessage.severity === "warning" ? "amber" : "green"} flex h-11 w-11 shrink-0 items-center justify-center rounded-xl`}>
                    <ShieldAlert size={21} strokeWidth={2.4} />
                  </span>
                  <div className="min-w-0 flex-1 pr-8">
                    <p className="notification-dialog-muted text-[10px] font-semibold tracking-[0.14em]">
                      DETAIL NOTIFIKASI
                    </p>
                    <h2 id="notification-dialog-title" className="mt-1 text-base font-semibold">
                      {selectedMessage.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedMessage(null)}
                    className="notification-dialog-close absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-lg border transition"
                    aria-label="Tutup detail notifikasi"
                    autoFocus
                  >
                    <X size={16} />
                  </button>
                </header>
                <div className="space-y-4 px-5 py-5 sm:px-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="dashboard-notification-label rounded-full px-2.5 py-1 text-[10px] uppercase tracking-wide">
                      {selectedMessage.severity}
                    </span>
                    <span className="notification-dialog-muted text-xs">
                      {selectedMessage.isRead ? "Sudah dibaca" : "Belum dibaca"}
                    </span>
                    <span className="notification-dialog-muted ml-auto text-[11px]">
                      {new Date(selectedMessage.occurredAt).toLocaleString("id-ID")}
                    </span>
                  </div>
                  <p className="notification-dialog-body whitespace-pre-wrap break-words rounded-xl border p-4 text-sm leading-6">
                    {selectedMessage.body}
                  </p>
                  {error && (
                    <p role="alert" className="rounded-lg border border-[#f5a76e]/20 bg-[#f5a76e]/[0.07] px-3 py-2 text-xs text-[#f3b58a]">
                      {error}
                    </p>
                  )}
                </div>
                <footer className="notification-dialog-footer flex justify-end gap-2 border-t px-5 py-4 sm:px-6">
                  <button
                    type="button"
                    onClick={() => setSelectedMessage(null)}
                    className="notification-dialog-close inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition"
                  >
                    <X size={14} /> Tutup
                  </button>
                  {!selectedMessage.isRead && (
                    <button
                      type="button"
                      onClick={() => void markMessageRead(selectedMessage._id)}
                      disabled={readingMessageId === selectedMessage._id}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#b7f36b] px-3 py-2 text-xs font-semibold text-[#17200f] transition hover:bg-[#c7fa8a] disabled:cursor-wait disabled:opacity-60"
                    >
                      {readingMessageId === selectedMessage._id
                        ? <LoaderCircle size={14} className="animate-spin" />
                        : <Check size={14} />}
                      Tandai dibaca
                    </button>
                  )}
                </footer>
              </section>
            </div>
          )}

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] px-5 py-4 text-[10px] text-[#68756c] sm:px-8">
            <span>NOVENTRA · SMART HOME &amp; CITY</span>
            <span>MongoDB · ESP32 · Next.js</span>
          </footer>
        </div>
      </div>
    </main>
  );
}
