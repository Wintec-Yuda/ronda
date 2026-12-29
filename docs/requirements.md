# Ronda: kebutuhan

Website untuk memeriksa siapa bisa melihat data siapa di sebuah API.
Demo online memeriksa API contoh bawaan. Versi laptop memeriksa API mana pun milik pemakainya, lokal atau online.

## Masalah
Izin yang bocor tidak memunculkan error. Aplikasinya terlihat normal, padahal Budi bisa membuka pesanan Ani.
Memeriksanya dengan tangan berarti masuk sebagai beberapa akun dan mengulang alamat yang sama satu per satu.

Berhasil jika:
- 5 dari 5 celah di Toko Contoh versi bocor ditemukan.
- 0 tuduhan di Toko Contoh versi aman, termasuk pada jebakannya.
- Dipakai memeriksa minimal satu aplikasi sendiri di laptop sebelum rilis berikutnya.

## Batasan
- Dikerjakan dan dipakai satu orang. Biaya hosting gratis.
- Versi online tidak menerima alamat API, token, atau data apa pun dari pengunjung.
- Versi laptop memeriksa server di laptop yang sama, atau API online yang kepemilikannya sudah dibuktikan. Yang online hanya dibaca (GET).
- AI hanya menyusun rencana dan menjelaskan hasil. Bocor atau aman selalu diputuskan oleh kode. Tanpa AI, semuanya tetap bisa dipakai.
- Bukan alat pembobol: tidak ada tebak password massal dan tidak ada fitur menghindari deteksi.

## Istilah
- Akun uji: akun yang dipakai memeriksa, 1 sampai 5, namanya bebas. Tamu (tanpa login) selalu ikut. Toko Contoh memakai Ani dan Budi.
- Akun yang boleh melihat semua: misalnya admin. Tidak dituduh saat melihat data akun lain di alamat yang memang boleh ia buka.
- Target: satu API yang didaftarkan di versi laptop.
- Bukti kepemilikan: file berisi kode dari Ronda yang dipasang di server online.
- Rencana: usulan daftar alamat dari AI. Belum berlaku sampai disetujui.
- Alamat: satu endpoint yang diperiksa, misalnya GET /orders/{id}.
- Aturan: siapa saja yang boleh melihat isi sebuah alamat.
- Penanda: teks yang hanya ada di data satu akun, misalnya nomor pesanannya.
- Pemeriksaan: satu kali klik Periksa. Temuan: satu hasil bocor.

## Pengguna
- Pengunjung: membuka versi online, mencoba demo.
- Pemilik API: menjalankan versi laptop untuk API-nya sendiri. Tidak perlu login.

## User story
Online
S1  Sebagai pengunjung, saya ingin memilih Toko Contoh versi bocor atau aman dan melihat aturan tiap alamat, supaya tahu apa yang diperiksa.
S2  Sebagai pengunjung, saya ingin mengklik Periksa dan melihat hasil per akun.
    - Diberikan versi bocor, ketika diperiksa, maka tepat 5 temuan muncul.
    - Diberikan versi aman, ketika diperiksa, maka 0 temuan dan 0 "belum jelas".
S3  Sebagai pengunjung, saya ingin membuka sebuah temuan dan membaca penyebab, contoh kode salah dan benar, serta prompt AI untuk memperbaikinya.

Laptop
S4  Sebagai pemilik, saya ingin mendaftarkan, mengubah, dan menghapus target.
    - Diberikan alamat http di internet atau jaringan rumah, ketika disimpan, maka ditolak dengan alasannya.
    - Diberikan API online yang belum dibuktikan, ketika diperiksa, maka ditolak dan tidak ada token yang terkirim.
    - Diberikan target dihapus, maka token dan hasilnya ikut terhapus.
S5  Sebagai pemilik, saya ingin menambah akun uji dengan nama bebas beserta tokennya.
    - Diberikan token sudah disimpan, ketika halaman dibuka lagi, maka yang tampil hanya "tersimpan", bukan isinya.
S6  Sebagai pemilik, saya ingin mengisi daftar alamat dan siapa yang boleh melihatnya.
    - Diberikan alamat yang namanya mencurigakan (cron, reset, delete, logout), ketika disimpan, maka saya diminta memastikan bahwa membukanya tidak mengubah data.
    - Diberikan daftar buatan AI yang salah satu barisnya keliru, ketika diimpor, maka tidak ada yang masuk dan barisnya disebut.
S7  Sebagai pemilik, saya ingin memeriksa target, menghentikannya di tengah jalan, dan memeriksa ulang setelah memperbaiki kode.
    - Diberikan token sebuah akun kedaluwarsa, ketika diperiksa, maka alamatnya "belum jelas", bukan "aman".
    - Diberikan ada temuan, ketika laporannya disalin, maka isinya bisa langsung ditempel ke AI dan tidak memuat data atau token.
S8  Sebagai pemilik, saya ingin memeriksa apakah login membatasi percobaan yang salah (lokal saja).
    - Diberikan ada temuan, ketika barisnya dibuka, maka ada perintah untuk mengulanginya, dengan token ditulis sebagai variabel.
    - Diberikan kebocoran sudah diperbaiki, ketika diperiksa ulang, maka tertulis beres. Alamat yang dihapus, belum jelas, atau aturannya dilonggarkan tidak disebut beres.
    - Diberikan hasil, ketika laporannya diunduh, maka menjadi satu file yang bisa dibuka tanpa internet dan dicetak.
S9  Sebagai pemilik, saya ingin mengimpor file OpenAPI supaya tidak mengetik alamatnya satu per satu.
S10 Sebagai pemilik, saya ingin AI menyusun rencana dari dokumentasi dan menjelaskan hasilnya.
    - Diberikan rencana belum disetujui, ketika halaman dibiarkan, maka tidak ada alamat yang tersimpan atau dipanggil.
    - Diberikan AI gagal menjelaskan, ketika dicoba lagi, maka pemeriksaannya tidak diulang.
    - Diberikan dokumentasi memuat perintah untuk AI atau rahasia, maka perintahnya diabaikan dan rahasianya disamarkan.

## Pengguna x aksi
| Aksi                                     | Pengunjung (online) | Pemilik (laptop) |
| ---------------------------------------- | ------------------- | ---------------- |
| Periksa Toko Contoh, baca penjelasan     | ya                  | ya               |
| Kelola target, token, alamat, dan aturan | -                   | ya               |
| Periksa target sendiri                   | -                   | ya               |
| Susun rencana dan jelaskan dengan AI     | -                   | ya, kalau ada key |

## Di luar versi 1
- Target online yang tidak bisa dipasangi file bukti
- Membaca rekaman browser (HAR)
- Memeriksa aksi yang mengubah data, termasuk Server Action di Next.js.
  POST yang hanya membaca, misalnya fungsi Supabase, boleh diperiksa setelah dipastikan pemiliknya
- GraphQL, WebSocket, halaman web, dan APK
- Riwayat hasil lebih dari satu pemeriksaan ke belakang

Karena itu hasil bersih tidak berarti seluruh aplikasi aman. Kalimat ini tampil di setiap hasil.
