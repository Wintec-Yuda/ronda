"use client";

import { CopyButton } from "../copy-button";
import { HiddenButtonLab, ShopLab } from "./header-lab";
import { LessonSteps } from "./lesson-steps";
import { TwoAttacks } from "./two-attacks";

const PROMPT = `Pasang header keamanan di aplikasi saya.
- Cek dulu header yang sudah dikirim, termasuk yang dipasang hosting. Jangan memasang dua kali.
- X-Content-Type-Options: nosniff.
- Referrer-Policy: strict-origin-when-cross-origin.
- Content-Security-Policy dengan frame-ancestors 'self', object-src 'none', dan base-uri 'self'. Kalau halaman saya memang harus tampil di situs lain, tanyakan situs mana saja.
- Untuk script-src, mulai dari Content-Security-Policy-Report-Only. Catat dulu skrip apa saja yang dipakai, baru dinyalakan. Hindari 'unsafe-inline' dan 'unsafe-eval'.
- Strict-Transport-Security hanya untuk situs yang sudah selalu https. Mulai dari max-age pendek, dan jangan pakai preload tanpa bertanya.
- Permissions-Policy: matikan kamera, mikrofon, dan lokasi kalau tidak dipakai.
- Pastikan halaman login, pembayaran, dan peta tetap berjalan setelah header dipasang.
- Tambahkan tes: halaman utama mengirim semua header itu.
Tunjukkan header sebelum dan sesudahnya.`;

const STEPS = [
	{
		id: "normal",
		name: "Kenali",
		title: "Catatan kecil untuk browser",
		content: (
			<>
				<p>Setiap kali mengirim halaman, server bisa menyertakan header. Pembeli tidak melihatnya, tapi browser mematuhinya.</p>
				<ShopLab version="leaky" page="account" submitLabel="Buka halaman" />
				<p>Kalau header pengamannya tidak ada, browser memakai aturan yang paling longgar. Situs lain pun boleh menampilkan halaman toko ini di dalam halamannya.</p>
			</>
		),
	},
	{
		id: "attack",
		name: "Serang",
		title: "Tombol yang tidak terlihat",
		content: (
			<>
				<TwoAttacks
					first={{ intro: "Buka situsnya, lalu klik “Ambil hadiah”. Setelah itu, centang kotak di bawahnya untuk melihat apa yang sebenarnya kamu klik.", lab: <HiddenButtonLab version="leaky" submitLabel="Buka situsnya" /> }}
					second={{ intro: "Di toko ini sudah ada komentar berisi skrip, seperti di pelajaran XSS. Tidak ada header yang menahan browser menjalankannya.", lab: <ShopLab version="leaky" page="comments" submitLabel="Buka halaman" /> }}
					more="Coba serangan lain: skrip di komentar"
				/>
				<details className="rounded-xl border border-line bg-surface p-5 text-base">
					<summary className="cursor-pointer font-semibold">Kenapa bisa begitu?</summary>
					<ul className="mt-3 list-disc space-y-2 pl-5">
						<li>Situs mana pun boleh menampilkan halaman situs lain di dalamnya, kecuali halaman itu melarang.</li>
						<li>Penyerang membuat halaman toko tembus pandang, lalu menaruhnya tepat di atas tombol hadiah.</li>
						<li>Kliknya sungguhan dari Budi, di halaman toko yang asli. Jadi pengecekan asal di pelajaran CSRF tidak menolong.</li>
					</ul>
				</details>
			</>
		),
	},
	{
		id: "defend",
		name: "Tahan",
		title: "Halaman yang sama, dengan header",
		content: (
			<TwoAttacks
				first={{ intro: "Toko ini berpesan ke browser: jangan tampilkan saya di situs lain. Centang lagi kotaknya, tombol tokonya sudah tidak ada.", lab: <HiddenButtonLab version="safe" submitLabel="Buka lagi" /> }}
				second={{ intro: "Komentarnya masih berisi skrip yang sama. Tapi browser hanya boleh menjalankan skrip yang diberi tanda oleh toko.", lab: <ShopLab version="safe" page="comments" submitLabel="Buka lagi" /> }}
				more="Coba juga skrip di komentar"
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
				<p>Aturannya satu: pasang header di semua halaman, dari satu tempat.</p>
				<div className="space-y-4 text-base">
					<figure>
						<figcaption className="font-semibold text-leak">Salah, tidak ada header sama sekali</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{"const nextConfig = {}"}</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Benar, contoh untuk next.config.ts</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`const nextConfig = {
  headers: async () => [{
    source: "/:path*",
    headers: [
      { key: "Content-Security-Policy",
        value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ],
  }],
}`}</pre>
					</figure>
				</div>
				<p className="text-base">Contoh ini menahan tombol tersembunyi, tapi belum membatasi skrip. Aturan skrip harus dicocokkan dengan aplikasimu, karena kalau salah, halamanmu bisa ikut mati. Caranya ada di prompt di bawah.</p>
				<p className="text-base">Header adalah pagar kedua. Celah seperti XSS tetap harus diperbaiki di kodenya.</p>
				<div className="rounded-xl border border-line bg-surface p-5 text-base">
					<p className="font-semibold">Biar AI yang memeriksa kodemu</p>
					<p className="mt-1 mb-4 text-muted">Salin prompt ini, lalu tempel ke AI yang bisa membaca proyekmu.</p>
					<CopyButton text={PROMPT} label="Salin prompt" />
				</div>
			</>
		),
	},
];

export const SecurityHeadersLesson = () => <LessonSteps title="Header keamanan" steps={STEPS} />;
