# EcoChem Escape 3D

Simulasi escape room 3D literasi keselamatan kimia rumah tangga. Pemain menuntaskan tiga ruangan berurutan (Dapur Indikator, Bengkel Minyak Bekas, Kabinet Asam & Ventilasi) lalu menyelesaikan di Vault. Setiap ruangan dilengkapi Profesor Mizou — tutor AI Socratic yang memberi petunjuk bertingkat tanpa langsung mengungkapkan jawaban penuh.

## Stack

- Vite + TypeScript (strict)
- Three.js r188 (renderer 3D)
- UI vanilla TypeScript + CSS (tanpa framework)
- Vitest (unit), Playwright tersedia untuk E2E
- Serverless `/api/mizou` untuk Vercel (API key di env var, prompt di sisi server)

## Mulai secara lokal

```bash
npm install
npm run dev
# buka http://localhost:5173
```

Build produksi:

```bash
npm run build
npm run preview
```

Unit test:

```bash
npm test
```

## Variabel lingkungan (untuk fitur AI tutor)

Buat file `.env` dari `.env.example` dan isi:

```
AI_API_KEY=sk-...
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
```

(`OPENAI_API_KEY` juga diterima sebagai alias untuk `AI_API_KEY`.)

Di Vercel, tambahkan variabel sama di **Project Settings → Environment Variables**. Endpoint serverless ada di `api/mizou.js` dan hanya menerima `POST` dengan JSON `{message, history, context}`. Klien meminta `Accept: text/event-stream` sehingga balasan dialirkan bertahap (SSE); permintaan non-stream tetap didukung. Sistem prompt dan penguncian API key berada di sisi server; klien tidak pernah melihat kunci API.

Bila endpoint AI gagal (timeout, 429, 503, jaringan putus), gelembung jawaban menampilkan pesan kesalahan yang jelas beserta tombol **Coba lagi**; jawaban parsial yang sudah terkirim tetap dipertahankan.

## Kontrol

- Keyboard: panah kiri/kanan/atas/bawah untuk bergerak, `E` atau `Space` untuk berinteraksi dengan stasiun terdekat.
- Layar sentuh: D-pad muncul otomatis pada layar sentuh / lebar layar ≤ 860 px; tombol interaksi besar muncul di bawah tengah saat ada stasiun terdekat.
- Semua tombol ≥ 44 px dan memiliki indikasi fokus yang jelas.

## Aksesibilitas & bahasa

- Bahasa Indonesia dan Inggris, tersedia juga mode bilingual (ID/EN bertumpak).
- Teks pendamping selalu disertakan bersama warna indikator (mis. pembalut kol), jadi warna bukan satu-satunya pembawa makna.
- Semua teks fugg di-escape dan disisipkan via `textContent`; tidak ada `innerHTML` dari konten AI.

## Privacy & disclaimer

- Pertanyaan tutor dikirim ke AI server-side. Jangan memasukkan data pribadi.
- Tidak ada akun, papan peringkat, multiplayer, suara, atau VR.
- Game ini simulasi edukatif, bukan panduan pembuatan sabun untuk kulit atau jualan, dan bukan pengganti pelatihan K3 resmi.

## Struktur proyek

```
src/game/        logika domain (kimia, simulasi, state, i18n, tutor)
src/scene/       engine Three.js + dunia 3D + label stasiun
src/ui/          shell, HUD, modal, panel stasiun, skrip CSS
api/mizou.js     endpoint serverless tutor AI
tests/           unit test (kimia, state, i18n, tutor/skrip)
```

## Lisensi

Simulasi edukatif.
