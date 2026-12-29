export type Lesson = { slug: string; title: string; question: string };

const lesson = (slug: string, title: string, question: string): Lesson => ({ slug, title, question });

/** Urutan belajarnya. */
export const LESSONS: Lesson[] = [
	lesson("sql-injection", "SQL injection", "Kolom isian bisa dipakai menyuruh database?"),
	lesson("xss", "XSS", "Kolom isian bisa dipakai menjalankan skrip di browser orang lain?"),
	lesson("rate-limit", "Rate limit", "Server membatasi orang yang mencoba terus-menerus?"),
	lesson("cors", "CORS", "Situs lain bisa membaca data penggunamu?"),
	lesson("idor", "IDOR", "Ganti angka di alamat, data orang lain terbuka?"),
	lesson("token", "Login dan token", "Token palsu atau kedaluwarsa masih diterima?"),
	lesson("admin-access", "Hak admin", "Pengguna biasa bisa memakai fitur admin?"),
	lesson("mass-assignment", "Mass assignment", "Bisa menyelipkan role: admin saat mengubah profil?"),
	lesson("csrf", "CSRF", "Situs lain bisa menyuruh browser pengguna melakukan aksi?"),
	lesson("ssrf", "SSRF", "Server bisa disuruh membuka alamat internal?"),
	lesson("file-upload", "Unggah file", "File berbahaya diterima?"),
	lesson("data-exposure", "Data bocor", "Password, key, atau file .env ikut terbuka?"),
	lesson("security-headers", "Header keamanan", "Perlindungan dasar browser sudah dipasang?"),
	lesson("price-tampering", "Akal-akalan harga", "Pembeli bisa menentukan harganya sendiri?"),
	lesson("race-condition", "Klik bersamaan", "Voucher sekali pakai bisa dipakai lima kali?"),
	lesson("payment-webhook", "Notifikasi pembayaran", "Orang bisa mengaku sudah lunas tanpa membayar?"),
	lesson("password-reset", "Lupa password", "Link ganti password bisa ditebak orang lain?"),
	lesson("prompt-injection", "Prompt injection", "Asisten AI bisa ditipu lewat tulisan biasa?"),
	lesson("malicious-package", "Paket berbahaya", "Salah ketik nama paket bisa membocorkan .env?"),
];
