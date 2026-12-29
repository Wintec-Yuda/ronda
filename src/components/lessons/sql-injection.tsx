"use client";

import { useState } from "react";
import { ATTACKS } from "@/modules/lessons/sql-injection/attacks";
import { CopyButton } from "../copy-button";
import { LessonSteps } from "./lesson-steps";
import { SearchLab } from "./search-lab";

const PROMPT = `Periksa SQL injection di aplikasi saya.
- Cari semua query yang disusun dengan menempel teks: tanda +, \${...}, format, atau query mentah dari ORM.
- Ganti isian dari pengguna menjadi parameter, jangan ditempel ke perintah.
- Nama kolom atau urutan yang dipilih pengguna dicocokkan dengan daftar tetap, karena tidak bisa memakai parameter.
- Pesan error database tidak ditampilkan ke pengguna.
- Tambahkan tes: isian ' OR 1=1 -- tidak mengembalikan data tambahan.
Tunjukkan daftar query yang kamu ubah.`;

const countLeaks = (rows: { leak: string | null }[]) => rows.filter(({ leak }) => leak).length;

function Attack() {
	const [kind, setKind] = useState<keyof typeof ATTACKS>("everything");
	return (
		<>
			<p>Isian di bawah bukan nama produk, tapi potongan perintah database. Klik Serang, lalu lihat apa yang ikut keluar.</p>
			<SearchLab
				key={kind}
				version="leaky"
				start={ATTACKS[kind]}
				submitLabel="Serang"
				explain={({ reply }) => {
					if (reply.error) return { tone: "leak", text: "Database error. Ini pun tanda bahaya: isianmu berhasil merusak perintahnya." };
					const leaks = countLeaks(reply.rows);
					if (leaks === 0) return { tone: "plain", text: "Belum ada yang bocor. Coba isian contohnya." };
					return { tone: "leak", text: reply.rows.some(({ leak }) => leak === "user") ? `Bocor! Email dan password teracak milik ${leaks} pengguna keluar dari kotak pencarian.` : `Bocor! ${leaks} produk rahasia ikut keluar.` };
				}}
			/>
			<details className="rounded-xl border border-line bg-surface p-5 text-base">
				<summary className="cursor-pointer font-semibold">Kenapa bisa begitu?</summary>
				{kind === "everything" ? (
					<ul className="mt-3 list-disc space-y-2 pl-5">
						<li>
							<code className="font-mono font-bold">&apos;</code> menutup teks pencarian lebih cepat.
						</li>
						<li>
							<code className="font-mono font-bold">OR 1=1</code> artinya “atau 1 sama dengan 1”. Itu selalu benar, jadi semua produk cocok.
						</li>
						<li>
							<code className="font-mono font-bold">--</code> menyuruh database mengabaikan sisa perintahnya.
						</li>
					</ul>
				) : (
					<ul className="mt-3 list-disc space-y-2 pl-5">
						<li>
							<code className="font-mono font-bold">zzz&apos;</code> mencari produk yang tidak ada, lalu menutup teksnya.
						</li>
						<li>
							<code className="font-mono font-bold">UNION SELECT</code> menyambung hasil dari tabel lain, di sini tabel pengguna.
						</li>
					</ul>
				)}
			</details>
			<p className="text-base">
				<button type="button" onClick={() => setKind(kind === "everything" ? "users" : "everything")} className="min-h-11 font-medium text-accent underline underline-offset-4">
					{kind === "everything" ? "Coba serangan yang lebih parah: ambil data pengguna" : "Kembali ke serangan pertama"}
				</button>
			</p>
		</>
	);
}

const STEPS = [
	{
		id: "normal",
		name: "Kenali",
		title: "Kotak pencarian yang terlihat biasa",
		content: (
			<>
				<p>Waktu kamu mencari sesuatu, website menyusun perintah untuk database memakai tulisanmu. Coba dulu cara biasa.</p>
				<SearchLab version="leaky" start="kopi" submitLabel="Cari" explain={({ reply }) => (reply.error || countLeaks(reply.rows) > 0 ? { tone: "leak", text: "Wah, kamu sudah menemukan celahnya. Lanjut untuk memahaminya." } : { tone: "plain", text: `${reply.rows.length} produk ditemukan. Semuanya memang boleh dilihat umum.` })} />
				<p>Toko ini juga menyimpan produk rahasia yang tidak pernah muncul di pencarian. Seharusnya.</p>
			</>
		),
	},
	{ id: "attack", name: "Serang", title: "Sekarang tulis perintah, bukan nama produk", content: <Attack /> },
	{
		id: "defend",
		name: "Tahan",
		title: "Serangan yang sama, toko yang sudah diperbaiki",
		content: (
			<>
				<p>Isiannya persis sama. Bedanya, toko ini mengirim isianmu terpisah dari perintahnya.</p>
				<SearchLab version="safe" start={ATTACKS.everything} submitLabel="Serang lagi" explain={({ reply }) => (reply.rows.length > 0 ? { tone: "plain", text: `${reply.rows.length} produk ditemukan, dan semuanya memang untuk umum.` } : { tone: "safe", text: "Tertahan. Database mencari produk yang namanya memuat tulisan itu, dan tidak ada." })} />
				<p>Tulisanmu tetap menjadi tulisan. Tidak pernah berubah menjadi perintah.</p>
			</>
		),
	},
	{
		id: "fix",
		name: "Perbaiki",
		title: "Cara memperbaikinya di kodemu",
		content: (
			<>
				<p>Aturannya satu: jangan tempel isian pengguna ke dalam perintah database.</p>
				<div className="space-y-4 text-base">
					<figure>
						<figcaption className="font-semibold text-leak">Salah, isiannya ditempel</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`db.query(\`SELECT * FROM products
  WHERE name = '\${text}'\`)`}</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Benar, isiannya dikirim terpisah</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`db.query("SELECT * FROM products WHERE name = $1", [text])`}</pre>
					</figure>
				</div>
				<div className="rounded-xl border border-line bg-surface p-5 text-base">
					<p className="font-semibold">Biar AI yang memeriksa kodemu</p>
					<p className="mt-1 mb-4 text-muted">Salin prompt ini, lalu tempel ke AI yang bisa membaca proyekmu.</p>
					<CopyButton text={PROMPT} label="Salin prompt" />
				</div>
			</>
		),
	},
];

export const SqlInjectionLesson = () => <LessonSteps title="SQL injection" steps={STEPS} />;
