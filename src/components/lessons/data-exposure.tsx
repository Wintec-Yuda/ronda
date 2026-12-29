"use client";

import { ADDRESSES } from "@/modules/lessons/data-exposure/address";
import { CopyButton } from "../copy-button";
import { AnswerLab, ReviewPage } from "./answer-lab";
import { LessonSteps } from "./lesson-steps";
import { TwoAttacks } from "./two-attacks";

const PROMPT = `Periksa data yang bocor dari aplikasi saya.
- Cek setiap jawaban API: hanya kirim kolom yang dipakai tampilan. Cari select *, dan objek database yang dikirim utuh.
- Password, token, dan data pribadi orang lain tidak boleh ada di jawaban mana pun.
- Kalau memakai Next.js, cek juga data yang dikirim dari Server Component ke Client Component, karena ikut sampai ke browser.
- Cari kunci rahasia di kode yang dikirim ke browser. Variabel berawalan NEXT_PUBLIC_ selalu terlihat oleh semua orang.
- Pastikan .env, folder .git, cadangan database, dan source map tidak bisa dibuka lewat alamat web.
- Pastikan .env ada di .gitignore, dan cek riwayat git apakah pernah ikut ter-commit. Jangan tampilkan isinya, cukup sebutkan nama kuncinya.
- Pesan error ke pengguna dibuat umum. Rinciannya hanya dicatat di server, tanpa password atau token.
- Kalau memakai Supabase, ingat bahwa RLS membatasi baris, bukan kolom.
- Tambahkan tes: jawaban API hanya berisi kolom yang diizinkan.
Tunjukkan daftar tempat yang kamu ubah, dan kunci mana yang harus saya ganti.`;

const STEPS = [
	{
		id: "normal",
		name: "Kenali",
		title: "Ulasan di halaman produk",
		content: (
			<>
				<p>Halaman produk menampilkan ulasan pembeli: nama, nilai, dan komentarnya.</p>
				<ReviewPage />
				<p>
					Untuk menampilkannya, browser meminta data ke alamat <code className="font-mono">{ADDRESSES.reviews}</code>. Layar hanya menampilkan sebagian. Lalu apa saja yang sebenarnya dikirim?
				</p>
			</>
		),
	},
	{
		id: "attack",
		name: "Serang",
		title: "Buka alamatnya langsung",
		content: (
			<>
				<TwoAttacks
					first={{ intro: "Lewati halamannya, lalu buka alamat datanya. Lihat baris yang merah.", lab: <AnswerLab version="leaky" start={ADDRESSES.reviews} submitLabel="Buka" /> }}
					second={{ intro: "File .env berisi password dan kunci milik toko. Kalau ditaruh di folder yang salah, siapa pun bisa membukanya.", lab: <AnswerLab version="leaky" start={ADDRESSES.env} submitLabel="Buka" /> }}
					more="Coba serangan yang lebih parah: buka file .env"
				/>
				<details className="rounded-xl border border-line bg-surface p-5 text-base">
					<summary className="cursor-pointer font-semibold">Kenapa bisa begitu?</summary>
					<ul className="mt-3 list-disc space-y-2 pl-5">
						<li>Server mengirim seluruh isi baris, lalu tampilannya yang memilih. Padahal semuanya sudah sampai ke browser.</li>
						<li>Alamat seperti /.env mudah ditebak, dan sering dicoba oleh program otomatis.</li>
						<li>
							Pesan error juga bisa bocor. Coba buka <code className="font-mono break-all">{ADDRESSES.error}</code>
						</li>
					</ul>
				</details>
			</>
		),
	},
	{
		id: "defend",
		name: "Tahan",
		title: "Alamat yang sama, server yang memilih isinya",
		content: (
			<TwoAttacks
				first={{ intro: `Toko ini hanya mengirim yang tampil di layar. Coba juga ${ADDRESSES.error}, pesan error-nya tidak bercerita banyak.`, lab: <AnswerLab version="safe" start={ADDRESSES.reviews} submitLabel="Buka lagi" /> }}
				second={{ intro: "Di toko ini, file .env disimpan di luar folder yang bisa dibuka umum.", lab: <AnswerLab version="safe" start={ADDRESSES.env} submitLabel="Buka lagi" /> }}
				more="Coba juga file .env"
				back="Kembali ke alamat ulasan"
			/>
		),
	},
	{
		id: "fix",
		name: "Perbaiki",
		title: "Cara memperbaikinya di kodemu",
		content: (
			<>
				<p>Aturannya satu: kirim hanya yang dibutuhkan layar. Yang sudah sampai ke browser bukan rahasia lagi.</p>
				<div className="space-y-4 text-base">
					<figure>
						<figcaption className="font-semibold text-leak">Salah, semua kolom ikut terkirim</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">select * from reviews</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Benar, kolomnya disebut satu per satu</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">select name, stars, text from reviews</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Pesan error, rinciannya tinggal di server</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`console.error(error)
return reply(500, "Terjadi kesalahan, coba lagi")`}</pre>
					</figure>
				</div>
				<p className="text-base">
					File <code className="font-mono">.env</code> jangan ditaruh di folder <code className="font-mono">public</code> dan jangan masuk git. Kalau pernah terlanjur terbuka, ganti kuncinya. Menghapus filenya saja tidak cukup.
				</p>
				<p className="text-base">
					Pakai Next.js? Variabel berawalan <code className="font-mono break-all">NEXT_PUBLIC_</code> ikut terkirim ke browser, jadi jangan dipakai untuk rahasia.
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

export const DataExposureLesson = () => <LessonSteps title="Data bocor" steps={STEPS} />;
