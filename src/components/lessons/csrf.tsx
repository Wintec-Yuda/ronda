"use client";

import { CopyButton } from "../copy-button";
import { LessonSteps } from "./lesson-steps";
import { OwnTransfer, PrizeTransfer } from "./transfer-lab";
import { TwoAttacks } from "./two-attacks";

const PROMPT = `Periksa CSRF di aplikasi saya, yaitu situs lain menyuruh browser pengguna melakukan aksi.
- Cari tahu dulu cara login disimpan. Kalau memakai cookie, lanjutkan. Kalau token dikirim lewat header Authorization, risikonya jauh lebih kecil.
- Cookie masuk memakai SameSite=Lax atau Strict, HttpOnly, dan Secure. Tulis dengan jelas, jangan mengandalkan bawaan browser.
- Setiap permintaan yang mengubah data mengecek header Origin sama dengan alamat aplikasi, atau memakai token CSRF.
- Permintaan GET tidak boleh mengubah data.
- Kalau memakai Next.js, Server Action sudah mengecek Origin, tapi Route Handler belum.
- Aksi penting seperti kirim uang atau ganti email meminta konfirmasi ulang.
- Tambahkan tes: permintaan dengan Origin https://situs-lain.example dibalas 403.
Tunjukkan daftar tempat yang kamu ubah.`;

const STEPS = [
	{
		id: "normal",
		name: "Kenali",
		title: "Budi mengirim saldo",
		content: (
			<>
				<p>Budi sudah masuk ke toko, lalu mengirim sebagian saldonya ke Ani. Ia menekan tombolnya sendiri.</p>
				<OwnTransfer version="leaky" />
				<p>Server tahu itu Budi karena browser selalu membawa tanda masuknya. Tapi apakah server tahu siapa yang menyuruh?</p>
			</>
		),
	},
	{
		id: "attack",
		name: "Serang",
		title: "Situs lain yang menekan tombolnya",
		content: (
			<>
				<p>Situs hadiah menyimpan formulir kirim saldo yang tidak terlihat, dan mengirimnya sendiri. Buka situsnya, lalu lihat saldo Budi.</p>
				<PrizeTransfer version="leaky" submitLabel="Buka situsnya" />
				<details className="rounded-xl border border-line bg-surface p-5 text-base">
					<summary className="cursor-pointer font-semibold">Kenapa bisa begitu?</summary>
					<ul className="mt-3 list-disc space-y-2 pl-5">
						<li>Situs mana pun boleh mengirim formulir ke situs lain. Itu cara kerja web sejak dulu.</li>
						<li>Yang mengirim adalah browser Budi, jadi bagi server itu terlihat seperti Budi.</li>
						<li>CORS tidak menolong. CORS menahan situs lain membaca jawaban, padahal di sini penyerang tidak perlu membaca apa pun.</li>
					</ul>
					<p className="mt-3 text-muted">Di latihan ini server selalu menganggap Budi sudah masuk. Di situs sungguhan, cookie login Budi harus ikut terkirim, dan pengaturan SameSite bisa mencegahnya.</p>
				</details>
			</>
		),
	},
	{
		id: "defend",
		name: "Tahan",
		title: "Situs yang sama, toko yang melihat asalnya",
		content: (
			<TwoAttacks
				first={{ intro: "Browser selalu menulis dari situs mana kiriman itu datang. Toko ini memeriksanya.", lab: <PrizeTransfer version="safe" submitLabel="Buka lagi" /> }}
				second={{ intro: "Budi tetap bisa mengirim saldo dari halaman toko sendiri.", lab: <OwnTransfer version="safe" /> }}
				more="Coba juga kirim saldo dari toko sendiri"
				back="Kembali ke situs hadiah"
			/>
		),
	},
	{
		id: "fix",
		name: "Perbaiki",
		title: "Cara memperbaikinya di kodemu",
		content: (
			<>
				<p>Aturannya satu: sebelum mengubah data, pastikan perintahnya datang dari situsmu sendiri.</p>
				<div className="space-y-4 text-base">
					<figure>
						<figcaption className="font-semibold text-leak">Salah, langsung dikerjakan</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`const user = await getCurrentUser()
await sendBalance(user, to, amount)`}</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Benar, asalnya dicek dulu</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`if (request.headers.get("origin") !== "https://tokomu.com") {
  return reply(403)
}
const user = await getCurrentUser()
await sendBalance(user, to, amount)`}</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Tambahan, cookie login tidak ikut dari situs lain</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`cookies.set("session", token, {
  httpOnly: true, secure: true, sameSite: "lax",
})`}</pre>
					</figure>
				</div>
				<p className="text-base">Pakai Next.js? Server Action sudah mengecek asalnya sendiri. Route Handler belum, jadi kamu yang harus menambahkannya.</p>
				<div className="rounded-xl border border-line bg-surface p-5 text-base">
					<p className="font-semibold">Biar AI yang memeriksa kodemu</p>
					<p className="mt-1 mb-4 text-muted">Salin prompt ini, lalu tempel ke AI yang bisa membaca proyekmu.</p>
					<CopyButton text={PROMPT} label="Salin prompt" />
				</div>
			</>
		),
	},
];

export const CsrfLesson = () => <LessonSteps title="CSRF" steps={STEPS} />;
