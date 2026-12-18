"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  Activity,
  ArrowDown,
  Bot,
  CheckCheck,
  CarFront,
  Check,
  CheckCircle2,
  ChevronRight,
  CloudRain,
  Droplets,
  Gauge,
  Images,
  Lightbulb,
  LoaderCircle,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquare,
  Mic,
  MicOff,
  Radio,
  RefreshCw,
  Send,
  ShieldAlert,
  Thermometer,
  Vibrate,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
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

type Reading = Omit<SensorReading, "recordedAt"> & {
  _id: string;
  recordedAt: string;
};
type Page = "dashboard" | "control" | "messages" | "chat" | "gallery";
type DeviceCommands = {
  rgbLedOn: boolean;
  streetLightOverride: boolean | null;
  temperatureServoOverride: boolean | null;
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
  email: string;
  role: "admin" | "public";
};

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

const pageCopy: Record<Page, { kicker: string; description: string }> = {
  dashboard: {
    kicker: "Smart City · Live overview",
    description: "Sensor, akses, dan kondisi kawasan dalam satu pandangan.",
  },
  control: {
    kicker: "ESP32 · Device control",
    description: "Pilih otomatis dari sensor atau ambil kendali dari web.",
  },
  messages: {
    kicker: "Sensor · Alert center",
    description: "Peringatan membantu Anda merespons perubahan kondisi lebih cepat.",
  },
  chat: {
    kicker: "AI · Sensor assistant",
    description: "Tanyakan kondisi terkini perangkat dan sensor ESP32.",
  },
  gallery: {
    kicker: "NOVENTRA · Project gallery",
    description: "Dokumentasi prototipe Smart Home & City dan tim Kelompok 3.",
  },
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

function AuthenticationScreen({
  initialError,
  onAuthenticated,
}: {
  initialError: string;
  onAuthenticated: (user: SessionUser) => void;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(initialError);
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        mode === "register" ? "/api/auth/register" : "/api/auth/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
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
    <main className="grid-lines auth-screen flex min-h-screen items-center justify-center px-5 py-10">
      <section className="w-full max-w-md rounded-3xl border border-white/[0.08] bg-[#101714]/95 p-7 shadow-2xl sm:p-9">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#b7f36b] text-[#121a10]">
            <Activity size={22} />
          </span>
          <div>
            <p className="text-sm font-semibold">NOVENTRA</p>
            <p className="text-[10px] tracking-[0.16em] text-[#87948b]">SMART CITY SYSTEM</p>
          </div>
        </div>
        <h1 className="mt-8 text-2xl font-semibold">
          {mode === "login" ? "Masuk ke dashboard" : "Daftar akun public"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#89968e]">
          {mode === "login"
            ? "Masuk untuk melihat sensor dan menggunakan fitur sesuai role akun."
            : "Akun baru otomatis mendapat akses public. Role admin hanya dapat dibuat oleh administrator."}
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-xs text-[#b8c4bb]">
            Email
            <input
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-2 w-full rounded-xl border border-white/[0.1] bg-[#0b100d] px-4 py-3 text-sm text-white outline-none focus:border-[#b7f36b]/40"
            />
          </label>
          <label className="block text-xs text-[#b8c4bb]">
            Password
            <input
              type="password"
              required
              minLength={8}
              maxLength={256}
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-2 w-full rounded-xl border border-white/[0.1] bg-[#0b100d] px-4 py-3 text-sm text-white outline-none focus:border-[#b7f36b]/40"
            />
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
            {mode === "login" ? "Masuk" : "Buat akun public"}
          </button>
        </form>
        <p className="mt-5 text-center text-xs text-[#89968e]">
          {mode === "login" ? "Belum punya akun?" : "Sudah punya akun?"}{" "}
          <button
            type="button"
            onClick={() => {
              setMode((current) => current === "login" ? "register" : "login");
              setError("");
            }}
            className="font-medium text-[#c7fa8f] hover:underline"
          >
            {mode === "login" ? "Daftar public" : "Kembali ke login"}
          </button>
        </p>
      </section>
    </main>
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
            <span id="splash-status" role="status" aria-live="polite" className="text-[11px] text-[#7d8a81]">
              Menyiapkan halaman login...
            </span>
          </div>
          <div
            className="mt-5 h-1 overflow-hidden rounded-full bg-white/10"
            role="progressbar"
            aria-label="Menyiapkan halaman login"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuetext="Intro NOVENTRA sebelum login"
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

function GalleryContent() {
  return (
    <div className="gallery-page-layout space-y-8">
      <section className="gallery-intro-panel relative overflow-hidden rounded-3xl border border-[#b7f36b]/15 bg-[linear-gradient(125deg,rgba(183,243,107,0.09),rgba(16,23,20,0.96)_52%,rgba(131,201,255,0.07))] p-6 sm:p-8">
        <div className="absolute -right-10 -top-20 h-64 w-64 rounded-full bg-[#b7f36b]/[0.07] blur-3xl" />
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
            <p className="mt-2 text-xs leading-5 text-[#64748b]">{pageCopy.gallery.description}</p>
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
              <article key={title} className="flex gap-3 rounded-2xl border border-white/[0.07] bg-[#0b110e]/55 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#b7f36b]/10 text-[#b7f36b]">
                  <Icon size={17} />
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
        <div className="gallery-photo-grid grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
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
            Tim pengembang proyek IoT Noventra · Fakultas Teknologi Informasi.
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
            <p className="mt-1 text-[10px] text-[#89968e]">Fakultas Teknologi Informasi</p>
          </div>
          <span className="rounded-full border border-[#b7f36b]/15 bg-[#b7f36b]/[0.05] px-3 py-1.5 text-[10px] text-[#c7fa8f]">
            Smart Home &amp; City
          </span>
        </div>
      </section>
    </div>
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
  const options: Array<{ label: string; value: boolean | null }> = [
    { label: "Otomatis", value: null },
    { label: "Web ON", value: true },
    { label: "Web OFF", value: false },
  ];

  return (
    <div className="grid grid-cols-3 gap-2" role="group" aria-label="Mode kontrol perangkat">
      {options.map((option) => (
        <button
          key={option.label}
          type="button"
          disabled={disabled}
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
          className={`rounded-lg border px-2 py-2 text-[11px] font-medium transition disabled:cursor-wait disabled:opacity-60 ${
            value === option.value
              ? "border-[#b7f36b]/30 bg-[#b7f36b]/10 text-[#c7fa8f]"
              : "border-white/[0.07] bg-white/[0.02] text-[#98a49d] hover:bg-white/[0.06]"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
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
  accent = "text-[#b7f36b]",
}: {
  label: string;
  value: string;
  unit: string;
  icon: typeof Thermometer;
  detail: string;
  accent?: string;
}) {
  return (
    <article className="rounded-2xl border border-white/[0.08] bg-[#101714]/90 p-5 transition hover:border-white/[0.15]">
      <div className="metric-card-heading">
        <p className="metric-card-label">{label}</p>
        <span className={`metric-card-icon ${accent}`}>
          <Icon size={19} strokeWidth={1.8} />
        </span>
      </div>
      <div className="metric-card-reading">
        <span className="metric-card-value">{value}</span>
        <span className="metric-card-unit">{unit}</span>
      </div>
      <p className="metric-card-detail">{detail}</p>
    </article>
  );
}

function StatusPill({ active, onText, offText }: { active: boolean; onText: string; offText: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
        active ? "bg-[#b7f36b]/10 text-[#b7f36b]" : "bg-white/[0.06] text-[#98a49d]"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-[#b7f36b]" : "bg-[#6c7770]"}`} />
      {active ? onText : offText}
    </span>
  );
}

export default function Home() {
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [page, setPage] = useState<Page>("dashboard");
  const [readings, setReadings] = useState<Reading[]>([]);
  const [deviceCommands, setDeviceCommands] = useState<DeviceCommands>({
    rgbLedOn: false,
    streetLightOverride: null,
    temperatureServoOverride: null,
  });
  const [loadingCommand, setLoadingCommand] = useState(false);
  const [online, setOnline] = useState(false);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [messagesLoaded, setMessagesLoaded] = useState(false);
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
  const [showSplash, setShowSplash] = useState(true);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const dashboardLoadingTimerRef = useRef<number | null>(null);
  const enteringDashboard = true;

  useEffect(() => {
    const timer = window.setTimeout(() => setShowSplash(false), 5000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const root = document.querySelector(".app-shell");
    if (
      !root ||
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    root.classList.add("reveal-ready");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 },
    );

    root.querySelectorAll("article").forEach((article) => observer.observe(article));
    return () => {
      observer.disconnect();
      root.classList.remove("reveal-ready");
    };
  }, [page, currentUser, dashboardLoading, authLoading, showSplash]);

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
      setMessagesLoaded(true);
      setOnline(true);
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
      setUnreadCount(result.unreadCount);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal memperbarui pesan.");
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
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Logout gagal. Silakan coba lagi.");
      setCurrentUser(null);
      setChatEntries([]);
      setChatInput("");
      setPage("dashboard");
      setError("");
      setAuthError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Logout gagal.");
    }
  };

  const selectPage = (nextPage: Page) => {
    setPage(nextPage);
    setMobileMenuOpen(false);
    if (nextPage === "messages") void refresh();
  };

  const occupied = latest?.parking.occupied ?? 0;
  const slots = [
    { name: "Slot A", occupied: latest?.parking.slotBOccupied ?? false },
    { name: "Slot B", occupied: latest?.parking.slotAOccupied ?? false },
    { name: "Slot C", occupied: latest?.parking.slotCOccupied ?? false },
  ];
  const pageTitle =
    page === "dashboard"
      ? "Data Dashboard"
      : page === "control"
        ? "Kontrol ESP32"
        : page === "gallery"
          ? "Galeri Noventra"
        : page === "messages"
          ? "Message"
          : "AI Sensor";

  if (showSplash) return <SplashScreen />;

  if (authLoading) {
    return (
      <main className="grid-lines status-screen flex min-h-screen items-center justify-center px-5">
        <div className="flex items-center gap-3 text-sm text-[#aab5ad]">
          <LoaderCircle size={18} className="animate-spin text-[#b7f36b]" />
          Memeriksa sesi akun...
        </div>
      </main>
    );
  }

  if (!currentUser) {
    return (
      <AuthenticationScreen
        initialError={authError}
        onAuthenticated={(user) => {
          setCurrentUser(user);
          setDashboardLoading(true);
          if (dashboardLoadingTimerRef.current) {
            window.clearTimeout(dashboardLoadingTimerRef.current);
          }
          dashboardLoadingTimerRef.current = window.setTimeout(() => {
            setDashboardLoading(false);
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
      <main className="grid-lines status-screen flex min-h-screen items-center justify-center px-5">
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
    <main className="grid-lines app-shell min-h-screen">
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
      <div className="flex min-h-screen w-full">
        {mobileMenuOpen && (
          <button
            type="button"
            className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm lg:hidden"
            aria-label="Tutup menu"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}
        <aside className={`sidebar-drawer fixed inset-y-0 left-0 z-50 flex h-screen w-[280px] shrink-0 flex-col border-r border-white/[0.07] bg-[#0b110e] px-5 py-7 lg:sticky lg:top-0 lg:z-20 lg:w-[248px] ${mobileMenuOpen ? "is-open" : ""}`}>
          <a className="flex items-center gap-3 px-2" href="#" onClick={() => selectPage("dashboard")}>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#b7f36b] text-[#121a10]">
              <Activity size={21} strokeWidth={2.5} />
            </span>
            <span>
              <span className="block text-sm font-semibold tracking-wide">NOVEN<span className="text-[#b7f36b]">TRA</span></span>
              <span className="mt-0.5 block text-[10px] tracking-[0.18em] text-[#87948b]">SMART CITY SYSTEM</span>
            </span>
          </a>

          <div className="mt-12 px-3 text-[10px] font-semibold tracking-[0.18em] text-[#69766d]">MENU UTAMA</div>
          <nav className="mt-3 space-y-1">
            <button
              onClick={() => selectPage("dashboard")}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                page === "dashboard" ? "bg-[#b7f36b]/10 font-medium text-[#c7fa8f]" : "text-[#9ba79f] hover:bg-white/[0.04]"
              }`}
            >
              <Activity size={18} /> Data Dashboard
              {page === "dashboard" && <ChevronRight className="ml-auto" size={15} />}
            </button>
            <button
              onClick={() => selectPage("control")}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                page === "control" ? "bg-[#b7f36b]/10 font-medium text-[#c7fa8f]" : "text-[#9ba79f] hover:bg-white/[0.04]"
              }`}
            >
              <Lightbulb size={18} /> Kontrol ESP32
              {page === "control" && <ChevronRight className="ml-auto" size={15} />}
            </button>
            <button
              onClick={() => selectPage("messages")}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                page === "messages" ? "bg-[#b7f36b]/10 font-medium text-[#c7fa8f]" : "text-[#9ba79f] hover:bg-white/[0.04]"
              }`}
            >
              <MessageSquare size={18} /> Message
              {unreadCount > 0 && (
                <span className="ml-auto flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[#f45f57] px-1.5 text-[10px] font-bold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
              {page === "messages" && <ChevronRight className="ml-1" size={15} />}
            </button>
            <button
              onClick={() => selectPage("chat")}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                page === "chat" ? "bg-[#b7f36b]/10 font-medium text-[#c7fa8f]" : "text-[#9ba79f] hover:bg-white/[0.04]"
              }`}
            >
              <Bot size={18} /> Chatbot AI
              {page === "chat" && <ChevronRight className="ml-auto" size={15} />}
            </button>
            <button
              onClick={() => selectPage("gallery")}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                page === "gallery" ? "bg-[#b7f36b]/10 font-medium text-[#c7fa8f]" : "text-[#9ba79f] hover:bg-white/[0.04]"
              }`}
            >
              <Images size={18} /> Galeri Noventra
              {page === "gallery" && <ChevronRight className="ml-auto" size={15} />}
            </button>
          </nav>

          <div className="mt-auto rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-white">
              <span className={`h-2 w-2 rounded-full ${online ? "bg-[#b7f36b]" : "bg-[#f5a76e]"}`} />
              {online ? "API terhubung" : "Menunggu koneksi"}
            </div>
            <p className="mt-2 text-[11px] leading-5 text-[#849188]">Data diperbarui otomatis setiap 1,5 detik.</p>
          </div>
        </aside>

        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex min-h-[76px] items-center justify-between border-b border-white/[0.07] bg-[#090e0c]/85 px-4 backdrop-blur-xl sm:px-8">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] text-[#b8c4bb] hover:bg-white/[0.05] lg:hidden"
                aria-label="Buka menu"
              >
                <Menu size={18} />
              </button>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#b7f36b] text-[#121a10] lg:hidden">
                <Activity size={19} />
              </span>
              <div className="min-w-0">
                <p className="mobile-header-title truncate text-sm font-semibold">{pageTitle}</p>
                <p className="mobile-header-subtitle mt-0.5 text-[11px] text-[#839087]">Smart Home &amp; City · Monitoring System</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:gap-4">
              <span className="hidden items-center gap-2 rounded-full border border-white/[0.08] px-3 py-1.5 text-xs text-[#adb8b0] sm:flex">
                {online ? <Wifi size={14} className="text-[#b7f36b]" /> : <WifiOff size={14} className="text-[#f5a76e]" />}
                {online ? "Sistem online" : "Offline"}
              </span>
              <span className="hidden max-w-36 truncate text-right text-[10px] text-[#aab5ad] sm:block">
                <span className="block font-semibold text-[#c7fa8f]">
                  {currentUser.role === "admin" ? "Admin" : "Public"}
                </span>
                {currentUser.email}
              </span>
              <details className="mobile-profile sm:hidden">
                <summary
                  className="mobile-profile-trigger"
                  aria-label="Lihat profil pengguna"
                  title="Lihat profil pengguna"
                >
                  {currentUser.role === "admin" ? "A" : "P"}
                </summary>
                <div className="mobile-profile-popover">
                  <p className="mobile-profile-email">{currentUser.email}</p>
                  <span className="mobile-profile-role">
                    {currentUser.role === "admin" ? "Admin" : "Public"}
                  </span>
                </div>
              </details>
              <button
                type="button"
                onClick={() => void logout()}
                className="action-danger inline-flex h-9 items-center gap-2 rounded-lg border border-white/[0.08] px-2.5 text-xs text-[#c3d2c7] hover:bg-white/[0.05]"
                aria-label="Keluar dari akun"
              >
                <LogOut size={14} />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          </header>

          <section className={`${page}-page page-content px-5 py-7 sm:px-8 sm:py-9 ${page === "chat" ? "flex flex-1 flex-col" : ""}`}>
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium tracking-[0.16em] text-[#9daa9f]">{pageCopy[page].kicker}</p>
                <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[30px]">
                  {page === "dashboard" ? <>Kondisi <span className="text-[#b7f36b]">saat ini</span></> : page === "control" ? <>Kontrol <span className="text-[#b7f36b]">perangkat</span></> : page === "messages" ? <>Pesan <span className="text-[#b7f36b]">sensor</span></> : page === "gallery" ? <>Galeri <span className="text-[#b7f36b]">Noventra</span></> : <>Chatbot <span className="text-[#b7f36b]">Gen AI</span></>}
                </h1>
                <p className="mt-2 text-sm text-[#8d9a91]">
                  {page === "dashboard" ? "Ringkasan sensor dan aktivitas ESP32 secara realtime." : page === "control" ? currentUser.role === "admin" ? "Kendalikan lampu jalan LDR." : "Kendalikan LED RGB rumah dan servo suhu DHT11." : page === "messages" ? "Baca dan kelola peringatan yang dikirim dari sensor ESP32." : page === "gallery" ? "Kenali visi proyek, dokumentasi maket, dan anggota tim Kelompok 3." : "Tanya kondisi ESP32; data terbaru dibaca langsung sebelum AI menjawab."}
                </p>
              </div>
              <button onClick={() => void refresh()} className="action-secondary flex items-center gap-2 rounded-xl border border-white/[0.1] px-3.5 py-2.5 text-xs text-[#c2ccc5] transition hover:bg-white/[0.05]">
                <RefreshCw size={14} /> Perbarui data
              </button>
            </div>

            {error && (
              <div className="mb-5 flex items-center gap-2 rounded-xl border border-[#f5a76e]/20 bg-[#f5a76e]/[0.07] px-4 py-3 text-xs text-[#f3b58a]">
                <WifiOff size={15} /> {error}
              </div>
            )}

            {page === "dashboard" ? (
              <>
                <section className="dashboard-overview">
                  <div className="dashboard-device-summary">
                    <div className="dashboard-device-heading">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#b7f36b]/10 text-[#b7f36b]"><Radio size={20} /></span>
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#15803d]">Live overview · Smart City</p>
                        <h2 className="mt-1 text-lg font-semibold">ESP32 Smart City</h2>
                        <p className="mt-1 text-xs text-[#87948b]">ID perangkat · esp32-smart-city</p>
                      </div>
                    </div>
                    <StatusPill active={online && Boolean(latest)} onText="TERHUBUNG" offText="MENUNGGU DATA" />
                    <p className="dashboard-overview-copy">{pageCopy.dashboard.description}</p>
                    <p className="dashboard-last-update">{latest ? `Pembaruan terakhir ${formatTime(latest.recordedAt)}` : "Belum ada data sensor"}</p>
                  </div>

                  <div className="dashboard-metrics-grid">
                  <MetricCard label="Suhu udara" value={latest?.temperatureC == null ? "--" : latest.temperatureC.toFixed(1)} unit="°C" icon={Thermometer} detail="Sensor DHT11 · GPIO4" />
                  <MetricCard label="Kelembapan" value={latest?.humidityPercent == null ? "--" : latest.humidityPercent.toFixed(0)} unit="%" icon={Droplets} detail="Sensor DHT11 · GPIO4" accent="text-[#83c9ff]" />
                  <MetricCard label="Parkir terisi" value={String(occupied)} unit="/ 3 slot" icon={CarFront} detail={`${3 - occupied} slot tersedia`} accent="text-[#d3b8ff]" />
                  <MetricCard label="Level air" value={latest ? String(latest.waterLevelRaw) : "--"} unit="ADC" icon={CloudRain} detail={latest?.floodDetected ? "Peringatan · banjir terdeteksi" : "Sensor water level · GPIO35"} accent={latest?.floodDetected ? "text-[#ff896f]" : "text-[#83c9ff]"} />
                  </div>
                </section>

                <div className="dashboard-details">
                  <article className="dashboard-chart-card rounded-2xl border border-white/[0.08] bg-[#101714]/90 p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div><h2 className="text-sm font-semibold">Tren suhu &amp; kelembapan</h2><p className="mt-1 text-xs text-[#89968e]">Maksimal 50 pembacaan terakhir</p></div>
                      <div className="flex gap-4 text-[11px]"><span className="flex items-center gap-1.5 text-[#b7f36b]"><span className="h-2 w-2 rounded-full bg-[#b7f36b]" /> Suhu °C</span><span className="flex items-center gap-1.5 text-[#83c9ff]"><span className="h-2 w-2 rounded-full bg-[#83c9ff]" /> Kelembapan %</span></div>
                    </div>
                    <div className="dashboard-chart-plot">
                      {chartData.length ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={chartData} margin={{ top: 4, right: 6, left: -20, bottom: 0 }}>
                            <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 5" vertical={false} />
                            <XAxis dataKey="time" tick={{ fill: "#64748b", fontSize: 10 }} tickLine={false} axisLine={false} minTickGap={34} />
                            <YAxis tick={{ fill: "#64748b", fontSize: 10 }} tickLine={false} axisLine={false} />
                            <Tooltip contentStyle={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, fontSize: 12, color: "#0f172a" }} labelStyle={{ color: "#0f172a" }} />
                            <Line type="monotone" dataKey="suhu" name="Suhu °C" stroke="#16a34a" strokeWidth={2} dot={false} connectNulls />
                            <Line type="monotone" dataKey="kelembapan" name="Kelembapan %" stroke="#2563eb" strokeWidth={2} dot={false} connectNulls />
                          </LineChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-xs text-[#89968e]">
                          <Activity size={22} className="text-[#617066]" /> Menunggu data pertama dari ESP32
                        </div>
                      )}
                    </div>
                  </article>

                  <div className="dashboard-right-rail">
                  <article className="dashboard-sensor-card rounded-2xl border border-white/[0.08] bg-[#101714]/90 p-5 sm:p-6">
                    <div className="flex items-center justify-between"><div><h2 className="text-sm font-semibold">Status sensor</h2><p className="mt-1 text-xs text-[#89968e]">Kondisi pembacaan terakhir</p></div><Gauge size={18} className="text-[#87948b]" /></div>
                    <div className="mt-5 space-y-3">
                      <div className="flex items-center justify-between rounded-xl bg-white/[0.025] px-3.5 py-3"><span className="flex items-center gap-2.5 text-xs text-[#c3cdc6]"><Vibrate size={15} className="text-[#b7f36b]" /> Sensor getaran</span><StatusPill active={latest?.vibrationDetected ?? false} onText="GETARAN" offText="NORMAL" /></div>
                      <div className="flex items-center justify-between rounded-xl bg-white/[0.025] px-3.5 py-3"><span className="flex items-center gap-2.5 text-xs text-[#c3cdc6]"><CloudRain size={15} className="text-[#83c9ff]" /> Deteksi banjir</span><StatusPill active={latest?.floodDetected ?? false} onText="TERDETEKSI" offText="NORMAL" /></div>
                      <div className="flex items-center justify-between rounded-xl bg-white/[0.025] px-3.5 py-3"><span className="flex items-center gap-2.5 text-xs text-[#c3cdc6]"><Lightbulb size={15} className="text-[#f7d879]" /> Lampu jalan</span><StatusPill active={latest?.streetLightOn ?? false} onText="MENYALA" offText="MATI" /></div>
                      <div className="flex items-center justify-between rounded-xl bg-white/[0.025] px-3.5 py-3"><span className="flex items-center gap-2.5 text-xs text-[#c3cdc6]"><Activity size={15} className="text-[#d3b8ff]" /> Gerakan PIR</span><StatusPill active={latest?.pirDetected ?? false} onText="TERDETEKSI" offText="NORMAL" /></div>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-4"><span className="text-xs text-[#89968e]">LED RGB · GPIO19</span><StatusPill active={rgbLedOn} onText="MENYALA" offText="MATI" /></div>
                  </article>
                  <article className="dashboard-parking-card rounded-2xl border border-white/[0.08] bg-[#101714]/90 p-5 sm:p-6">
                    <div className="parking-card-header">
                      <div>
                        <h2 className="text-sm font-semibold">Ketersediaan slot parkir</h2>
                        <p className="mt-1 text-xs text-[#89968e]">Status seluruh area · Sensor IR pada setiap slot</p>
                      </div>
                      <div className="parking-capacity-summary">
                        <p className="parking-capacity-value">
                          {latest ? occupied : "—"} <span>/ 3 terisi</span>
                        </p>
                        <p className="parking-capacity-detail">
                          {latest ? `${3 - occupied} slot tersedia` : "Menunggu data sensor"}
                        </p>
                      </div>
                    </div>
                    <div className="parking-slot-grid">
                      {slots.map((slot) => (
                        <div
                          key={slot.name}
                          className={`parking-slot-tile ${
                            !latest ? "is-unknown" : slot.occupied ? "is-occupied" : "is-available"
                          }`}
                        >
                          <div className="parking-slot-heading">
                            <span className="parking-slot-indicator" aria-hidden="true" />
                            <span className="parking-slot-name">{slot.name}</span>
                          </div>
                          <span className="parking-slot-status">
                            {!latest ? "Belum ada data" : slot.occupied ? "Terisi" : "Kosong"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </article>
                  </div>
                </div>

                <div className="dashboard-sync-note flex flex-wrap items-center justify-between gap-3 px-1 text-[11px] text-[#7f8c83]">
                  <span className="flex items-center gap-2"><RefreshCw size={12} /> Sinkronisasi otomatis setiap 1,5 detik</span>
                  <span className="flex items-center gap-1">Maksimum 50 data tersimpan di MongoDB <ArrowDown size={12} /></span>
                </div>
              </>
            ) : page === "control" ? (
              <div className={`control-page-layout ${currentUser.role === "admin" ? "control-admin-layout" : ""}`}>
                <div className="control-page-context">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#15803d]">
                      {currentUser.role === "admin" ? "Smart City · Facility control" : "Smart Home · Device control"}
                    </p>
                    <h2 className="mt-2 text-xl font-semibold">
                      {currentUser.role === "admin" ? "Kendali fasilitas kota" : "Kendali perangkat rumah"}
                    </h2>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-[#64748b]">{pageCopy.control.description}</p>
                  </div>
                  <span className="control-scope-icon" aria-hidden="true">
                    {currentUser.role === "admin" ? <Radio size={22} /> : <Lightbulb size={22} />}
                  </span>
                </div>
                <div className="control-device-grid">
                {currentUser.role === "public" && (
                <article className="control-device-card rounded-2xl border border-white/[0.08] bg-[#101714]/90 p-5 sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${rgbLedOn ? "bg-[#b7f36b]/15 text-[#c5f78b]" : "bg-white/[0.06] text-[#9aa69e]"}`}><Lightbulb size={21} /></span>
                    <div><h2 className="text-sm font-semibold">Lampu RGB</h2><p className="mt-1 text-[11px] text-[#89968e]">LED biru · GPIO19</p></div>
                  </div>
                  <div className="my-6 flex items-center gap-4 rounded-xl border border-white/[0.06] bg-[#0b100d] p-4">
                    <span className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full border ${rgbLedOn ? "border-[#b7f36b]/40 bg-[#b7f36b]/[0.12] text-[#c9ff8c]" : "border-white/[0.08] bg-white/[0.025] text-[#59645c]"}`}><Lightbulb size={30} strokeWidth={1.2} /></span>
                    <div><p className="text-sm font-semibold">{rgbLedOn ? "Lampu menyala" : "Lampu mati"}</p><p className="mt-1 text-[11px] text-[#87948b]">Kontrol langsung dari web</p></div>
                  </div>
                  <button
                    onClick={() =>
                      void updateDeviceCommands({
                        rgbLedOn: !rgbLedOn,
                      })
                    }
                    disabled={loadingCommand}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold transition disabled:cursor-wait disabled:opacity-60 ${rgbLedOn ? "border border-white/[0.12] bg-white/[0.06] text-white hover:bg-white/[0.1]" : "bg-[#b7f36b] text-[#17200f] hover:bg-[#c7fa8a]"}`}
                  >
                    {loadingCommand ? <LoaderCircle size={15} className="animate-spin" /> : rgbLedOn ? <Check size={15} /> : <Lightbulb size={15} />}
                    {rgbLedOn ? "Matikan RGB" : "Nyalakan RGB"}
                  </button>
                </article>
                )}

                {currentUser.role === "admin" && (
                <article className="control-device-card rounded-2xl border border-white/[0.08] bg-[#101714]/90 p-5 sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f7d879]/10 text-[#f7d879]"><Lightbulb size={21} /></span>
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

                {currentUser.role === "public" && (
                <article className="control-device-card rounded-2xl border border-white/[0.08] bg-[#101714]/90 p-5 sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#83c9ff]/10 text-[#83c9ff]"><Gauge size={21} /></span>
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
              </div>
            ) : page === "gallery" ? (
              <GalleryContent />
            ) : page === "messages" ? (
              <section
                aria-labelledby="message-inbox-heading"
                className="message-inbox rounded-2xl border border-white/[0.08] bg-[#101714]/90 p-5 sm:p-6"
              >
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 id="message-inbox-heading" className="text-sm font-semibold">Inbox peringatan sensor</h2>
                    <p className="mt-1 text-xs text-[#89968e]">
                      Pesan dibuat saat sensor berubah menjadi kondisi peringatan.
                    </p>
                    <p className="mt-2 text-xs leading-5 text-[#64748b]">{pageCopy.messages.description}</p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={() => void markAllMessagesRead()}
                      className="action-success flex items-center gap-2 rounded-lg border border-white/[0.09] px-3 py-2 text-xs text-[#c2ccc5] hover:bg-white/[0.05]"
                    >
                      <CheckCheck size={14} /> Tandai semua dibaca
                    </button>
                  )}
                </div>
                {!messagesLoaded ? (
                  <div
                    className={`message-feedback ${error ? "is-error" : ""}`}
                    role={error ? "alert" : "status"}
                    aria-live="polite"
                  >
                    <span className="message-feedback-icon">
                      {error ? <WifiOff size={18} /> : <RefreshCw size={18} className="animate-spin" />}
                    </span>
                    <div>
                      <p className="text-sm font-medium">
                        {error ? "Pesan sensor belum dapat dimuat" : "Memuat pesan sensor"}
                      </p>
                      <p className="mt-1 text-xs leading-5">
                        {error || "Mengambil pesan terbaru dari server."}
                      </p>
                    </div>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex min-h-52 flex-col items-center justify-center gap-3 text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.04] text-[#829087]">
                      <MessageSquare size={21} />
                    </span>
                    <p className="text-sm text-[#c3cdc6]">Belum ada pesan sensor</p>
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
                          <span className={`mt-0.5 ${message.severity === "critical" ? "text-[#ff896f]" : message.severity === "warning" ? "text-[#f5b586]" : "text-[#b7f36b]"}`}>
                            <ShieldAlert size={18} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-sm font-medium text-[#eef4ef]">{message.title}</h3>
                              {!message.isRead && <span className="h-2 w-2 rounded-full bg-[#f45f57]" title="Belum dibaca" />}
                              <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[10px] uppercase tracking-wide text-[#98a49d]">{message.severity}</span>
                            </div>
                            <p className="mt-1.5 text-xs leading-5 text-[#a5b0a8]">{message.body}</p>
                            <p className="mt-2 text-[10px] text-[#758279]">{new Date(message.occurredAt).toLocaleString("id-ID")}</p>
                          </div>
                          {!message.isRead && (
                            <button
                              onClick={() => void markMessageRead(message._id)}
                              className="action-success self-start rounded-lg border border-white/[0.1] px-3 py-2 text-xs text-[#c7fa8f] hover:bg-white/[0.05]"
                            >
                              Tandai dibaca
                            </button>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            ) : (
              <div className="chat-workspace flex min-h-0 flex-1 flex-col gap-5">
                <article className="chat-console flex min-h-[420px] flex-1 flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101714]/90">
                  <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#b7f36b]/10 text-[#b7f36b]"><Bot size={20} /></span>
                      <div className="chat-heading-copy">
                        <h2 className="text-sm font-semibold">AI Monitoring ESP32</h2>
                        <p className="mt-1 text-[11px] text-[#89968e]">Konteks sensor terbaru dari MongoDB</p>
                        <p className="mt-1 text-[11px] leading-5 text-[#64748b]">{pageCopy.chat.description}</p>
                      </div>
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
                          ? "border-[#b7f36b]/20 bg-[#b7f36b]/[0.08] text-[#c7fa8f]"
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
                        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.04] text-[#b7f36b]"><MessageCircle size={22} /></span>
                        <h3 className="mt-4 text-sm font-medium">Tanyakan kondisi perangkat</h3>
                        <p className="mt-2 text-xs leading-5 text-[#89968e]">AI memahami pin, sensor, ambang, dan data ESP32. Snapshot terbaru dibaca dari server setiap kali Anda bertanya.</p>
                        <div className="mt-5 flex flex-wrap justify-center gap-2">
                          {["Bagaimana kondisi sensor sekarang?", "Apakah ada peringatan banjir?", "Slot parkir mana yang kosong?"].map((suggestion) => (
                            <button
                              key={suggestion}
                              type="button"
                              onClick={() => void sendChatMessageText(suggestion)}
                              disabled={chatLoading}
                              className="rounded-full border border-white/[0.08] px-3 py-2 text-[11px] text-[#aab5ad] hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-50"
                            >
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
                          className="rounded-full border border-[#b7f36b]/15 bg-[#b7f36b]/[0.06] px-3 py-1.5 text-[10px] text-[#c7fa8f] hover:bg-[#b7f36b]/10 disabled:cursor-not-allowed disabled:opacity-50"
                        >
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
                            ? "border-red-400/40 bg-red-400/15 text-red-300"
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

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] px-5 py-4 text-[10px] text-[#68756c] sm:px-8">
            <span>NOVENTRA · SMART HOME &amp; CITY</span>
            <span>MongoDB · ESP32 · Next.js</span>
          </footer>
        </div>
      </div>
    </main>
  );
}
