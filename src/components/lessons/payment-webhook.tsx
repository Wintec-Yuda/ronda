"use client";

import { CopyButton } from "../copy-button";
import { LessonSteps } from "./lesson-steps";
import { NotifyLab } from "./notify-lab";
import { TwoAttacks } from "./two-attacks";

const PROMPT = `Periksa penerima notifikasi pembayaran (webhook) di aplikasi saya.
- Tanda tangannya wajib diperiksa sebelum isinya dipakai, sesuai dokumentasi resmi layanan pembayaran saya. Buka dokumentasinya, jangan menebak nama header atau rumusnya.
- Kalau rumusnya memakai isi mentah, hitung dari tulisan aslinya, bukan dari JSON yang sudah diurai.
- Bandingkan tanda tangan dengan timingSafeEqual.
- Cocokkan nomor pesanan, nominal, dan mata uangnya dengan data di database.
- Notifikasi yang sama bisa datang berkali-kali. Pastikan pesanan hanya diproses sekali, dan status lunas tidak bisa mundur.
- Halaman "pembayaran berhasil" di browser tidak boleh mengubah status pesanan. Hanya notifikasi yang sah, atau pengecekan langsung ke layanan pembayaran.
- Kunci rahasianya hanya ada di server, tidak di browser, aplikasi, atau git.
- Kunci mode uji dan mode asli dipisah.
- Tambahkan tes: tanpa tanda tangan ditolak, isi yang diubah ditolak, dan nominal yang berbeda ditolak.
Tunjukkan daftar tempat yang kamu ubah.`;

const STEPS = [
	{
		id: "normal",
		name: "Kenali",
		title: "Siapa yang bilang sudah lunas?",
		content: (
			<>
				<p>Budi membayar lewat layanan pembayaran. Setelah uangnya masuk, layanan itu mengirim notifikasi ke toko: pesanan ini sudah lunas.</p>
				<NotifyLab version="leaky" mode="pay" submitLabel="Bayar" />
				<p>Notifikasi itu cuma kiriman biasa ke sebuah alamat di toko. Kalau alamatnya diketahui orang, siapa pun bisa mengirim ke sana.</p>
				<p className="text-base text-muted">Layanan pembayarannya tiruan. Tidak ada uang sungguhan.</p>
			</>
		),
	},
	{
		id: "attack",
		name: "Serang",
		title: "Pura-pura jadi layanan pembayaran",
		content: (
			<>
				<TwoAttacks
					first={{ intro: "Kali ini Budi tidak membayar. Ia menulis sendiri notifikasinya, lalu mengirimnya ke toko.", lab: <NotifyLab version="leaky" mode="forge" submitLabel="Kirim" /> }}
					second={{ intro: "Budi sungguh membayar stiker Rp10.000, pesanan nomor 40. Notifikasi aslinya disalin, lalu nomor dan nominalnya diganti. Tanda tangannya tetap dari yang asli.", lab: <NotifyLab version="leaky" mode="alter" submitLabel="Kirim" /> }}
					more="Coba cara yang lebih rapi: ubah notifikasi asli"
				/>
				<details className="rounded-xl border border-line bg-surface p-5 text-base">
					<summary className="cursor-pointer font-semibold">Kenapa bisa begitu?</summary>
					<ul className="mt-3 list-disc space-y-2 pl-5">
						<li>Alamat penerima notifikasi harus terbuka untuk umum, supaya layanan pembayaran bisa mengirim ke sana.</li>
						<li>Bentuk notifikasinya tertulis di dokumentasi layanan pembayaran, jadi mudah ditiru.</li>
						<li>Toko hanya membaca isinya, dan tidak memeriksa siapa yang menulisnya.</li>
					</ul>
				</details>
			</>
		),
	},
	{
		id: "defend",
		name: "Tahan",
		title: "Notifikasi yang sama, tanda tangannya diperiksa",
		content: (
			<TwoAttacks
				first={{ intro: "Toko dan layanan pembayaran punya kunci rahasia yang sama. Tanda tangan yang benar hanya bisa dibuat dengan kunci itu.", lab: <NotifyLab version="safe" mode="forge" submitLabel="Kirim lagi" /> }}
				second={{ intro: "Tanda tangannya asli, tapi milik pesanan 40. Coba juga ganti isinya kembali menjadi 40 dan 10000, dan notifikasinya diterima.", lab: <NotifyLab version="safe" mode="alter" submitLabel="Kirim lagi" /> }}
				more="Coba juga notifikasi asli yang diubah"
			/>
		),
	},
	{
		id: "fix",
		name: "Perbaiki",
		title: "Cara memperbaikinya di kodemu",
		content: (
			<>
				<p>Aturannya satu: periksa tanda tangannya dulu, baru baca isinya.</p>
				<div className="space-y-4 text-base">
					<figure>
						<figcaption className="font-semibold text-leak">Salah, langsung percaya</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`const { order, status } = await request.json()
if (status === "paid") await markAsPaid(order)`}</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Benar, tanda tangan dan nominalnya dicocokkan</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`const body = await request.text()
if (!isSignedByService(body, request.headers)) {
  return reply(401)
}
const { order, status, amount } = JSON.parse(body)
const saved = await getOrder(order)
if (status !== "paid" || amount !== saved.total) {
  return reply(400)
}
await markAsPaid(order)`}</pre>
					</figure>
				</div>
				<p className="text-base">
					Isi <code className="font-mono">isSignedByService</code> berbeda untuk setiap layanan pembayaran. Ikuti dokumentasi resminya, dan pakai fungsi bawaan mereka kalau ada.
				</p>
				<p className="text-base">Halaman “pembayaran berhasil” di browser bukan bukti. Siapa pun bisa membuka alamatnya tanpa membayar.</p>
				<div className="rounded-xl border border-line bg-surface p-5 text-base">
					<p className="font-semibold">Biar AI yang memeriksa kodemu</p>
					<p className="mt-1 mb-4 text-muted">Salin prompt ini, lalu tempel ke AI yang bisa membaca proyekmu.</p>
					<CopyButton text={PROMPT} label="Salin prompt" />
				</div>
			</>
		),
	},
];

export const PaymentWebhookLesson = () => <LessonSteps title="Notifikasi pembayaran" steps={STEPS} />;
