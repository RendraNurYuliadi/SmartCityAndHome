# Smart Home & City IoT

Noventra adalah aplikasi web monitoring dan kontrol untuk prototipe Smart Home & City. Aplikasi menerima telemetri ESP32, menyimpan hingga 50 pembacaan terbaru di MongoDB, menampilkan kondisi sensor dan peringatan, serta menyediakan kontrol perangkat dan chatbot AI.

Menu Galeri Noventra menampilkan dokumentasi prototipe proyek IoT Kelompok 3, profil empat anggota, dan sembilan foto proyek dari folder `public/images`.

## Tentang aplikasi

Tujuan aplikasi ini adalah menyatukan data sensor dan beberapa kendali perangkat ESP32 dalam satu dashboard web. Sistem prototipe memantau suhu, kelembapan, parkir, gerakan, cahaya, jarak, level air, dan getaran. ESP32 juga mengendalikan aktuator seperti palang, lampu jalan, lampu lalu lintas, servo suhu, pompa air, LED RGB, dan alarm.

Alamat web yang dikonfigurasi pada firmware saat ini adalah [smarcityandhome.vercel.app](https://smarcityandhome.vercel.app/). Aplikasi dapat dibuka melalui browser desktop maupun ponsel. Urutan awal aplikasi adalah splash screen sekitar lima detik, landing page, lalu tombol **Masuk ke dashboard** menuju formulir login. Form login menyediakan opsi **Ingat saya** untuk mempertahankan cookie sesi selama tujuh hari; jika tidak dicentang, sesi berakhir saat sesi browser ditutup. Urutan section landing page adalah Beranda, Overview, About, Services, Fitur, Galeri, FAQ, Contact, dan Footer. Overview dan Footer tetap menjadi section, tetapi tidak ditampilkan sebagai tautan navbar. Navbar sticky menyesuaikan tampilan desktop maupun ponsel dan menandai section aktif dengan pill hijau. Formulir Contact menyimpan pertanyaan ke inbox Pesan Kontak yang hanya dapat dibuka admin. Setelah login, aplikasi menampilkan animasi loading singkat sebelum dashboard. Pendaftaran akun ditutup; hubungi admin di 081292731092 untuk meminta akses. Tampilan memakai mode terang jika belum ada preferensi; pilihan mode terang/gelap disimpan di local storage dan digunakan pada splash screen serta halaman lainnya.

### Cara menggunakan web

1. Buka alamat web di atas, pilih **Masuk ke dashboard** pada landing page, lalu login. Form menyediakan placeholder email/password dan opsi **Ingat saya**; saat proses login, dialog validasi ditampilkan, lalu popup sambutan tertutup otomatis dalam enam detik. Untuk meminta akun, hubungi admin di 081292731092.
2. Status ESP32 **Terhubung** pada kartu ringkasan berarti sudah ada pembacaan tersimpan; cocokkan waktu pembaruan terakhir untuk melihat kapan data itu diterima.
3. Pilih menu di sidebar untuk berpindah halaman. Admin dapat membuka **Pesan Kontak** untuk membaca pertanyaan landing page dan membalas melalui email, serta memakai **Manage User** untuk membuka form tambah akun dan aksi Duplikat, Detail, Edit, atau Hapus pada tabel. Di ponsel, buka sidebar dengan tombol menu.
4. Gunakan **Perbarui data** untuk meminta data terbaru secara manual. Dashboard juga mengambil data otomatis setiap 1,5 detik.
5. Untuk mengubah keluaran perangkat, buka **Kontrol ESP32**. Akun public dapat mengendalikan LED RGB dan servo suhu; akun admin dapat mengendalikan lampu jalan dan pompa air.

### Menu, section, dan widget

#### Data Dashboard

Halaman ringkasan kondisi terbaru perangkat. Widget yang tersedia:

- **Kartu status ESP32 Smart City** menampilkan ID perangkat, status terhubung/menunggu data, dan waktu pembacaan terakhir yang diterima server.
- **Suhu udara** dan **Kelembapan** menampilkan pembacaan terbaru DHT11. Tanda `--` berarti data belum tersedia.
- **Parkir terisi** menampilkan jumlah kendaraan dan jumlah slot yang masih tersedia dari tiga slot.
- **Ketinggian air** menampilkan ketinggian dalam cm dan nilai ADC sensor; widget juga menunjukkan status pompa air.
- **Tren suhu & kelembapan** menggambarkan maksimal 50 pembacaan terbaru. Sumbu waktu mengikuti waktu data diterima server.
- **Status sensor** menampilkan kondisi getaran, banjir, lampu jalan, gerakan PIR, dan LED RGB.
- **Ketersediaan slot parkir** memperlihatkan status Slot A, B, dan C secara terpisah. Label slot A/B pada tampilan sudah mengikuti pemetaan khusus dashboard.
- **Sinkronisasi** di bagian bawah mengingatkan interval pembaruan dan batas penyimpanan pembacaan.

#### Kontrol ESP32

Kartu kendali mengikuti role:

- **Lampu RGB** hanya ditampilkan untuk public; tombol dapat menyalakan atau mematikan LED GPIO19.
- **Lampu jalan** hanya ditampilkan untuk admin; pilih **Otomatis** untuk mengikuti LDR, **Web ON** untuk menyalakan, atau **Web OFF** untuk mematikan.
- **Pompa air** hanya ditampilkan untuk admin. Pengaturan pompa hanya menyediakan satu waktu harian WIB, durasi 1–3600 detik, ambang ketinggian air 0–5 cm, serta status aktif jadwal. Pompa otomatis hanya menyala pada waktu yang ditentukan jika tinggi air mencapai atau melebihi ambang, lalu mati setelah durasi selesai.
- **Servo suhu** hanya ditampilkan untuk public; kontrol manual dapat mengikuti mode otomatis DHT11, membuka, atau menutup servo GPIO23.

Pada lampu jalan dan servo suhu, pilihan **Web ON/OFF** adalah override. Pilih **Otomatis** lagi untuk menyerahkan kendali ke sensor. Servo suhu hanya dapat dikontrol manual dari menu public dan tidak dapat dipicu lewat chatbot. Perubahan web diteruskan ke ESP32 melalui API; hasil fisiknya bergantung pada ESP32 dan koneksinya.

Role public mengendalikan RGB dan servo suhu dari menu ini. Role admin mengendalikan lampu jalan dan pompa air.

#### Notifikasi

Inbox notifikasi ini berisi peringatan yang dibuat ketika kondisi berubah menjadi aktif: banjir, level air yang belum memenuhi ambang pompa, getaran, gerakan PIR, suhu di atas 28 °C, atau seluruh slot parkir terisi. Setiap kartu menampilkan judul, rincian, waktu kejadian, tingkat keparahan, dan status sudah/belum dibaca. Badge di sidebar menunjukkan jumlah yang belum dibaca.

Gunakan **Tandai dibaca** pada sebuah pesan atau **Tandai semua dibaca** untuk memperbarui statusnya. Semua role yang login melihat inbox yang sama tanpa batas jumlah pesan. Peringatan dibuat saat transisi kondisi menjadi aktif, bukan pada setiap pembacaan selama kondisi tersebut masih aktif.

#### Pesan Kontak

Formulir Contact pada landing page menerima nama, email, kategori, subjek, dan pesan. Data divalidasi lalu disimpan di MongoDB. Inbox **Pesan Kontak** hanya tersedia untuk admin, menampilkan hingga 100 pesan terbaru, serta mendukung tandai dibaca dan membalas melalui email.

#### Chatbot AI

Chatbot menjawab pertanyaan tentang kondisi perangkat dan sensor. Tombol saran dapat mengisi pertanyaan contoh; kirim pertanyaan melalui kolom di bagian bawah. Setiap pertanyaan mengambil snapshot hingga lima pembacaan terbaru dari MongoDB. Pertanyaan ketersediaan parkir dijawab langsung dari data sensor; pertanyaan lain dikirim ke NVIDIA NIM, dengan satu model Free Endpoint cadangan bila model utama tidak menghasilkan teks. Jawaban mendukung Markdown.

Percakapan hanya disimpan sementara di halaman browser dan tidak menjadi arsip pesan sensor. Request hanya membawa delapan pesan percakapan terakhir (maksimal 1.200 karakter per pesan) agar chat panjang tidak membengkakkan konteks. Jika API key terkena rate limit/kuota atau ditolak, server mencoba key berikutnya yang diatur. Jika seluruh layanan gagal, UI menampilkan pesan bantuan singkat; detail teknis tetap dicatat di log server. Fitur ini membutuhkan setidaknya satu `NVIDIA_NIM_API_KEY_1` sampai `NVIDIA_NIM_API_KEY_5` pada server.

Chat memiliki rute deterministik untuk perintah lampu rumah/RGB dan lampu jalan, termasuk perintah singkat yang merujuk ke target pada pesan sebelumnya; target yang tidak jelas akan diklarifikasi tanpa mengubah perangkat. Status lampu dan parkir dijawab dari telemetry MongoDB dengan label dashboard yang benar, bukan ditebak model. Pertanyaan sensor lainnya tetap menggunakan RAG. Public dapat mengontrol RGB melalui chat; admin dapat mengontrol lampu jalan. Jika admin meminta kontrol RGB, chatbot memberi pengingat tanpa menjalankan perintah. Servo suhu tidak pernah dipicu lewat chatbot; hanya public yang dapat mengontrolnya secara manual dari menu Kontrol ESP32. Pesan konfirmasi menandakan perintah tersimpan, dan ESP32 menerapkannya saat polling berikutnya.

#### Galeri Noventra

Menampilkan pengenalan proyek, penjelasan kemampuan pantau/otomatisasi/kendali, sembilan foto prototipe beserta keterangannya, dan profil empat anggota Kelompok 3.

#### Elemen umum

- **Sidebar** berisi menu dashboard, kontrol, notifikasi, chatbot, dan galeri; admin juga melihat **Pesan Kontak** serta **Manage User**. Badge hitam **Notifikasi** tampil saat ada peringatan belum dibaca. Tombol minimalkan sidebar berada di sebelah kanan logo.
- **Header halaman** menunjukkan nama halaman, tombol tema, serta identitas akun dengan lebar tetap; nama yang panjang dipotong dengan elipsis.
- **Keluar** menampilkan konfirmasi beserta identitas akun sebelum sesi ditutup.
- **Perbarui data** meminta ulang data sensor, perintah, dan pesan.
- Tampilan responsif menyesuaikan layar desktop dan ponsel.

Tidak semua data yang dikirim firmware memiliki widget tersendiri. Jarak ultrasonik, status lampu lalu lintas, dan status palang tetap dikirim ke API/MongoDB, tetapi belum ditampilkan sebagai kartu khusus pada dashboard saat ini.

## Stack

- Node.js 20.9 atau lebih baru (proyek ini memakai Node.js 22).
- Next.js, React, Tailwind CSS, MongoDB Node.js Driver, Recharts, dan NVIDIA NIM untuk chatbot.
- MongoDB database: `smart_home_city`.
- Collections: `sensor_readings` (capped, maksimum 50 dokumen), `device_commands`, dan `contact_messages`. Jika `sensor_readings` sudah ada sebagai collection biasa, data lamanya dipertahankan dan aplikasi menggunakan `sensor_readings_latest50` sebagai collection capped.

## Skema MongoDB

`sensor_readings` memvalidasi setiap dokumen dengan skema MongoDB:

```json
{
  "deviceId": "esp32-smart-city",
  "recordedAt": "Date (waktu diterima server)",
  "temperatureC": "number | null",
  "humidityPercent": "number | null",
  "distanceCm": "number | null",
  "parking": {
    "slotAOccupied": "boolean",
    "slotBOccupied": "boolean",
    "slotCOccupied": "boolean",
    "occupied": "number",
    "available": "number"
  },
  "pirDetected": "boolean",
  "ldrRaw": "number",
  "streetLightOn": "boolean",
  "temperatureServoOpen": "boolean (opsional untuk firmware lama)",
  "waterLevelRaw": "number",
  "waterLevelCm": "number (opsional untuk firmware lama)",
  "pumpOn": "boolean (opsional untuk firmware lama)",
  "lowWaterAlert": "boolean (opsional untuk firmware lama)",
  "wateringStatus": "string (opsional untuk firmware lama)",
  "floodDetected": "boolean",
  "vibrationDetected": "boolean",
  "rgbLedOn": "boolean",
  "trafficLight": "green | yellow | red",
  "entryGateOpen": "boolean",
  "exitGateOpen": "boolean"
}
```

`device_commands` menyimpan status LED RGB, override opsional `streetLightOverride` dan `temperatureServoOverride`, serta konfigurasi pompa. Contoh field `pump`: `{"scheduleEnabled":true,"scheduleTime":"15:55","durationSeconds":10,"minWaterLevelCm":1}`. Pompa hanya dapat berjalan otomatis sesuai jadwal dan ambang air. Nilai override lampu jalan `true`/`false` memilih kontrol web; `null` mengembalikan perangkat ke mode otomatis sensor.

Pada dashboard, label Slot A dan Slot B ditukar: `parking.slotAOccupied` (IR A/GPIO36) ditampilkan sebagai Slot B, sedangkan `parking.slotBOccupied` (IR B/GPIO39) ditampilkan sebagai Slot A. Data mentah API dan jumlah total slot tidak berubah.

## Menjalankan lokal

1. Pastikan MongoDB berjalan dan dapat diakses.
2. Salin `.env.example` menjadi `.env.local`; sesuaikan `MONGODB_URI` dan `MONGODB_DB`, lalu ganti `AUTH_SESSION_SECRET` dengan rahasia acak minimal 32 karakter.
3. Instal dependensi dengan `npm install`.
4. Siapkan collections dengan `npm run db:setup`. Aplikasi juga membuat collections saat pertama kali menerima request.
5. Jalankan `npm run dev`, lalu buka `http://localhost:3000` pada komputer server. Untuk ESP32 lokal, gunakan IPv4 komputer tersebut (lihat `ipconfig`) dan port `3000`.

Di firmware untuk penggunaan lokal, isi `WIFI_SSID` dan `WIFI_PASSWORD`, lalu ubah alamat `192.168.1.10` pada `API_READINGS_URL` dan `API_COMMANDS_URL` menjadi IPv4 komputer Anda. ESP32 dan komputer harus berada pada Wi-Fi/jaringan yang sama. Firewall Windows mungkin perlu mengizinkan koneksi masuk untuk Node.js pada jaringan privat.

Collection pembacaan aktif adalah capped collection MongoDB dengan `max: 50`. Saat pembacaan baru masuk, MongoDB otomatis menimpa/mengeluarkan dokumen paling lama; tidak ada proses pembersihan berkala atau risiko penumpukan melewati batas 50. Data diurutkan menurut waktu penerimaan server.

## API

- `POST /api/readings` — menerima satu pembacaan sensor dari ESP32.
- `GET /api/readings?limit=50` — membaca paling banyak 50 data terbaru setelah login.
- `GET /api/commands` — membaca status LED, override perangkat, dan konfigurasi pompa untuk dashboard/ESP32.
- `POST /api/commands` — memerlukan login; admin dapat mengirim `streetLightOverride` atau satu objek konfigurasi `pump`, sedangkan public hanya dapat mengirim `rgbLedOn` atau `temperatureServoOverride`.
- `GET /api/messages` — memerlukan login; mengambil semua inbox dan jumlah pesan belum dibaca.
- `POST /api/messages` dengan `{"ids":["<message-id>"]}` atau `{"all":true}` — memerlukan login dan menandai pesan sudah dibaca.
- `POST /api/chat` — memerlukan login; public dapat mengontrol RGB dan admin dapat mengontrol lampu jalan. Servo suhu tidak dikendalikan lewat chatbot.
- `POST /api/auth/register` — pendaftaran ditutup; response `403` meminta pengguna menghubungi admin di 081292731092.
- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` — mengelola sesi login.
- `GET /api/admin/users` — memerlukan role admin; mengambil daftar akun tanpa mengirim hash password.
- `POST /api/admin/users` — memerlukan role admin; membuat akun dengan nama, email, password awal, dan role.
- `PATCH /api/admin/users` — memerlukan role admin; memperbarui nama atau role. Akun admin yang sedang dipakai tidak dapat diturunkan menjadi public.
- `DELETE /api/admin/users` — memerlukan role admin; menghapus akun lain. Akun yang sedang dipakai dan admin terakhir tidak dapat dihapus.

Pesan dibuat saat sensor berubah menjadi kondisi banjir, air tidak memenuhi ambang jadwal pompa, getaran, gerakan, suhu di atas 28 °C, atau parkir penuh. Dashboard memeriksa data dan badge pesan setiap 1,5 detik; membuka pesan menandainya sudah dibaca dan mengurangi angka badge.

Dashboard memeriksa API setiap 1,5 detik. ESP32 mengirim telemetri dan memeriksa perintah setiap 1 detik melalui task jaringan terpisah agar pengiriman data sensor tidak menahan kontrol web. Palang PIR dan ultrasonik kembali tertutup 3 detik setelah pemicunya berhenti. Override web untuk lampu jalan atau servo suhu serta konfigurasi pompa diterapkan setelah perintah diterima; mode otomatis sensor tetap tersedia. Polling ini juga kompatibel dengan deployment serverless Vercel tanpa koneksi WebSocket permanen.

## Chatbot NVIDIA NIM

Chatbot mengirim permintaan langsung ke [NVIDIA NIM Chat Completions API](https://docs.api.nvidia.com/nim/reference/llm-apis). Model dibatasi ke daftar chat **Free Endpoint** yang diverifikasi dari katalog NVIDIA: `nvidia/nemotron-3.5-lightning-30b-a3b` (default), `nvidia/nemotron-3.5-bolt-e4b`, `nvidia/nemotron-3-ultra-550b-a55b`, `stepfun-ai/step-5-preview`, dan `z-ai/glm-5.3-flash`. Pilih dengan `NVIDIA_NIM_MODEL`. Label “Free Endpoint” adalah filter katalog; model ID NIM tidak memakai akhiran `/free`.

Atur hingga lima API key secara berurutan. Jika NVIDIA NIM menolak key (401/403) atau melaporkan kuota/rate limit (429 atau kode limit yang dikenali), server mencoba key berikutnya untuk permintaan yang sama. Setiap permintaan baru mulai lagi dari key pertama; jika batas habis, key tersebut akan dilewati lagi pada permintaan berikutnya. Key yang kosong dilewati.

Di Vercel → Project → Settings → Environment Variables, tambahkan `NVIDIA_NIM_API_KEY_1` hingga `NVIDIA_NIM_API_KEY_5` sesuai key yang dimiliki, dan `NVIDIA_NIM_MODEL` (opsional). Jangan tambahkan prefix `NEXT_PUBLIC_`. Pilih environment yang dipakai, simpan, lalu redeploy. Untuk lokal, isi variabel yang sama pada `.env.local` dan restart server. File `.env.example` menunjukkan nama semua variabel; tempel key hanya ke environment privat, bukan ke Git, browser, firmware, atau chat.

Key tambahan tidak menjamin penambahan kuota: NVIDIA dapat menerapkan limit pada akun/proyek yang sama, sehingga semua key tetap bisa terkena batas bersama. Gunakan hanya key yang diizinkan untuk proyek/akun tersebut.

Key hanya dibaca server-side; tidak pernah dikirim ke browser. Setiap pertanyaan mengambil lima pembacaan ESP32 terbaru langsung dari MongoDB sebelum prompt dikirim. Prompt juga menjelaskan semua variabel, pin, logika sensor, dan ambang firmware.

Custom system prompt chatbot dapat diedit di `src/lib/chat-prompt.ts`. Instruksi format jawabannya menggunakan Markdown; dashboard merender heading, teks tebal, daftar, tabel, dan blok kode dengan styling khusus.

API dashboard memerlukan sesi login dengan cookie `HttpOnly`, `SameSite=Lax`, dan role yang diverifikasi server. Cookie sesi tidak persisten secara default; opsi **Ingat saya** menetapkan masa cookie menjadi tujuh hari. Password user disimpan sebagai hash scrypt. Pendaftaran akun melalui API publik ditutup; akun baru dibuat oleh admin. ESP32 tetap memakai `POST /api/readings` untuk mengirim telemetri dan `GET /api/commands` untuk mengambil perintah agar firmware yang ada tetap kompatibel.

## Deploy ke Vercel

1. Untuk deployment baru atau pembaruan, push folder proyek ke repository Git dan impor/pilih repository tersebut di Vercel.
2. Siapkan MongoDB yang bisa diakses publik dari Vercel, misalnya MongoDB Atlas. URI `mongodb://localhost:27017` hanya berlaku di komputer lokal dan **tidak dapat dipakai dari Vercel**.
3. Isi Vercel Project → Settings → Environment Variables:
   - `MONGODB_URI`: connection string Atlas.
   - `MONGODB_DB`: `smart_home_city`.
   - `AUTH_SESSION_SECRET`: rahasia acak minimal 32 karakter; buat dengan `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`. Gunakan nilai berbeda untuk lokal dan Vercel, jangan commit atau bagikan.
   - `NVIDIA_NIM_API_KEY_1` sampai `NVIDIA_NIM_API_KEY_5`: API key NVIDIA NIM (server-side; isi key yang dimiliki, tanpa prefix `NEXT_PUBLIC_`).
   - `NVIDIA_NIM_MODEL`: ID model NVIDIA NIM dari daftar Free Endpoint yang diizinkan; default `nvidia/nemotron-3.5-lightning-30b-a3b`.
4. Pastikan akses jaringan/IP Vercel ke MongoDB diizinkan. Untuk database lama, jalankan `npm run db:migrate-readings` jika validator readings masih lama dan `npm run db:migrate-pump` untuk skema perintah pompa baru, dengan `MONGODB_URI` produksi dan akun yang memiliki izin `collMod`, sebelum mengaktifkan API versi baru. Setelah migrasi, deploy; akun runtime aplikasi tidak memerlukan izin tersebut.
5. Pastikan `API_READINGS_URL` dan `API_COMMANDS_URL` pada firmware menunjuk ke domain deployment HTTPS, lalu set `API_USE_HTTPS` ke `1`. Firmware saat ini dikonfigurasi ke `https://smarcityandhome.vercel.app`.
6. Untuk membuat admin pertama, jalankan `npm.cmd run auth:create-admin` pada terminal interaktif Windows dengan `MONGODB_URI` yang mengarah ke database deployment serta `AUTH_SESSION_SECRET` lokal yang sudah diatur. Password dimasukkan tanpa ditampilkan; perintah ini juga dapat mempromosikan akun public yang sudah terdaftar.

## Menghubungkan ESP32

Kode firmware terbaru yang mencakup kontrol pompa ada di `Code_iot_esp_32.txt`. Untuk upload melalui Arduino IDE, salin kode tersebut ke sketch bernama `Code_iot_esp_32.ino`, lalu isi `WIFI_SSID` dan `WIFI_PASSWORD` di bagian atas sketch. ESP32 klasik memerlukan jaringan Wi-Fi 2,4 GHz.

1. Pasang library ArduinoJson, DHT sensor library, LiquidCrystal I2C, dan ESP32Servo di Arduino IDE.
2. Isi nama Wi-Fi 2,4 GHz dan password pada konstanta `WIFI_SSID` dan `WIFI_PASSWORD` di file sketch.
3. Buka sketch `Code_iot_esp_32.ino` yang telah disiapkan dari kode terbaru di atas.
4. Pilih board dan port ESP32, lalu upload.
5. Pastikan ESP32 tersambung ke internet. Kontrol lampu jalan, pompa, dan servo suhu mengikuti role serta konfigurasi masing-masing pada menu Kontrol ESP32 di dashboard.

Untuk mengganti Wi-Fi, edit nilai `WIFI_SSID` dan `WIFI_PASSWORD` di file sketch. Jangan publikasikan sketch yang berisi kredensial Wi-Fi.

Firmware mempertahankan sensor yang sudah ada pada sketch awal (ultrasonik, PIR, IR parkir, LDR, water-level, SW-420, DHT11, servo, buzzer, dan LCD) serta mengirim nilainya ke API. GPIO32 yang sebelumnya dipakai lampu lalu lintas kini digunakan sebagai relay pompa, sehingga telemetry `trafficLight` bersifat opsional. Servo palang kembali ke posisi awal 3 detik setelah pemicu sensor berhenti; servo suhu dan lampu jalan memiliki mode otomatis serta override web. Kontrol pompa hanya memakai jadwal WIB, pemeriksaan ambang air, dan durasi nyala yang dikonfigurasi melalui dashboard.

ESP32 klasik hanya mendukung Wi-Fi 2,4 GHz. Jika jaringan yang dipilih hanya berjalan pada 5 GHz, aktifkan/pilih SSID 2,4 GHz dari router atau hotspot; jaringan 2,4 GHz dan 5 GHz boleh memakai nama berbeda.

> Mode HTTPS firmware saat ini memakai `WiFiClientSecure::setInsecure()` untuk memudahkan pengujian. Sebelum penggunaan produksi, sebaiknya validasi sertifikat server menggunakan `setCACert()` dan root CA yang sesuai.
