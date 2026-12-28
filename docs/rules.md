# Ronda: status dan aturan

## Status pemeriksaan
| Dari    | Ke      | Pemicu                  | Akibat                                                          |
| ------- | ------- | ----------------------- | --------------------------------------------------------------- |
| -       | running | Periksa                 | hasil lama tetap tersimpan sampai yang baru selesai             |
| running | done    | semua alamat selesai    | hasil lama diganti                                              |
| running | stopped | Hentikan, atau 5 menit  | hasil baru dibuang, hasil lama tetap                            |
| running | failed  | target tidak menjawab   | hasil lama tetap, alasannya ditampilkan                         |

Kalau Ronda dimatikan di tengah jalan, pemeriksaannya hilang dan hasil lama tetap ada.
Setelah done, stopped, atau failed, klik Periksa membuat pemeriksaan baru.
Satu target hanya punya satu pemeriksaan yang berjalan. Klik kedua dibalas 409.
Target, token, dan alamat tidak bisa diubah atau dihapus selama pemeriksaan berjalan (409).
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
Diperiksa dari atas. Yang pertama cocok dipakai.
1. Penanda seorang penguji muncul di balasan penguji lain: BOCOR. Admin yang memang boleh dikecualikan.
2. Tidak ada penguji yang boleh dan mendapat "bisa", atau ada yang boleh tapi "ditolak": BELUM JELAS.
   Pengecualian: hanya satu yang boleh, ia mendapat "kosong", dan semua yang lain "ditolak". Itu sudah membuktikan pintunya dijaga.
   Kalau Ani sendiri gagal membuka datanya, ditolaknya Budi tidak membuktikan apa-apa.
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
| other-users-data | Ani atau Budi melihat isi yang bukan haknya                                                       |
| guest-access     | tamu melihat isi yang bukan haknya                                                                |
| exposed-fields   | balasan 2xx memuat kolom berisi: password, password_hash, passwordHash, salt, otp, secret, reset_token |
| login-limit      | 10 percobaan salah berturut-turut, dan tidak satu pun dibalas 429                                 |
| error-details    | balasan error (4xx atau 5xx) memuat jejak kode, perintah SQL, path file server, atau alamat IP internal                |

4xx selain 401, 403, dan 404 aman dibaca sebagai ditolak: kalau penyebabnya input yang salah, Ani ikut gagal dan nomor 2 menangkapnya.

exposed-fields: kolom token dan api_key hanya BELUM JELAS, karena kadang memang untuk pengguna.
error-details: setiap path ber-{id} dipanggil sekali lagi sebagai Ani dengan id "bukan-angka". Path yang sama tidak diulang.
login-limit: berhenti di 429 pertama. Balasan selain 400, 401, 422, dan 429 berarti BELUM JELAS.
Bagian yang tidak diisi, misalnya login, ditulis "tidak diperiksa", bukan aman.

## Batas saat memanggil target
- Tujuan hanya http atau https ke localhost, 127.0.0.1, atau [::1], dan bukan Ronda sendiri.
- GET, atau POST yang sudah dipastikan pemilik hanya membaca data. login-limit memakai POST ke path login.
- Satu per satu, paling cepat 5 panggilan per detik, 10 detik per panggilan, 1 MB per balasan, 100 alamat per target.
- Pengalihan tidak diikuti. Panggilan yang gagal tidak diulang.
- Password yang dikirim di login-limit selalu acak, tidak pernah password asli.
- Panggilan pertama tidak tersambung: status failed, sisanya tidak dijalankan.

## Rahasia
- Token hanya di folder .ronda/ di laptop, tidak masuk git, dan filenya hanya bisa dibaca pemilik akun laptop.
- Token tidak pernah dikirim balik ke browser, ditulis di log, atau masuk hasil.
- Hasil menyimpan status dan nama kolom. Isi respons dibuang setelah dibandingkan.
