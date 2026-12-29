# Ronda: status dan aturan

## Status pemeriksaan
| Dari    | Ke      | Pemicu                  | Akibat                                                          |
| ------- | ------- | ----------------------- | --------------------------------------------------------------- |
| -       | running | Periksa                 | hasil lama tetap tersimpan sampai yang baru selesai             |
| running | done    | semua alamat selesai    | hasil lama diganti                                              |
| running | stopped | Hentikan, atau 10 menit | hasil baru dibuang, hasil lama tetap                            |
| running | failed  | target tidak menjawab   | hasil lama tetap, alasannya ditampilkan                         |

Kalau Ronda dimatikan di tengah jalan, pemeriksaannya hilang dan hasil lama tetap ada.
Setelah done, stopped, atau failed, klik Periksa membuat pemeriksaan baru.
Satu target hanya punya satu pemeriksaan yang berjalan. Klik kedua dibalas 409.
Target, akun, dan alamat tidak bisa diubah atau dihapus selama pemeriksaan berjalan (409).
Demo online memakai status yang sama tanpa stopped, karena selesai dalam sekejap.

## Membaca balasan
| Balasan                                                 | Dibaca sebagai |
| ------------------------------------------------------- | -------------- |
| 2xx dengan isi                                          | bisa           |
| 2xx tanpa isi, atau isinya [], {}, null, {"data": []}   | kosong         |
| 2xx berisi "success": false, "ok": false, atau "error"   | ditolak        |
| 4xx selain 429                                          | ditolak        |
| 3xx ke halaman masuk (login, signin, masuk)             | ditolak        |
| 3xx lain, 429, 5xx, lewat batas waktu, lebih dari 1 MB  | tidak jelas    |

## Hasil per alamat
Kalau tamu boleh, semua akun ikut boleh.
Diperiksa dari atas. Yang pertama cocok dipakai.
1. Penanda sebuah akun muncul di balasan akun lain: BOCOR. Akun yang boleh melihat semua dikecualikan, kalau ia memang boleh membuka alamat itu.
2. Tidak ada akun yang boleh dan mendapat "bisa", atau ada yang boleh tapi "ditolak": BELUM JELAS.
   Pengecualian: hanya satu yang boleh, ia mendapat "kosong", dan semua yang lain "ditolak". Itu sudah membuktikan pintunya dijaga.
   Kalau yang berhak sendiri gagal membuka datanya, ditolaknya yang lain tidak membuktikan apa-apa.
3. Alamat punya penanda, tapi penandanya tidak ada di balasan pemiliknya: BELUM JELAS.
4. Yang tidak boleh mendapat "bisa", dan isinya sama persis dengan milik yang boleh: BOCOR.
5. Yang tidak boleh mendapat "bisa", isinya berbeda, dan alamat tidak punya penanda: BELUM JELAS, minta penanda.
6. Ada balasan "tidak jelas": BELUM JELAS.
7. Selain itu: AMAN.

Alamat tanpa aturan tidak bisa disimpan, jadi tidak pernah ditebak.
Satu alamat bisa punya lebih dari satu temuan. Hasil akhirnya yang terburuk: bocor, belum jelas, lalu aman.

## Jenis temuan
| Slug             | Kapan bocor                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------------- |
| other-users-data | sebuah akun melihat isi yang bukan haknya                                                         |
| guest-access     | tamu melihat isi yang bukan haknya                                                                |
| exposed-fields   | balasan 2xx memuat kolom berisi: password, password_hash, passwordHash, salt, otp, secret, reset_token |
| login-limit      | 10 percobaan salah berturut-turut, dan tidak satu pun dibalas 429                                 |
| open-cors        | situs mana pun boleh membaca balasan memakai sesi pengguna                                        |
| error-details    | balasan error (4xx atau 5xx) memuat jejak kode, perintah SQL, path file server, atau alamat IP internal                |

4xx selain 401, 403, dan 404 aman dibaca sebagai ditolak: kalau penyebabnya input yang salah, yang berhak ikut gagal dan nomor 2 menangkapnya.

exposed-fields: kolom token dan api_key hanya BELUM JELAS, karena kadang memang untuk pengguna.
error-details: setiap path ber-{id} dipanggil sekali lagi sebagai akun pertama dengan id "bukan-angka". Path yang sama tidak diulang.
open-cors: satu alamat dipanggil dengan asal situs karangan. Bocor kalau situs itu diizinkan bersama sesi. Tidak dipakai di demo.
login-limit: berhenti di 429 pertama. Balasan selain 400, 401, 422, dan 429 berarti BELUM JELAS.
Bagian yang tidak diisi, misalnya login, ditulis "tidak diperiksa", bukan aman.

## Tingkat temuan
Kritis: other-users-data, guest-access. Tinggi: exposed-fields, open-cors. Sedang: login-limit, error-details.

## Perbandingan dengan pemeriksaan sebelumnya
- Baru: kebocoran yang tidak ada di pemeriksaan sebelumnya.
- Beres: alamat yang sama sekarang aman, dan akun yang tadinya melihat masih diuji dan masih tidak boleh.
- Selain itu tidak disebut beres. Alamat server yang berbeda tidak dibandingkan.

## Batas saat memanggil target
|                 | Lokal                                              | Online                                             |
| --------------- | -------------------------------------------------- | -------------------------------------------------- |
| Tujuan          | http(s) ke localhost, 127.0.0.1, [::1], bukan Ronda | https dengan nama domain yang mengarah ke internet |
| Syarat          | -                                                  | bukti kepemilikan, dicek ulang tiap pemeriksaan    |
| Method          | GET, dan POST yang dipastikan hanya membaca        | GET saja                                           |
| login-limit     | boleh                                              | tidak ada                                          |
| Kecepatan       | 5 panggilan per detik                              | 2 panggilan per detik                              |

Bukti kepemilikan: /.well-known/ronda.txt berisi kode dari Ronda. Untuk Supabase, ronda.txt di bucket publik bernama ronda.
Mengambil file bukti tidak pernah menyertakan token.
- Satu per satu, 10 detik per panggilan, 1 MB per balasan, 100 alamat per target.
- Pengalihan tidak diikuti. Panggilan yang gagal tidak diulang.
- Password yang dikirim di login-limit selalu acak, tidak pernah password asli.
- Panggilan pertama tidak tersambung: status failed, sisanya tidak dijalankan.

## AI
- Usulannya disaring kode: akun yang tidak dikenal, alamat ke situs lain, dan POST untuk target online dibuang.
- Penjelasan untuk alamat yang tidak bocor atau tidak ada di hasil dibuang.
- Dicoba: GEMINI_MODEL kalau diisi, Flash-Lite dua kali, lalu Flash. Tiap percobaan paling lama 20 detik. Key yang ditolak langsung dilaporkan.

## Rahasia
- Yang dikirim ke Gemini: teks yang ditempel (token dan key yang dikenali disamarkan dulu), nama akun, alamat, dan ringkasan hasil berisi nama kolom. Token akun dan isi respons tidak pernah.
- Token hanya di folder .ronda/ di laptop, tidak masuk git, dan filenya hanya bisa dibaca pemilik akun laptop.
- Token tidak pernah dikirim balik ke browser, ditulis di log, atau masuk hasil.
- Hasil menyimpan status dan nama kolom. Isi respons dibuang setelah dibandingkan.
