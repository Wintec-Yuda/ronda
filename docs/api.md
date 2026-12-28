# Ronda: kontrak API

Error memakai RFC 9457 (application/problem+json) ditambah code dan errors per field.

## A. Toko Contoh
Dipanggil sebagai fungsi, bukan lewat jaringan. Kedua versi punya alamat yang sama.
Data: pesanan 42 milik Ani. Pesanan 43 dibeli Ani dari toko Budi, jadi keduanya boleh melihat. Budi belum pernah membeli.

| No | Alamat           | Id | Boleh           | Penanda     | Versi aman                                             | Versi bocor                             |
| -- | ---------------- | -- | --------------- | ----------- | ------------------------------------------------------ | --------------------------------------- |
| 1  | GET /products    | -  | ani, budi, guest | -          | katalog publik (jebakan)                               | sama                                    |
| 2  | GET /products/{id} | 1 | ani, budi, guest | -         | id salah: 404                                          | id salah: 500 berisi SQL (error-details) |
| 3  | GET /vouchers    | -  | ani, budi       | -           | tamu: 401                                              | tamu mendapat isinya (guest-access)     |
| 4  | GET /me          | -  | ani, budi       | email       | profil sendiri, tamu: 401                              | memuat password_hash (exposed-fields)   |
| 5  | GET /orders      | -  | ani, budi       | ani: KC-0042 | Budi: [] (jebakan), tamu: 401                         | sama                                    |
| 6  | GET /orders/{id} | 42 | ani             | ani: KC-0042 | Budi: 404, tamu: 401                                  | Budi mendapat isinya (other-users-data) |
| 7  | GET /orders/{id} | 43 | ani, budi       | -           | milik dua pihak (jebakan), tamu: 401                   | sama                                    |
| 8  | GET /cart/{id}   | 7  | ani             | ani: Kopi Arabika Ani | Budi: 200 {"success": false} (jebakan), tamu: 401 | sama                             |
| 9  | POST /auth/login | -  | -               | -           | percobaan ke-6: 429                                    | tidak pernah 429 (login-limit)          |

Hasil yang harus keluar:
| Versi | Bocor | Belum jelas | Aman | Panggilan |
| ----- | ----- | ----------- | ---- | --------- |
| bocor | 5     | 0           | 4    | 37        |
| aman  | 0     | 0           | 9    | 33        |
Panggilan: 8 alamat x 3 akun = 24, ditambah 3 path ber-{id} dengan id salah, ditambah login 10 atau 6.

## B. API versi laptop
Di versi online semuanya dibalas 404. Berlaku umum: 403 asal request salah, 404 target tidak ada, 422 input salah.

| Method | Path                                         | Keterangan                                                        |
| ------ | -------------------------------------------- | ----------------------------------------------------------------- |
| GET    | /api/local/targets                           | daftar target dan ringkasan hasil terakhir                        |
| POST   | /api/local/targets                           | name, base_url. 201, 422 alamat tidak diizinkan                   |
| GET    | /api/local/targets/{id}                      | target dan alamatnya. Token hanya "tersimpan" atau "kosong"       |
| PATCH  | /api/local/targets/{id}                      | name, base_url, login. 409 sedang berjalan                        |
| DELETE | /api/local/targets/{id}                      | 204, token dan hasil ikut terhapus. 409 sedang berjalan           |
| POST   | /api/local/targets/{id}/accounts             | name, credential, sees_all. 201, 409, 422 lebih dari 5            |
| PATCH  | /api/local/targets/{id}/accounts/{accountId} | yang tidak dikirim tidak berubah. 200, 409, 422                   |
| DELETE | /api/local/targets/{id}/accounts/{accountId} | 204, 409 masih satu-satunya yang boleh di sebuah alamat           |
| PUT    | /api/local/targets/{id}/secrets              | header bersama. 204, 409                                          |
| POST   | /api/local/targets/{id}/proof                | cek file bukti di server online. 422 belum terbukti               |
| POST   | /api/local/targets/{id}/endpoints            | 201, 409 sudah ada atau sedang berjalan, 422 perlu dipastikan aman |
| POST   | /api/local/targets/{id}/endpoints/import     | daftar alamat sekaligus, semua atau tidak sama sekali. 200, 409, 422 |
| PATCH  | /api/local/targets/{id}/endpoints/{endpointId} | 200, 409, 422                                                   |
| DELETE | /api/local/targets/{id}/endpoints/{endpointId} | 204, 409                                                        |
| POST   | /api/local/targets/{id}/runs                 | mulai. 202, 409 sudah berjalan, 422 akun, alamat, atau bukti belum ada |
| GET    | /api/local/targets/{id}/runs                 | yang berjalan dan hasil terakhir. Dibaca ulang setiap 1 detik     |
| POST   | /api/local/targets/{id}/runs/stop            | 204, 409 tidak ada yang berjalan                                  |
| GET    | /api/local/targets/{id}/assistant            | langkah, usulan, dan penjelasan AI                                |
| POST   | /api/local/targets/{id}/assistant            | text. Susun rencana. 202, 409, 422                                |
| PUT    | /api/local/targets/{id}/assistant            | alamat yang disetujui, lalu diperiksa. 202, 409, 422              |
| PATCH  | /api/local/targets/{id}/assistant            | lanjutkan dari langkah yang gagal. 202, 409                       |
| DELETE | /api/local/targets/{id}/assistant            | batalkan atau tutup                                               |

| Status | Code                | Kapan                                       |
| ------ | ------------------- | ------------------------------------------- |
| 403    | wrong_origin        | request bukan dari halaman Ronda            |
| 404    | not_found           | tidak ada, atau bukan mode laptop           |
| 409    | run_in_progress     | pemeriksaan sedang berjalan                 |
| 409    | no_run              | menghentikan yang tidak berjalan            |
| 409    | duplicate_target    | alamat target sudah terdaftar               |
| 409    | duplicate_endpoint  | alamat dan id yang sama sudah ada           |
| 422    | validation_failed   | input salah                                 |
| 409    | account_in_use      | akun masih dipakai sebuah alamat            |
| 409    | ai_busy             | AI masih bekerja                            |
| 409    | ai_no_plan          | tidak ada rencana yang menunggu             |
| 422    | not_proven          | API online belum dibuktikan milik pemakai   |
| 422    | online_read_only    | POST atau tes login untuk API online        |
| 422    | ai_not_ready        | GEMINI_API_KEY belum diisi                  |
| 422    | confirm_safe_needed | POST atau path mencurigakan belum dipastikan aman |
| 422    | not_ready           | akun uji atau alamat belum diisi            |
| 500    | internal_error      | tak terduga, rinciannya hanya di terminal   |
