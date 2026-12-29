# Ronda: rencana rilis

Yang paling berisiko: salah menuduh API yang aman. Karena itu penilaiannya dikerjakan dan dites paling dulu.

## Milestone
M0 Jalur tipis      halaman /, dua versi Toko Contoh, tombol Periksa, temuan other-users-data dan guest-access (S1, S2)
                    Selesai kalau: versi bocor menunjukkan 2 temuan itu, versi aman 0, dan setiap baris "Hasil per alamat" di rules.md punya tes.
M1 Demo lengkap     exposed-fields, login-limit, error-details, dan semua jebakan (S2)
                    Selesai kalau: angkanya sama persis dengan tabel "Hasil yang harus keluar" di api.md.
M2 Siap online      lima halaman penjelasan, state layar, tampilan ponsel, halaman 404 (S3)
                    Selesai kalau: hasil build online tidak punya /local dan /api/local yang aktif.
                    Membuat repo GitHub dan deploy menunggu izin.
M3 Versi laptop     target, token, alamat, periksa, hentikan (S4-S8)
                    Selesai kalau: Toko Contoh yang dijalankan sebagai server di laptop memberi angka yang sama dengan demo,
                    alamat di luar laptop ditolak, dan token tidak ada di balasan API, hasil, maupun log.
M4 Aplikasi asli    satu aplikasi Supabase versi lokal
                    Selesai kalau: satu aturan akses yang sengaja dirusak di salinan uji ketahuan, dan hasilnya bersih setelah dipulihkan.

M5 Versi general    akun bebas, API online dengan bukti, OpenAPI, tingkat temuan, CORS (S4, S5, S9)
                    Selesai kalau: data versi lama tetap terbaca, dan API online tanpa bukti tidak pernah menerima token.
M6 Dibantu AI       alur LangGraph dengan persetujuan (S10)
                    Selesai kalau: alur penuh jalan dengan AI sungguhan, dan semuanya tetap bisa dipakai tanpa key.
M7 Tabel dan bukti  tabel akun x alamat, perintah bukti, perbandingan, laporan, halaman target bertab (S7)
                    Selesai kalau: setiap perintah bukti benar-benar mengulang kebocorannya, dan mengganti versi bocor ke aman tertulis beres.

Setiap milestone ditunjukkan dulu sebelum lanjut.

## Env
| Nama        | Online       | Laptop |
| ----------- | ------------ | ------ |
| RONDA_LOCAL | tidak diisi  | 1      |
| GEMINI_API_KEY | tidak diisi | boleh kosong, di .env.local |
| GEMINI_MODEL | tidak diisi | boleh kosong |

## Kalau versi online bermasalah
Kembalikan ke deploy sebelumnya. Tidak ada data yang perlu dipulihkan.

## Hasil, 29 Desember 2026
- M0 dan M1 selesai: versi bocor 5 temuan, versi aman 0 temuan dan 0 "belum jelas", 37 dan 33 panggilan.
- M2 selesai di laptop. Repo publik, deploy menunggu izin.
- M3 selesai: Toko Contoh lewat jaringan memberi angka yang sama, alamat luar ditolak, token hanya ada di secrets.json.
- M4 selesai dengan satu aplikasi Supabase milik sendiri, versi lokal, 30 fungsi baca: 0 bocor, 2 belum jelas karena datanya kosong, 28 aman.
  Di salinan yang dua aturannya sengaja dirusak, tepat dua fungsi itu yang ketahuan.
  Yang belum diperiksa: fungsi yang mengubah data, foto, dan server Supabase yang sebenarnya.
- M5 selesai lewat tes otomatis dan browser. API online baru dites dengan server tiruan, belum dengan server sungguhan.
- M6 selesai: alur penuh jalan dengan Gemini sungguhan pada Toko Contoh.
- M7 selesai: 4 perintah bukti dijalankan dan semuanya mengulang kebocorannya. Bocor ke aman: 4 beres. Aman ke bocor: 4 baru.
