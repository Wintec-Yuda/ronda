# Ronda

Siapa bisa melihat data siapa di API-mu? Ronda membuka alamat yang sama sebagai Ani, Budi, dan tamu, lalu menunjukkan siapa yang melihat lebih dari haknya.

- **Versi online**: memeriksa API toko contoh, langsung di browser. Tidak meminta alamat atau token.
- **Versi laptop**: memeriksa API milikmu yang berjalan di laptop yang sama.

## Memeriksa aplikasimu

1. Jalankan aplikasimu di laptop dengan dua akun uji.
2. Nyalakan Ronda, lalu buka http://127.0.0.1:3600/local

   ```bash
   npm run local
   ```

3. Tambah target dan isi token Ani dan Budi. Token disalin dari tab Network di browser setelah masuk.
4. Isi alamatnya. Kalau banyak, pakai **Impor daftar dari AI**: salin prompt, tempel ke AI yang bisa membaca kodemu, lalu tempel jawabannya.
5. Klik **Periksa**. Kalau ada yang bocor, klik **Salin laporan untuk AI**, perbaiki, lalu periksa lagi.

Token dan hasil ada di folder `.ronda/`, tidak masuk git.

Belum punya aplikasi untuk dicoba? Jalankan toko contoh sebagai server sungguhan. Token ujinya tampil di terminal.

```bash
npm run shop -- leaky 3700
```

## Batasnya

- Hanya server di laptop yang sama. Situs di internet ditolak.
- Hanya alamat yang membaca data. Aksi yang mengubah data, GraphQL, halaman web, dan APK tidak diperiksa.
- Hasil bersih berarti alamat di daftarmu sesuai aturannya, bukan berarti seluruh aplikasi aman.

## Mengembangkan

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

Dokumennya ada di `docs/`, mulai dari `requirements.md`. Cara menilai sebuah alamat ada di `docs/rules.md`.
