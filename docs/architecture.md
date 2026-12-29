# Ronda: arsitektur

Bentuk: satu aplikasi Next.js, tanpa database dan tanpa microservice.

## Keputusan dan alasannya
- Demo berjalan sepenuhnya di browser pengunjung. Versi online tidak punya API, jadi tidak bisa disuruh memanggil situs orang.
- Toko Contoh adalah fungsi biasa: menerima request, mengembalikan balasan. Hitungan batas login tidak bergantung pada server hosting.
- Pemeriksa menerima fungsi send(request). Demo memberinya Toko Contoh, versi laptop memberinya pemanggil HTTP. Aturan penilaiannya satu.
- Versi laptop memanggil target dari server Next.js, bukan dari browser, supaya token tidak berada di halaman dan tidak terhalang CORS.
- Penyimpanan berupa file, karena hanya satu orang dan maksimal ratusan baris.
- API Ronda sendiri tidak didokumentasikan sebagai OpenAPI: yang memakainya hanya halaman Ronda. Daftarnya tetap ada di api.md.

src/
  app/                 halaman dan route, tipis
    api/local/         hanya hidup di versi laptop
  modules/
    check/             aturan di rules.md: membaca balasan, menilai, lima jenis temuan. Murni, tanpa jaringan dan file
    sample-shop/       Toko Contoh versi bocor dan aman, beserta daftar alamat dan aturannya
    lessons/           daftar pelajaran, dan latihan tiap pelajaran di foldernya sendiri
    findings/          isi halaman penjelasan, perintah bukti, laporan untuk AI, dan laporan HTML
    target/            target, token, alamat. service + repository (file)
    run/               bukti kepemilikan, menjalankan pemeriksaan, menyimpan hasil, menghentikan
    assistant/         alur LangGraph dan penghubung Gemini
  shared/              format error, penjaga mode laptop

## Aturan antar modul
- check tidak mengenal modul lain. sample-shop, findings, dan run memakai tipe dari check.
- Token hanya dibaca target.repository, dan hanya diminta oleh run.
- run/http-sender.ts satu-satunya tempat yang memanggil target. Semua batas di rules.md dipasang di sana.
- assistant/ask-gemini.ts satu-satunya tempat yang memanggil AI. Mengganti penyedia berarti mengganti satu file.
- Halaman demo tidak boleh mengimpor target, run, atau assistant.

## Alur AI
plan (AI) -> review (manusia) -> check (kode) -> explain (AI) -> selesai, atau review lagi untuk tes lanjutan, paling banyak satu kali.
- LangGraph dipakai karena alurnya harus berhenti menunggu persetujuan, lalu bisa dilanjutkan dari langkah yang gagal.
- Rencana yang disetujui disimpan lewat jalur impor biasa, jadi semua pengecekannya tetap berlaku.
- check memakai pemeriksa yang sama dengan tombol Periksa. AI tidak bisa mengubah hasilnya.
- Paket LangGraph tidak dibungkus Next.js (serverExternalPackages), karena memuat paket opsional yang tidak dipasang.

## Penjaga mode laptop
/local dan /api/local dibalas 404, kecuali semuanya benar:
- RONDA_LOCAL=1, dan tidak sedang berjalan di Vercel.
- Host di request adalah localhost atau 127.0.0.1.
Server dinyalakan khusus untuk 127.0.0.1, jadi perangkat lain di WiFi yang sama tidak bisa membukanya.
Request yang mengubah data juga harus berasal dari halaman Ronda sendiri (Origin dicek), kalau tidak dibalas 403.
