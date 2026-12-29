# Ronda: data

Tidak ada database. Versi online tidak menyimpan apa pun.
Versi laptop menyimpan tiga file JSON di .ronda/, karena dipakai satu orang dan datanya sedikit.

## .ronda/targets.json
target
  id            uuid
  name          teks, 1-60
  base_url      unik, server di laptop, atau https dengan nama domain
  accounts      1 sampai 5: { id, name, sees_all }
  proof         { code, verified_at }
  login         boleh kosong, lokal saja: path, email_field, password_field, email
  created_at    waktu
  endpoints     banyak, maksimal 100

endpoint (milik satu target)
  id            uuid
  method        GET, atau POST untuk target lokal
  path          diawali /, misalnya /orders/{id}
  body          JSON, hanya untuk POST. Boleh memuat {id}
  sample_id     wajib jika path atau body punya {id}
  allowed       minimal satu id akun, atau guest. guest berarti semua orang
  markers       boleh kosong: { id akun: teks }, minimal 4 huruf,
                tidak boleh bagian dari path, body, atau sample_id, karena server bisa mengulangnya di pesan error
  confirmed_safe  wajib true untuk POST, atau jika path memuat cron, reset, delete, atau logout
  Unik: method + path + body + sample_id per target

## .ronda/secrets.json (hanya bisa dibaca pemilik akun laptop)
secret (per target)
  target_id
  accounts      { id akun: { header, value } }
                header: Authorization atau Cookie
  shared        boleh kosong, { header, value }, dikirim oleh semua akun termasuk tamu. Contoh: apikey di Supabase

## .ronda/runs.json (satu hasil terakhir per target)
Yang sedang berjalan, dihentikan, atau gagal hanya diingat di memori.
run
  id, target_id
  status        running, done, stopped, failed
  progress      { done, total }
  error         alasan jika failed
  started_at, finished_at
  accounts      salinan daftar akun saat itu
  base_url, headers  alamat server dan nama header tiap akun saat itu, tanpa isinya. Untuk menulis perintah bukti
  previous      waktu dan daftar kebocoran pemeriksaan sebelumnya, hanya kalau alamat servernya sama
  results       banyak

result (satu per alamat, ditambah satu untuk CORS dan satu untuk login)
  endpoint_id   kosong untuk login dan CORS
  label         path yang sudah berisi id, misalnya /orders/42
  access        per id akun dan guest: bisa, kosong, ditolak, atau tidak jelas
  verdict       safe, leaky, unclear, not_checked
  findings      banyak: { slug, persona, detail, proof }
                proof: { persona, method, path, body, origin, status }, permintaan yang memperlihatkan masalahnya
  reason        penjelasan jika unclear
  detail hanya berisi nama kolom atau jenis bocoran, tidak pernah isinya.

## Hubungan
1 target punya banyak endpoint, 1 secret, dan paling banyak 1 hasil terakhir.
Menghapus target menghapus semuanya. Menghapus endpoint tidak mengubah hasil terakhir, karena label ikut disalin.
Setiap file ditulis ke file sementara dulu lalu diganti namanya, supaya tidak rusak kalau Ronda mati di tengah jalan.

Data versi lama (ani, budi, admin tetap) diubah ke bentuk ini saat dibaca.

## Rencana AI
Hanya di memori: teks yang ditempel, usulan, dan penjelasannya. Hilang saat Ronda dimatikan.

## Toko Contoh
Data tetap di kode, dibuat baru setiap pemeriksaan. Semua email memakai example.com.
