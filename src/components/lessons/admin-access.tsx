"use client";

import { CopyButton } from "../copy-button";
import { AdminLab, ShopMenu } from "./admin-lab";
import { LessonSteps } from "./lesson-steps";
import { TwoAttacks } from "./two-attacks";

const PROMPT = `Periksa hak admin di aplikasi saya.
- Cari semua fitur khusus admin: halaman, API, server action, dan fungsi database.
- Pastikan server mengecek peran pengguna di setiap fitur itu. Menyembunyikan tombol atau halaman saja tidak cukup.
- Peran dibaca dari database atau sesi di server, jangan dari browser, isi permintaan, atau data yang bisa diubah pengguna sendiri.
- Middleware boleh dipakai, tapi pengecekan tetap ada di dekat datanya.
- Kalau memakai Supabase, simpan peran di tabel sendiri atau app_metadata, jangan di user_metadata. Batasi juga lewat RLS.
- Bawaannya ditolak: fitur baru tertutup sampai diizinkan.
- Tambahkan tes: pengguna biasa dan tamu memanggil tiap fitur admin, lalu mendapat 403 atau 401.
Tunjukkan daftar fitur admin yang kamu temukan dan yang kamu ubah.`;

const STEPS = [
	{
		id: "normal",
		name: "Kenali",
		title: "Tombol yang hanya dilihat admin",
		content: (
			<>
				<p>Toko ini punya dua orang: Budi si pembeli, dan Sari si admin. Ganti orangnya, lalu lihat menunya.</p>
				<ShopMenu />
				<p>Tombolnya hilang dari layar Budi. Tapi apakah fiturnya juga tertutup?</p>
			</>
		),
	},
	{
		id: "attack",
		name: "Serang",
		title: "Buka fiturnya tanpa tombol",
		content: (
			<>
				<TwoAttacks
					first={{ intro: "Kamu Budi. Tombolnya memang tidak ada, tapi alamatnya bisa diketik sendiri.", lab: <AdminLab version="leaky" action="users" submitLabel="Buka" /> }}
					second={{ intro: "Bukan cuma melihat. Kirim perintah admin untuk mengubah harga, masih sebagai Budi.", lab: <AdminLab version="leaky" action="price" submitLabel="Ubah harga" /> }}
					more="Coba serangan yang lebih parah: ubah harga barang"
				/>
				<details className="rounded-xl border border-line bg-surface p-5 text-base">
					<summary className="cursor-pointer font-semibold">Kenapa bisa begitu?</summary>
					<ul className="mt-3 list-disc space-y-2 pl-5">
						<li>Menyembunyikan tombol hanya mengubah tampilan. Fiturnya tetap ada di server.</li>
						<li>Server hanya mengecek Budi sudah masuk, lalu menjalankan perintahnya.</li>
						<li>Alamat admin mudah ditebak, dan sering terlihat di kode halaman.</li>
					</ul>
				</details>
			</>
		),
	},
	{
		id: "defend",
		name: "Tahan",
		title: "Alamat yang sama, server yang bertanya peran",
		content: (
			<TwoAttacks
				first={{ intro: "Coba sebagai Budi dulu. Setelah itu ganti ke Sari, dan lihat admin tetap bisa bekerja.", lab: <AdminLab version="safe" action="users" canSwitch submitLabel="Buka lagi" /> }}
				second={{ intro: "Sekarang mengubah harga. Coba sebagai Budi, lalu sebagai Sari.", lab: <AdminLab version="safe" action="price" canSwitch submitLabel="Ubah harga" /> }}
				more="Coba juga mengubah harga"
			/>
		),
	},
	{
		id: "fix",
		name: "Perbaiki",
		title: "Cara memperbaikinya di kodemu",
		content: (
			<>
				<p>Aturannya satu: peran dicek di server, di setiap fitur admin.</p>
				<div className="space-y-4 text-base">
					<figure>
						<figcaption className="font-semibold text-leak">Salah, hanya tombolnya yang disembunyikan</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`{user.role === "admin" && <AdminButton />}`}</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Benar, server ikut mengecek</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`async function changePrice(id, price) {
  const user = await getCurrentUser()
  if (user?.role !== "admin") throw new Error("Dilarang")
  await savePrice(id, price)
}`}</pre>
					</figure>
				</div>
				<p className="text-base">Tombolnya tetap boleh disembunyikan supaya rapi, asal server juga mengecek.</p>
				<p className="text-base">
					Pakai Supabase? Jangan simpan peran di <code className="font-mono">user_metadata</code>, karena pengguna bisa mengubahnya sendiri. Pakai tabel sendiri atau <code className="font-mono">app_metadata</code>.
				</p>
				<div className="rounded-xl border border-line bg-surface p-5 text-base">
					<p className="font-semibold">Biar AI yang memeriksa kodemu</p>
					<p className="mt-1 mb-4 text-muted">Salin prompt ini, lalu tempel ke AI yang bisa membaca proyekmu.</p>
					<CopyButton text={PROMPT} label="Salin prompt" />
				</div>
			</>
		),
	},
];

export const AdminAccessLesson = () => <LessonSteps title="Hak admin" steps={STEPS} />;
