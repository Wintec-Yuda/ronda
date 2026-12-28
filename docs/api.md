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
Panggilan: 8 alamat x 3 penguji = 24, ditambah 3 path ber-{id} dengan id salah, ditambah login 10 atau 6.

## B. API versi laptop
Di versi online semuanya dibalas 404. Berlaku umum: 403 asal request salah, 404 target tidak ada, 422 input salah.

| Method | Path                                         | Keterangan                                                        |
| ------ | -------------------------------------------- | ----------------------------------------------------------------- |
| GET    | /api/local/targets                           | daftar target dan ringkasan hasil terakhir                        |
| POST   | /api/local/targets                           | name, base_url. 201, 422 bukan server di laptop                   |
| GET    | /api/local/targets/{id}                      | target dan alamatnya. Token hanya "tersimpan" atau "kosong"       |
| PATCH  | /api/local/targets/{id}                      | name, base_url, login. 409 sedang berjalan                        |
| DELETE | /api/local/targets/{id}                      | 204, token dan hasil ikut terhapus. 409 sedang berjalan           |
| PUT    | /api/local/targets/{id}/secrets              | token Ani, Budi, admin, header bersama. Yang tidak dikirim tidak berubah. 204, 409 |
| DELETE | /api/local/targets/{id}/secrets              | 204. 409 sedang berjalan                                          |
| POST   | /api/local/targets/{id}/endpoints            | 201, 409 sudah ada atau sedang berjalan, 422 perlu dipastikan aman |
| POST   | /api/local/targets/{id}/endpoints/import     | daftar alamat sekaligus, semua atau tidak sama sekali. 200, 409, 422 |
| PATCH  | /api/local/targets/{id}/endpoints/{endpointId} | 200, 409, 422                                                   |
| DELETE | /api/local/targets/{id}/endpoints/{endpointId} | 204, 409                                                        |
| POST   | /api/local/targets/{id}/runs                 | mulai. 202, 409 sudah berjalan, 422 token atau alamat kosong      |
| GET    | /api/local/targets/{id}/runs                 | yang berjalan dan hasil terakhir. Dibaca ulang setiap 1 detik     |
| POST   | /api/local/targets/{id}/runs/stop            | 204, 409 tidak ada yang berjalan                                  |

| Status | Code                | Kapan                                       |
| ------ | ------------------- | ------------------------------------------- |
| 403    | wrong_origin        | request bukan dari halaman Ronda            |
| 404    | not_found           | tidak ada, atau bukan mode laptop           |
| 409    | run_in_progress     | pemeriksaan sedang berjalan                 |
| 409    | no_run              | menghentikan yang tidak berjalan            |
| 409    | duplicate_target    | alamat target sudah terdaftar               |
| 409    | duplicate_endpoint  | alamat dan id yang sama sudah ada           |
| 422    | validation_failed   | input salah                                 |
| 422    | target_not_local    | alamat target bukan server di laptop        |
| 422    | confirm_safe_needed | POST atau path mencurigakan belum dipastikan aman |
| 422    | not_ready           | token atau alamat belum diisi               |
| 500    | internal_error      | tak terduga, rinciannya hanya di terminal   |
