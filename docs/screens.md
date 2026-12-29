# Ronda: peta layar
Format: path, isi -> aksi (story)

## Belajar, satu tes satu waktu
/                    daftar 19 tes -> buka pelajaran
/lessons/:slug       satu layar satu langkah: Kenali, Serang, Tahan, Perbaiki. Langkahnya tersimpan di URL (#attack)
                     -> isi, kirim, lihat hasil dan yang diterima server, lanjut, kembali
                     Latihannya hanya jalan di mode laptop. slug: sql-injection, xss, rate-limit, cors, idor, token, admin-access, mass-assignment, csrf, ssrf, file-upload, data-exposure, security-headers, price-tampering, race-condition, payment-webhook, password-reset, prompt-injection, malicious-package

## Pemeriksa akses, online dan laptop
/access              penjelasan singkat, pilihan versi, daftar alamat dan aturannya, hasil, batas alat ini
                     -> ganti versi (S1), Periksa (S2), buka temuan (S3)
                     Versi disimpan di URL: /access?version=leaky atau /access?version=safe. checked=1 berarti langsung diperiksa saat dibuka
/findings/:slug      penyebab, contoh kode salah dan benar, cara mengujinya sendiri, prompt AI, sumber
                     -> salin prompt, lihat di Toko Contoh (S3)
                     slug: other-users-data, guest-access, exposed-fields, login-limit, error-details, open-cors

## Laptop saja (di versi online dibalas 404, dan tautannya tidak tampil)
/local               daftar target dan hasil terakhirnya -> tambah target, buka target (S4)
/local/new           nama dan alamat target -> simpan (S4)
/local/:id           nama, alamat, lencana Lokal atau Online, dan tombol Periksa selalu di atas. Isinya lima tab, tersimpan di URL (#results):
  Hasil              hasil terakhir -> saring, buka bukti, salin perintah, unduh laporan, salin untuk AI (S7, S8)
                     Sebelum pernah diperiksa: daftar langkah yang belum selesai, menuju tab-nya
  Alamat             GET atau POST, path, isi, contoh id, yang boleh melihat, penanda -> tambah, ubah, hapus, impor daftar (S6), impor OpenAPI (S9)
                     bagian Login, lokal saja: path, nama kolom, email akun uji -> simpan, hapus (S8)
  Akun uji           nama, header dan token, boleh melihat semua; header bersama -> tambah, ubah, hapus (S5)
  Dibantu AI         teks dokumentasi -> susun rencana, tinjau, setujui, batalkan, coba lagi (S10). Penjelasan tiap temuan tampil di tab Hasil
  Pengaturan         online saja: kode dan alamat file bukti -> buktikan. Nama, alamat -> ubah, hapus (S4)
Isian di tab lain tidak hilang saat berpindah.

## Tampilan hasil
Tabel akun x alamat. Sebelum diperiksa, bentuk yang sama menampilkan aturannya (boleh, tidak).
| Alamat          | Ani  | Budi       | Tamu    | Hasil |
| --------------- | ---- | ---------- | ------- | ----- |
| GET /orders/42  | bisa | bisa (merah) | ditolak | Bocor |
Tulisan di kotak menjawab apa yang terjadi. Warnanya menjawab sesuai aturan atau tidak: biasa, merah untuk melihat yang bukan haknya, kuning untuk belum pasti.
Judul temuan ditulis di bawah alamatnya, karena tidak semua temuan milik satu akun.
Baris yang dibuka menunjukkan: yang dikirim, sebagai siapa, balasannya, perintah untuk mengulangi, yang seharusnya, dan penjelasan AI kalau ada. Yang terparah sudah terbuka.
Di atasnya: jumlah hasil, tingkat temuan, perbandingan dengan pemeriksaan sebelumnya, dan saringan.
Di ponsel, kotak akunnya turun ke bawah alamat dan memakai nama. Isi respons dan token tidak pernah tampil.

## State
| Layar          | Loading                           | Kosong                                                    | Error                                                            |
| -------------- | --------------------------------- | --------------------------------------------------------- | ---------------------------------------------------------------- |
| Hasil di /access | tombol terkunci (selesai sekejap)| "Klik Periksa untuk melihat siapa bisa membuka apa."      | "Pemeriksaan gagal dijalankan." + Coba lagi                      |
| /local         | skeleton                          | "Belum ada target." + Tambah target                       | "Daftar target gagal dibaca." + Coba lagi                        |
| Akun uji       | tombol terkunci saat menyimpan    | "Belum ada akun uji."           | alasan di bawah field                                            |
| Dibantu AI     | langkah yang sedang berjalan + Batalkan | tanpa key: cara mengisinya                          | alasan + Coba lagi dari langkah itu                              |
| Alamat         | tombol terkunci saat menyimpan    | "Belum ada alamat." + Tambah alamat                       | alasan di bawah field                                            |
| Hasil di local | "Memeriksa 3 dari 12" + Hentikan  | "Belum pernah diperiksa." + Periksa                       | "Server di alamat ini tidak menjawab. Sudah dijalankan?" + Coba lagi |

Periksa terkunci selama bukti kepemilikan (online), akun uji, atau alamat belum ada. Langkah yang kurang ditulis di tab Hasil.
Hapus target meminta konfirmasi: "Token, alamat, dan hasil target ini ikut terhapus."
