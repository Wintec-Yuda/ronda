export const IMPORT_PROMPT = `Buat daftar endpoint yang hanya membaca data di proyek ini, untuk diperiksa izinnya. Jangan mengubah kode.

Balas hanya dengan JSON berbentuk:
[
  { "method": "GET", "path": "/orders/{id}", "sampleId": "42", "allowed": ["ani"], "markers": { "ani": "Jalan Mawar 1" } },
  { "method": "POST", "path": "/rest/v1/rpc/get_order", "body": "{\\"p_id\\": \\"{id}\\"}", "sampleId": "42", "allowed": ["ani", "admin"] }
]

Aturan:
- Hanya endpoint yang membaca. Lewati semua yang menyimpan, mengubah, menghapus, mengirim, atau menjalankan job.
- POST hanya kalau memang dipakai untuk membaca, misalnya fungsi Supabase yang ditandai stable.
- allowed berisi siapa yang SEHARUSNYA boleh menurut dokumen atau aturan bisnis, bukan menurut kode sekarang. Pilihannya: ani dan budi (pengguna biasa), admin, guest (tanpa login). Kalau tidak pasti, tanyakan dulu.
- Id ditulis {id}, dan sampleId diisi contoh milik Ani di data uji lokal.
- markers berisi teks yang hanya ada di data Ani atau Budi, minimal 4 huruf, dan tidak boleh sama dengan sampleId. Wajib untuk endpoint berisi daftar milik masing-masing pengguna.
- Jangan menulis token, password, atau data pengguna asli.`;
