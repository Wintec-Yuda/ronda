# Ronda: peta layar
Format: path, isi -> aksi (story)

## Online dan laptop
/                    penjelasan singkat, pilihan versi, daftar alamat dan aturannya, hasil, batas alat ini
                     -> ganti versi (S1), Periksa (S2), buka temuan (S3)
                     Versi disimpan di URL: /?version=leaky atau /?version=safe. checked=1 berarti langsung diperiksa saat dibuka
/findings/:slug      penyebab, contoh kode salah dan benar, cara mengujinya sendiri, prompt AI, sumber
                     -> salin prompt, lihat di Toko Contoh (S3)
                     slug: other-users-data, guest-access, exposed-fields, login-limit, error-details

## Laptop saja (di versi online dibalas 404, dan tautannya tidak tampil)
/local               daftar target dan hasil terakhirnya -> tambah target, buka target (S4)
/local/new           nama dan alamat target -> simpan (S4)
/local/:id           satu halaman, empat bagian:
  Target             nama, alamat -> ubah, hapus (S4)
  Akun uji           Ani, Budi, dan admin (opsional): nama header dan token, header bersama -> simpan, ganti, hapus (S5)
  Alamat             GET atau POST, path, isi, contoh id, yang boleh melihat, penanda -> tambah, ubah, hapus, impor daftar dari AI (S6)
                     bagian Login: path, nama kolom, email akun uji -> simpan, hapus (S8)
  Hasil              hasil terakhir -> Periksa, Hentikan, Periksa lagi, buka temuan, salin laporan untuk AI (S7, S8)

## Tampilan hasil
Ringkasan: "5 bocor, 0 belum jelas, 4 aman"
| Alamat      | Ani  | Budi     | Tamu    | Hasil |
| ----------- | ---- | -------- | ------- | ----- |
| /orders/42  | bisa | bisa (!) | ditolak | Bocor |
Setiap hasil punya teks, bukan warna saja. Di ponsel, tiap alamat menjadi satu kartu.
Yang tampil hanya nama kolom dan status. Isi respons dan token tidak pernah tampil.

## State
| Layar          | Loading                           | Kosong                                                    | Error                                                            |
| -------------- | --------------------------------- | --------------------------------------------------------- | ---------------------------------------------------------------- |
| Hasil di /     | tombol terkunci (selesai sekejap)| "Klik Periksa untuk melihat siapa bisa membuka apa."      | "Pemeriksaan gagal dijalankan." + Coba lagi                      |
| /local         | skeleton                          | "Belum ada target." + Tambah target                       | "Daftar target gagal dibaca." + Coba lagi                        |
| Akun uji       | tombol terkunci saat menyimpan    | "Isi token Ani dan Budi supaya bisa memeriksa."           | alasan di bawah field                                            |
| Alamat         | tombol terkunci saat menyimpan    | "Belum ada alamat." + Tambah alamat                       | alasan di bawah field                                            |
| Hasil di local | "Memeriksa 3 dari 12" + Hentikan  | "Belum pernah diperiksa." + Periksa                       | "Server di alamat ini tidak menjawab. Sudah dijalankan?" + Coba lagi |

Periksa terkunci selama token Ani, token Budi, atau alamat belum ada, dan alasannya ditulis di bawah tombol.
Hapus target meminta konfirmasi: "Token, alamat, dan hasil target ini ikut terhapus."
