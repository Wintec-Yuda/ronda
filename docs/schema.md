# Ronda: data

Tidak ada database. Versi online tidak menyimpan apa pun.
Versi laptop menyimpan tiga file JSON di .ronda/, karena dipakai satu orang dan datanya sedikit.

## .ronda/targets.json
target
  id            uuid
  name          teks, 1-60
  base_url      unik, server di laptop saja
  login         boleh kosong: path, email_field, password_field, email
  created_at    waktu
  endpoints     banyak, maksimal 100

endpoint (milik satu target)
  id            uuid
  method        GET atau POST
  path          diawali /, misalnya /orders/{id}
  body          JSON, hanya untuk POST. Boleh memuat {id}
  sample_id     wajib jika path atau body punya {id}
  allowed       minimal satu dari: ani, budi, admin, guest
  markers       boleh kosong: { ani: teks, budi: teks }, minimal 4 huruf,
                tidak boleh bagian dari path, body, atau sample_id, karena server bisa mengulangnya di pesan error
  confirmed_safe  wajib true untuk POST, atau jika path memuat cron, reset, delete, atau logout
  Unik: method + path + body + sample_id per target

## .ronda/secrets.json (hanya bisa dibaca pemilik akun laptop)
secret (per target)
  target_id
  accounts      { ani: { header, value }, budi: { header, value }, admin boleh kosong }
                header: Authorization atau Cookie
  shared_headers  boleh kosong, dikirim oleh semua penguji termasuk tamu. Contoh: apikey di Supabase

## .ronda/runs.json (satu hasil terakhir per target)
Yang sedang berjalan, dihentikan, atau gagal hanya diingat di memori.
run
  id, target_id
  status        running, done, stopped, failed
  progress      { done, total }
  error         alasan jika failed
  started_at, finished_at
  results       banyak

result (satu per alamat, ditambah satu untuk login)
  endpoint_id   kosong untuk login
  label         path yang sudah berisi id, misalnya /orders/42
  access        { ani, budi, admin, guest }: bisa, kosong, ditolak, atau tidak jelas
  verdict       safe, leaky, unclear, not_checked
  findings      banyak: { slug, persona, detail }
  reason        penjelasan jika unclear
  detail hanya berisi nama kolom atau jenis bocoran, tidak pernah isinya.

## Hubungan
1 target punya banyak endpoint, 1 secret, dan paling banyak 1 hasil terakhir.
Menghapus target menghapus semuanya. Menghapus endpoint tidak mengubah hasil terakhir, karena label ikut disalin.
Setiap file ditulis ke file sementara dulu lalu diganti namanya, supaya tidak rusak kalau Ronda mati di tengah jalan.

## Toko Contoh
Data tetap di kode, dibuat baru setiap pemeriksaan. Semua email memakai example.com.
