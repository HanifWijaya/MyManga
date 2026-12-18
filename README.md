# Personal Manga Reader

Web app pribadi untuk membaca Manga (Jepang), Manhwa (Korea), dan Manhua (China).
Data dan gambar diambil langsung dari [MangaDex API](https://api.mangadex.org), dengan Comick sebagai sumber tambahan di hasil pencarian.
Tidak ada database dan tidak ada login: riwayat baca dan bookmark disimpan di browser (localStorage).

## Fitur

- Katalog dengan filter tipe (Manga / Manhwa / Manhua), urutan (Populer, Terbaru, Rating), dan halaman.
- Pencarian judul dari MangaDex + Comick.
- Halaman detail: sinopsis, daftar chapter, cari chapter, urutkan naik/turun.
- Reader: mode Webtoon (scroll) dan Paged, mode hemat data (Data Saver), tema black/dark/sepia, fullscreen, pindah chapter.
- Riwayat baca ("Continue Reading") dan Library (bookmark), tersimpan di browser.
- Bisa dipasang sebagai PWA (`public/manifest.webmanifest`).
- Proxy gambar yang tetap jalan walau DNS diblokir ISP (lihat [Cara kerja](#cara-kerja)).

## Teknologi

- [Next.js 16](https://nextjs.org) (App Router) + React 19 + TypeScript
- Tailwind CSS 4
- Ikon: `lucide-react`

## Instalasi

Kebutuhan:

- Node.js **20.9 atau lebih baru** (dites dengan Node 24)
- [pnpm](https://pnpm.io) (repo ini memakai `pnpm-lock.yaml`)

```bash
# 1. Pasang dependency
pnpm install

# 2. Jalankan mode development
pnpm dev
```

Buka http://localhost:3000.

Tidak perlu file `.env` atau API key: MangaDex dan Comick dipakai tanpa autentikasi.

### Build untuk produksi

```bash
pnpm build
pnpm start
```

### Script

| Perintah     | Fungsi                                   |
|--------------|------------------------------------------|
| `pnpm dev`   | Server development dengan hot reload     |
| `pnpm build` | Build produksi                           |
| `pnpm start` | Menjalankan hasil build                  |
| `pnpm lint`  | ESLint (belum jalan: `eslint.config.mjs` belum ada) |

## Struktur folder

```
app/
  page.tsx                          Beranda: katalog, pencarian, update terbaru
  manga/[id]/page.tsx               Detail manga + daftar chapter
  read/[mangaId]/[chapterId]/       Halaman reader
  bookmarks/page.tsx                Library (bookmark)
  history/page.tsx                  Riwayat baca
  api/proxy/route.ts                Proxy gambar (cover & halaman chapter)
components/                         Komponen UI (ReaderClient, MangaCard, Navbar, ...)
lib/
  api/mangadex.ts                   Client MangaDex: cache, throttle, retry, fallback IP
  api/comick.ts                     Pencarian Comick
  api/index.ts                      Fungsi yang dipakai halaman (gabungan sumber)
  storage.ts                        Riwayat & bookmark di localStorage
  types.ts                          Tipe data bersama
public/                             Ikon dan manifest PWA
```

## Cara kerja

**Alur data.** Halaman dirender di server (Server Components). Server memanggil MangaDex, lalu mengirim HTML ke browser. Hanya bagian interaktif (reader, bookmark, riwayat) yang jalan di browser.

**Batas request MangaDex.** MangaDex membatasi sekitar 5 request per detik. `lib/api/mangadex.ts` memberi jeda 220 ms antar request, menyimpan hasil di memori beberapa menit (detail 3 menit, halaman chapter 4 menit, katalog 2 menit), dan mencoba ulang sekali jika diminta menunggu ≤ 5 detik. Jika tetap kena batas, halaman detail dan reader menampilkan pesan "Rate Limit".

**Proxy gambar (`/api/proxy`).** Semua cover dan halaman chapter lewat `/api/proxy?url=...&fallback=...`. Proxy ini:

- mengirim header yang diterima server gambar MangaDex dan Comick;
- jika DNS lokal diblokir, mencari IP lewat DNS-over-HTTPS Cloudflare (1.1.1.1), lalu memakai IP cadangan MangaDex;
- mencoba URL `fallback` (misalnya versi Data Saver) jika URL utama gagal;
- menampilkan gambar "Image Unavailable" jika semuanya gagal.

Panggilan API MangaDex memakai cara serupa: jika `fetch` biasa gagal, request dikirim langsung ke IP MangaDex selama 10 menit.

**Chapter.** Hanya chapter berbahasa Inggris yang diambil, maksimal 2000 entri per judul. Jika satu nomor chapter diunggah beberapa grup, yang bisa dibaca langsung di MangaDex diutamakan. Chapter yang hanya ada di situs resmi (misalnya MangaPlus) ditandai "External" dan membuka situs tersebut.

**Data pengguna.** Riwayat (maksimal 50 judul) dan bookmark hanya ada di browser yang dipakai. Menghapus data browser akan menghapusnya, dan data tidak tersinkron antar perangkat.

## Catatan

- Untuk pemakaian pribadi. Konten milik MangaDex, para scanlator, dan penerbit aslinya.
- Jika di-deploy ke URL publik, siapa pun bisa memakai `/api/proxy`. Batasi host yang diizinkan sebelum membukanya ke internet.
- Belum ada test otomatis.
