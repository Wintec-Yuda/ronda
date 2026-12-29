"use client";

import { ADDRESSES } from "@/modules/lessons/ssrf/preview";
import { CopyButton } from "../copy-button";
import { LessonSteps } from "./lesson-steps";
import { PreviewLab } from "./preview-lab";
import { TwoAttacks } from "./two-attacks";

const PROMPT = `Periksa SSRF di aplikasi saya, yaitu server disuruh membuka alamat internal.
- Cari semua tempat server membuka alamat yang berasal dari pengguna: pratinjau tautan, unggah gambar lewat URL, webhook, impor file, pembuat PDF, dan pengoptimal gambar.
- Kalau situs tujuannya sudah diketahui, pakai daftar tetap dan cocokkan nama situsnya persis.
- Kalau harus menerima semua situs, hanya izinkan http dan https, cari IP-nya, lalu tolak IP dalam: localhost, 10.x, 172.16-31.x, 192.168.x, 169.254.x, dan padanan IPv6-nya.
- Sambungkan ke IP yang sudah diperiksa itu, supaya DNS tidak bisa berubah di tengah jalan.
- Jangan ikuti pengalihan, atau periksa ulang alamat barunya setiap kali.
- Batasi waktu tunggu dan ukuran jawaban, dan jangan kirim pesan error mentah ke pengguna.
- Kalau memakai Next.js, cek images.remotePatterns tidak mengizinkan semua situs.
- Tambahkan tes: http://localhost, http://127.1, dan http://169.254.169.254 ditolak.
Tunjukkan daftar tempat yang kamu ubah.`;

const STEPS = [
	{
		id: "normal",
		name: "Kenali",
		title: "Pratinjau tautan",
		content: (
			<>
				<p>Seperti di aplikasi chat: kamu menempel tautan, lalu muncul judul halamannya. Yang membuka tautan itu bukan browsermu, tapi server toko.</p>
				<PreviewLab version="leaky" start={ADDRESSES.normal} submitLabel="Tampilkan" />
				<p>Server berada di dalam jaringannya sendiri. Ia bisa membuka halaman yang tidak bisa kamu buka dari luar.</p>
				<p className="text-base text-muted">Jaringan di latihan ini tiruan. Ronda tidak membuka alamat sungguhan.</p>
			</>
		),
	},
	{
		id: "attack",
		name: "Serang",
		title: "Suruh server membuka pintunya sendiri",
		content: (
			<>
				<TwoAttacks
					first={{ intro: "Toko punya panel yang hanya bisa dibuka dari dalam server. Minta server yang membukanya untukmu.", lab: <PreviewLab version="leaky" start={ADDRESSES.internal} submitLabel="Serang" /> }}
					second={{ intro: "Di banyak layanan cloud, alamat ini berisi info server, kadang sampai kunci aksesnya. Hanya bisa dibuka dari dalam.", lab: <PreviewLab version="leaky" start={ADDRESSES.cloud} submitLabel="Serang" /> }}
					more="Coba serangan yang lebih parah: ambil kunci cloud"
				/>
				<details className="rounded-xl border border-line bg-surface p-5 text-base">
					<summary className="cursor-pointer font-semibold">Kenapa bisa begitu?</summary>
					<ul className="mt-3 list-disc space-y-2 pl-5">
						<li>
							<code className="font-mono font-bold">localhost</code> artinya “komputer ini sendiri”. Karena yang membuka adalah server, artinya server itu.
						</li>
						<li>Halaman dalam sering tidak memakai password, karena dianggap tidak bisa dijangkau orang luar.</li>
						<li>Server hanya menjalankan perintah, lalu menyerahkan hasilnya kepadamu.</li>
					</ul>
				</details>
			</>
		),
	},
	{
		id: "defend",
		name: "Tahan",
		title: "Alamat yang sama, server yang bertanya letaknya",
		content: (
			<TwoAttacks
				first={{ intro: `Toko ini mencari dulu letak alamatnya. Coba juga ${ADDRESSES.normal}, situs umum tetap bisa dibuka.`, lab: <PreviewLab version="safe" start={ADDRESSES.internal} submitLabel="Serang lagi" /> }}
				second={{ intro: "Namanya terlihat seperti situs biasa, tapi pemiliknya mengarahkannya ke dalam server. Karena yang dicek letaknya, bukan namanya, ini pun tertahan.", lab: <PreviewLab version="safe" start={ADDRESSES.disguised} submitLabel="Serang lagi" /> }}
				more="Coba alamat yang menyamar"
				back="Kembali ke alamat pertama"
			/>
		),
	},
	{
		id: "fix",
		name: "Perbaiki",
		title: "Cara memperbaikinya di kodemu",
		content: (
			<>
				<p>Aturannya satu: jangan biarkan pengguna menentukan ke mana servermu pergi.</p>
				<div className="space-y-4 text-base">
					<figure>
						<figcaption className="font-semibold text-leak">Salah, alamat apa pun dibuka</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">const page = await fetch(url)</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Benar, hanya situs yang ada di daftar</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`const ALLOWED = ["images.tokomu.com"]
const { protocol, hostname } = new URL(url)
if (protocol !== "https:" || !ALLOWED.includes(hostname)) {
  return reply(400)
}
const page = await fetch(url, { redirect: "error" })`}</pre>
					</figure>
				</div>
				<p className="text-base">Daftar tetap adalah cara paling aman. Kalau fiturmu harus menerima semua situs, periksa letaknya seperti toko di langkah 3. Aturannya lebih banyak, dan sudah ada di prompt di bawah.</p>
				<div className="rounded-xl border border-line bg-surface p-5 text-base">
					<p className="font-semibold">Biar AI yang memeriksa kodemu</p>
					<p className="mt-1 mb-4 text-muted">Salin prompt ini, lalu tempel ke AI yang bisa membaca proyekmu.</p>
					<CopyButton text={PROMPT} label="Salin prompt" />
				</div>
			</>
		),
	},
];

export const SsrfLesson = () => <LessonSteps title="SSRF" steps={STEPS} />;
