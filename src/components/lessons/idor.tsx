"use client";

import Link from "next/link";
import { useState } from "react";
import { CopyButton } from "../copy-button";
import { LessonSteps } from "./lesson-steps";
import { OrderAddress, OrderScan } from "./order-lab";

const PROMPT = `Periksa IDOR di aplikasi saya, yaitu data orang lain terbuka dengan mengganti id.
- Cari semua alamat dan fungsi yang menerima id dari pengguna: di URL, query, isi permintaan, atau server action.
- Untuk tiap id, pastikan server mengecek bahwa datanya milik pengguna yang sedang masuk, atau pengguna itu memang berhak.
- Id pengguna diambil dari sesi login, jangan dari permintaan.
- Berlaku juga untuk mengubah, menghapus, dan mengunduh file, bukan hanya melihat.
- Kalau memakai Supabase, cek RLS aktif di setiap tabel dan aturannya membatasi pemilik.
- Data milik orang lain dibalas 404, sama seperti data yang tidak ada.
- Tambahkan tes: pengguna B membuka data milik pengguna A dan mendapat 404.
Tunjukkan daftar alamat yang kamu periksa dan yang kamu ubah.`;

function Attack() {
	const [isScan, setIsScan] = useState(false);
	return (
		<>
			<p>{isScan ? "Nomor pesanan berurutan, jadi tinggal dicoba satu per satu. Komputer bisa melakukannya untuk ribuan nomor." : "Pesananmu nomor 42. Bagaimana kalau angkanya diganti 41? Klik Buka, lalu coba juga nomor lain."}</p>
			{isScan ? <OrderScan /> : <OrderAddress version="leaky" start="/orders/41" submitLabel="Buka" />}
			<details className="rounded-xl border border-line bg-surface p-5 text-base">
				<summary className="cursor-pointer font-semibold">Kenapa bisa begitu?</summary>
				<ul className="mt-3 list-disc space-y-2 pl-5">
					<li>Server mengecek bahwa kamu sudah masuk. Itu benar, kamu Budi.</li>
					<li>Tapi server lupa mengecek pesanan 41 itu milik siapa.</li>
					<li>Tombol ke pesanan orang lain memang tidak ada di halamanmu, tapi alamatnya tetap bisa diketik.</li>
				</ul>
			</details>
			<p className="text-base">
				<button type="button" onClick={() => setIsScan(!isScan)} className="min-h-11 text-left font-medium text-accent underline underline-offset-4">
					{isScan ? "Kembali ke serangan pertama" : "Coba serangan yang lebih parah: ambil semua pesanan"}
				</button>
			</p>
		</>
	);
}

const STEPS = [
	{
		id: "normal",
		name: "Kenali",
		title: "Halaman pesanan milikmu",
		content: (
			<>
				<p>Kamu masuk sebagai Budi, dan membuka pesananmu. Perhatikan alamatnya: ada nomor pesanan di ujungnya.</p>
				<OrderAddress version="leaky" start="/orders/42" submitLabel="Buka" />
				<p>Server memakai angka itu untuk mencari pesanannya. Angka itu bisa kamu ganti.</p>
			</>
		),
	},
	{ id: "attack", name: "Serang", title: "Ganti angkanya", content: <Attack /> },
	{
		id: "defend",
		name: "Tahan",
		title: "Alamat yang sama, toko yang mengecek pemiliknya",
		content: (
			<>
				<p>Kamu masih Budi, dan nomornya masih 41. Bedanya, toko ini juga mengecek pesanan itu milik siapa.</p>
				<OrderAddress version="safe" start="/orders/41" submitLabel="Buka lagi" />
				<p>Coba ganti ke 42. Pesananmu sendiri tetap terbuka.</p>
			</>
		),
	},
	{
		id: "fix",
		name: "Perbaiki",
		title: "Cara memperbaikinya di kodemu",
		content: (
			<>
				<p>Aturannya satu: setiap kali mencari data dari id, cek juga pemiliknya.</p>
				<div className="space-y-4 text-base">
					<figure>
						<figcaption className="font-semibold text-leak">Salah, hanya mencari nomornya</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`db.query("SELECT * FROM orders WHERE id = $1", [id])`}</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Benar, pemiliknya ikut dicek</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`db.query(
  "SELECT * FROM orders WHERE id = $1 AND user_id = $2",
  [id, session.userId]
)`}</pre>
					</figure>
				</div>
				<p className="text-base">Pakai Supabase? Aktifkan RLS di setiap tabel, dengan aturan yang membatasi pemiliknya. Nomor acak yang panjang membantu, tapi bukan pengganti pengecekan ini.</p>
				<div className="rounded-xl border border-line bg-surface p-5 text-base">
					<p className="font-semibold">Biar AI yang memeriksa kodemu</p>
					<p className="mt-1 mb-4 text-muted">Salin prompt ini, lalu tempel ke AI yang bisa membaca proyekmu.</p>
					<CopyButton text={PROMPT} label="Salin prompt" />
				</div>
				<p className="text-base text-muted">
					Mau mengetes API-mu sendiri untuk masalah ini?{" "}
					<Link href="/local" className="font-medium text-accent underline underline-offset-4">
						Buka pemeriksa akses
					</Link>
				</p>
			</>
		),
	},
];

export const IdorLesson = () => <LessonSteps title="IDOR" steps={STEPS} />;
