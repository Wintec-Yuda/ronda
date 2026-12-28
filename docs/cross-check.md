# Ronda: periksa silang

| Story | Layar              | Endpoint                                                        | Data                          |
| ----- | ------------------ | --------------------------------------------------------------- | ----------------------------- |
| S1    | /                  | Toko Contoh (fungsi)                                            | daftar alamat di sample-shop  |
| S2    | /                  | Toko Contoh (fungsi)                                            | hasil di memori browser       |
| S3    | /findings/:slug    | -                                                               | isi di modul findings         |
| S4    | /local, /local/new | GET dan POST /api/local/targets                                 | targets.json, runs.json       |
| S4    | /local/:id         | GET, PATCH, DELETE /api/local/targets/{id}                      | ketiga file                   |
| S5    | /local/:id         | PUT dan DELETE /api/local/targets/{id}/secrets                  | secrets.json                  |
| S6    | /local/:id         | POST, PATCH, DELETE /api/local/targets/{id}/endpoints           | targets.json                  |
| S7    | /local/:id         | GET dan POST /api/local/targets/{id}/runs, POST .../runs/stop   | runs.json                     |
| S8    | /local/:id         | PATCH /api/local/targets/{id} (login), POST .../runs            | targets.json, runs.json       |

## Status yang dijalankan sistem
| Perpindahan        | Pemicu                                                        |
| ------------------ | ------------------------------------------------------------- |
| running -> done    | alamat terakhir selesai                                       |
| running -> stopped | lewat 5 menit, atau Ronda dimatikan (dicek saat dibaca lagi)  |
| running -> failed  | panggilan pertama tidak tersambung                            |

## Bolong yang ditemukan
- [x] error-details bisa salah menuduh katalog yang teksnya memuat kata SQL -> hanya balasan error yang diperiksa (rules.md)
- [x] Aplikasi Supabase membaca data lewat POST, jadi alat yang hanya bisa GET tidak berguna di sana -> POST yang dipastikan hanya membaca
- [x] Data khusus pemilik toko tidak bisa diperiksa: tidak ada penguji yang boleh melihatnya -> akun admin opsional
- [x] Status running di file bisa macet kalau Ronda mati -> yang berjalan hanya diingat di memori
- [x] Penanda yang sama dengan id akan muncul di pesan 404 dan dituduh bocor -> ditolak saat disimpan
- [x] Aplikasi yang diuji punya 30 fungsi baca, terlalu banyak untuk diisi satu per satu -> impor daftar yang dibuat AI dari kode
- [x] /local ikut dibekukan saat build dan selalu 404 -> header dibaca dulu, jadi dinilai di setiap permintaan
- [x] Data kosong yang hanya boleh dilihat admin selalu "belum jelas", padahal yang lain sudah ditolak -> dianggap aman kalau semua yang lain ditolak
- [x] Jam seperti "10:30:15" dikira jejak kode -> harus ada nama file sebelum nomor barisnya
