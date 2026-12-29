# Ronda

Belajar pentesting, satu tes satu waktu. Tiap tes punya empat langkah: kenali, serang toko contoh, lihat versi yang menahannya, lalu perbaiki kodemu. Isinya 19 tes: **SQL injection**, **XSS**, **rate limit**, **CORS**, **IDOR**, **login dan token**, **hak admin**, **mass assignment**, **CSRF**, **SSRF**, **unggah file**, **data bocor**, **header keamanan**, **akal-akalan harga**, **klik bersamaan**, **notifikasi pembayaran**, **lupa password**, **prompt injection**, dan **paket berbahaya**. Jalankan `npm run local`, lalu buka http://127.0.0.1:3600.

Serangannya hanya mengenai data karangan: database dan login contoh di memori, dan halaman di bingkai terkurung tanpa akses internet.

## Pemeriksa akses API

Ada di `/access`. Siapa bisa melihat data siapa di API-mu? Ronda membuka alamat yang sama sebagai beberapa akun dan sebagai tamu, lalu menunjukkan siapa yang melihat lebih dari haknya.

Yang dicari: data orang lain terbuka, tamu masuk tanpa login, kolom rahasia ikut terkirim, izin situs lain terlalu longgar, login tanpa batas percobaan, dan pesan error yang membuka isi server.

- **Demo**: memeriksa API toko contoh, langsung di browser. Tidak meminta alamat atau token.
- **Mode laptop**: memeriksa API milikmu, yang lokal maupun yang online.

## Memeriksa API-mu

1. Pasang dan nyalakan, lalu buka http://127.0.0.1:3600/local

   ```bash
   npm install
   ```

   ```bash
   npm run local
   ```

2. Tambah target, misalnya `http://localhost:3000` atau `https://api.domainmu.com`. API online perlu dipasangi satu file kecil dulu, sebagai bukti bahwa itu milikmu.
3. Tambah akun uji, sebaiknya dua, dengan nama bebas. Tokennya disalin dari tab Network di browser setelah masuk.
4. Isi alamatnya dan siapa yang boleh melihat. Bisa diketik, diimpor dari OpenAPI, atau disusun AI.
5. Klik **Periksa**. Hasilnya tabel akun x alamat. Buka barisnya untuk melihat bukti dan perintah untuk mengulanginya.
6. Perbaiki, lalu periksa lagi. Ronda menyebut mana yang beres dan mana yang baru. Laporannya bisa diunduh.

Token dan hasil ada di folder `.ronda/`, tidak masuk git.

Belum punya API untuk dicoba? Jalankan toko contoh sebagai server sungguhan. Token ujinya tampil di terminal.

```bash
npm run shop -- leaky 3700
```

## Dibantu AI (opsional)

AI menyusun rencana dari dokumentasimu, kamu menyetujui, Ronda memeriksa, lalu AI menjelaskan hasilnya. Bocor atau tidaknya selalu diputuskan oleh kode, bukan AI.

Buat file `.env.local`, isi key dari [Google AI Studio](https://aistudio.google.com/apikey), lalu nyalakan ulang:

```
GEMINI_API_KEY=
```

Teks yang kamu tempel, nama akun uji, dan ringkasan hasil dikirim ke Gemini. Token akun dan isi balasan API tidak ikut. Di paket gratis, Google boleh memakai yang dikirim untuk mengembangkan produknya.

## Batasnya

- Hanya untuk API milikmu, atau yang kamu diizinkan mengujinya.
- API online hanya dibaca (GET), pelan, dan tanpa percobaan login berulang.
- Hanya alamat yang membaca data. Aksi yang mengubah data, GraphQL, halaman web, dan APK tidak diperiksa.
- Hasil bersih berarti alamat di daftarmu sesuai aturannya, bukan berarti seluruh aplikasi aman.

## Mengembangkan

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

Dokumennya ada di `docs/`, mulai dari `requirements.md`. Cara menilai sebuah alamat ada di `docs/rules.md`.
