import type { FindingSlug } from "@/modules/check/types";

export type Severity = "critical" | "high" | "medium";
export const SEVERITIES: Severity[] = ["critical", "high", "medium"];
export const SEVERITY_LABELS: Record<Severity, string> = { critical: "Kritis", high: "Tinggi", medium: "Sedang" };

export type FindingGuide = {
	slug: FindingSlug;
	title: string;
	severity: Severity;
	summary: string;
	cause: string;
	impact: string;
	bad: { code: string; note: string };
	good: { code: string; note: string };
	tryIt: string[];
	prompt: string;
	sources: { title: string; url: string }[];
};

export const FINDINGS: FindingGuide[] = [
	{
		slug: "other-users-data",
		title: "Data orang lain terbuka",
		severity: "critical",
		summary: "Budi bisa membuka pesanan Ani hanya dengan mengganti angka di alamatnya.",
		cause: "Server mencari data dari nomornya saja. Ia tahu Budi sudah masuk, tapi tidak bertanya apakah pesanan itu miliknya.",
		impact: "Siapa pun yang punya akun bisa mencoba nomor satu per satu dan mengumpulkan nama, alamat, dan isi pesanan semua orang.",
		bad: { code: `SELECT * FROM orders\nWHERE id = $1;`, note: "Pesanan siapa pun ikut ketemu." },
		good: { code: `-- $2 = pengguna dari sesi, bukan dari request\nSELECT * FROM orders\nWHERE id = $1 AND user_id = $2;`, note: "Milik orang lain dijawab 404, sama seperti yang tidak ada." },
		tryIt: ["Masuk sebagai Ani, buka satu pesanan, dan catat nomornya.", "Masuk sebagai Budi di jendela lain.", "Buka alamat yang sama dengan nomor pesanan Ani.", "Harus 404. Kalau isinya tampil, datanya bocor."],
		prompt: `Perbaiki celah akses data orang lain di aplikasi saya.
- Untuk setiap tabel, sebutkan dulu siapa pihaknya: satu orang, dua pihak, anggota tim, atau publik.
- Setiap query yang membaca, mengubah, atau menghapus data difilter sesuai pihaknya. Daftar, pencarian, jumlah total, dan ekspor juga.
- Id pengguna selalu diambil dari sesi di server, bukan dari request.
- Data milik orang lain dibalas 404, sama persis dengan data yang tidak ada.
- Tambahkan tes: pengguna A tidak bisa membaca, mengubah, atau menghapus data B.
Tunjukkan daftar query yang sebelumnya belum difilter.`,
		sources: [
			{ title: "OWASP API1: Broken Object Level Authorization", url: "https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/" },
			{ title: "OWASP IDOR Prevention", url: "https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html" },
		],
	},
	{
		slug: "guest-access",
		title: "Tamu bisa masuk tanpa login",
		severity: "critical",
		summary: "Data yang seharusnya hanya untuk pengguna terdaftar bisa dibuka siapa saja.",
		cause: "Halamannya meminta login, tapi API di belakangnya tidak. Biasanya karena satu endpoint baru lupa diberi pengecekan.",
		impact: "Penyerang tidak perlu akun sama sekali. Cukup tahu alamat API-nya, yang terlihat dari tab Network di browser.",
		bad: { code: `// halaman sudah dijaga, jadi dianggap aman\nexport async function GET() {\n  return Response.json(await getVouchers());\n}`, note: "Alamat ini bisa dipanggil langsung, tanpa lewat halamannya." },
		good: { code: `export async function GET() {\n  const session = await getSession();\n  if (!session) return problem(401);\n  return Response.json(await getVouchers());\n}`, note: "Dicek di server, di setiap endpoint." },
		tryIt: ["Buka halamannya setelah masuk, lalu lihat alamat API-nya di tab Network.", "Buka alamat itu di jendela samaran, tanpa masuk.", "Harus 401. Kalau isinya tampil, datanya bocor."],
		prompt: `Pastikan semua endpoint di aplikasi saya mengecek login di server.
- Daftar semua route dan tandai masing-masing: publik atau wajib login.
- Jadikan wajib login sebagai bawaan. Yang publik ditandai jelas satu per satu.
- Menyembunyikan tombol atau menjaga halaman tidak dihitung sebagai pengecekan.
- Yang belum login dibalas 401.
- Tambahkan tes yang membaca semua route dan gagal kalau ada yang belum ditandai.
Tunjukkan dulu endpoint yang belum dijaga.`,
		sources: [
			{ title: "OWASP API5: Broken Function Level Authorization", url: "https://api-security.owasp.org/editions/2023/en/0xa5-broken-function-level-authorization/" },
			{ title: "OWASP Authorization", url: "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html" },
		],
	},
	{
		slug: "exposed-fields",
		title: "Kolom rahasia ikut terkirim",
		severity: "high",
		summary: "Balasan profil memuat hash password. Tidak tampil di layar, tapi ada di datanya.",
		cause: "Server mengirim seluruh baris dari tabel, lalu mengandalkan tampilan untuk memilih yang diperlihatkan.",
		impact: "Hash password bisa dicoba dipecahkan di komputer penyerang tanpa batas percobaan. Kolom baru di tabel juga otomatis ikut bocor.",
		bad: { code: `const user = await db.user.findUnique({\n  where: { id },\n});\nreturn Response.json(user);`, note: "Semua kolom ikut terkirim, termasuk yang baru ditambahkan besok." },
		good: { code: `const user = await db.user.findUnique({\n  where: { id },\n  select: { id: true, name: true, email: true },\n});\nreturn Response.json(user);`, note: "Hanya kolom yang disebut." },
		tryIt: ["Buka halaman profil dan tab Network.", "Baca balasan API-nya, bukan tampilannya.", "Cari kolom yang tidak dipakai layar mana pun."],
		prompt: `Periksa kolom yang dikirim API saya.
- Untuk setiap endpoint, sebutkan kolom yang dikirim dan kolom yang benar-benar dipakai layar.
- Pilih kolomnya satu per satu di query. Jangan mengirim objek utuh dari database.
- Password, hash, salt, OTP, token reset, dan secret tidak pernah dikirim, ke siapa pun.
- Data publik tentang orang lain hanya berisi kolom publiknya.
- Tambahkan tes yang gagal kalau ada kolom di luar daftar.
Tunjukkan kolom berlebih yang ditemukan sebelum mengubah kode.`,
		sources: [
			{ title: "OWASP API3: Broken Object Property Level Authorization", url: "https://api-security.owasp.org/editions/2023/en/0xa3-broken-object-property-level-authorization/" },
			{ title: "OWASP Password Storage", url: "https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html" },
		],
	},
	{
		slug: "login-limit",
		title: "Login bisa dicoba tanpa batas",
		severity: "medium",
		summary: "Sepuluh password salah berturut-turut, dan server tetap mau mencoba yang berikutnya.",
		cause: "Tidak ada penghitung percobaan, jadi password salah pertama dan keseribu diperlakukan sama.",
		impact: "Program bisa mencoba ribuan password bocor dari situs lain sampai ada yang cocok.",
		bad: { code: `const user = await findByEmail(email);\nif (!(await verify(user, password))) {\n  return problem(401);\n}`, note: "Boleh salah selamanya." },
		good: { code: `const limit = await limiter.check([ip, email]);\nif (!limit.ok) {\n  return problem(429, { retryAfter: limit.wait });\n}\n// baru cocokkan password`, note: "Lima per menit, dihitung per IP dan per email." },
		tryIt: ["Di server lokal, masuk dengan password salah enam kali dalam semenit.", "Percobaan keenam harus dibalas 429.", "Tunggu sebentar, lalu pastikan password yang benar tetap bisa masuk."],
		prompt: `Pasang batas percobaan login di aplikasi saya.
- Maksimal 5 percobaan per menit, dihitung per IP dan per email.
- Lewat batas dibalas 429 dengan header Retry-After.
- Jangan mengunci akun permanen, karena orang lain bisa sengaja menguncinya. Pakai jeda yang makin lama.
- Kalau server lebih dari satu atau serverless, penghitungnya di Redis atau database, bukan di memori.
- Terapkan juga ke lupa password, kode OTP, dan pendaftaran.
- Pesan gagal selalu sama, baik email tidak terdaftar maupun password salah.
Tambahkan tes: percobaan ke-6 dibalas 429.`,
		sources: [
			{ title: "OWASP API2: Broken Authentication", url: "https://api-security.owasp.org/editions/2023/en/0xa2-broken-authentication/" },
			{ title: "OWASP Authentication", url: "https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html" },
		],
	},
	{
		slug: "error-details",
		title: "Pesan error membocorkan isi server",
		severity: "medium",
		summary: "Nomor produk yang salah dibalas dengan perintah SQL dan lokasi file di server.",
		cause: "Error dari database atau kode diteruskan apa adanya ke pengguna, biasanya karena mode debug masih menyala.",
		impact: "Penyerang mendapat nama tabel, susunan folder, dan alamat server dalam. Itu bahan untuk serangan berikutnya.",
		bad: { code: `catch (error) {\n  return Response.json(\n    { error: error.message },\n    { status: 500 },\n  );\n}`, note: "Pesan asli database sampai ke pengguna." },
		good: { code: `catch (error) {\n  const requestId = crypto.randomUUID();\n  logger.error({ requestId, error });\n  return problem(500, { requestId });\n}`, note: "Rincian di log, pengguna cukup mendapat nomor laporannya." },
		tryIt: ["Ganti nomor di alamat API dengan kata, misalnya /products/bukan-angka.", "Harus 404 atau 422 dengan pesan umum.", "Cari kata SELECT, nama file, atau alamat IP di balasannya."],
		prompt: `Rapikan penanganan error di API saya.
- Semua error memakai satu bentuk: RFC 9457 (type, title, status, detail) ditambah code dan requestId.
- Ditangani di satu tempat, bukan di setiap endpoint.
- Error tak terduga dibalas 500 dengan pesan umum. Stack trace, query, dan path file hanya di log dengan requestId yang sama.
- Input yang salah dibalas 422, id yang tidak ada dibalas 404. Keduanya tidak boleh menjadi 500.
- Pastikan mode debug mati di production.
Tambahkan tes: id yang salah tidak pernah memunculkan teks SQL atau path file.`,
		sources: [
			{ title: "OWASP API8: Security Misconfiguration", url: "https://api-security.owasp.org/editions/2023/en/0xa8-security-misconfiguration/" },
			{ title: "OWASP Error Handling", url: "https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html" },
		],
	},
	{
		slug: "open-cors",
		title: "Situs lain boleh membaca data pengguna",
		severity: "high",
		summary: "API mengizinkan situs mana pun membaca balasannya, lengkap dengan sesi login pengguna.",
		cause: "Server menyalin header Origin dari permintaan ke izinnya, supaya error CORS saat pengembangan hilang.",
		impact: "Kalau sesinya memakai cookie, situs jahat yang dibuka pengguna bisa mengambil datanya diam-diam dari browser itu.",
		bad: { code: `res.setHeader(\n  "Access-Control-Allow-Origin",\n  req.headers.origin,\n);\nres.setHeader(\n  "Access-Control-Allow-Credentials",\n  "true",\n);`, note: "Siapa pun yang bertanya diizinkan." },
		good: { code: `const ALLOWED = ["https://app.example.com"];\nif (ALLOWED.includes(origin)) {\n  headers.set("Access-Control-Allow-Origin", origin);\n  headers.set("Access-Control-Allow-Credentials", "true");\n  headers.append("Vary", "Origin");\n}`, note: "Hanya situs yang disebut satu per satu." },
		tryIt: ["Panggil API-mu dengan header Origin berisi alamat karangan.", "Lihat header Access-Control-Allow-Origin di balasannya.", "Alamat karangan itu tidak boleh muncul di sana."],
		prompt: `Rapikan aturan CORS di API saya.
- Cari semua tempat yang mengatur Access-Control-Allow-Origin.
- Pakai daftar situs yang diizinkan, dicocokkan utuh. Jangan menyalin header Origin dan jangan mencocokkan sebagian teks.
- Izin dengan cookie hanya untuk situs di daftar itu. Tambahkan Vary: Origin.
- localhost hanya diizinkan di mode pengembangan.
- Kalau API hanya dipakai situsnya sendiri, hapus CORS sama sekali.
Tambahkan tes: Origin yang tidak ada di daftar tidak mendapat izin.`,
		sources: [
			{ title: "OWASP API8: Security Misconfiguration", url: "https://api-security.owasp.org/editions/2023/en/0xa8-security-misconfiguration/" },
			{ title: "MDN: CORS", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS" },
		],
	},
];

export const getFinding = (slug: string) => FINDINGS.find((finding) => finding.slug === slug);
