"use client";

import { CopyButton } from "../copy-button";
import { OwnAccount, PrizeVisit } from "./account-lab";
import { LessonSteps } from "./lesson-steps";

const PROMPT = `Periksa CORS di aplikasi saya.
- Cari semua tempat yang mengatur Access-Control-Allow-Origin, termasuk pustaka cors, middleware, dan pengaturan hosting.
- Jangan memantulkan Origin dari permintaan, dan jangan mengizinkan "null".
- Izinkan hanya daftar alamat tetap, dicocokkan persis, bukan dengan "mengandung" atau "diakhiri".
- Tanda * hanya untuk data yang memang boleh dibaca siapa saja.
- Kalau halaman dan API satu alamat, hapus CORS-nya karena tidak dibutuhkan.
- Cookie masuk memakai SameSite=Lax atau Strict, HttpOnly, dan Secure.
- Tambahkan tes: permintaan dengan Origin https://situs-lain.example tidak mendapat Access-Control-Allow-Origin.
Tunjukkan daftar tempat yang kamu ubah.`;

const code = "font-mono font-bold break-words";

const STEPS = [
	{
		id: "normal",
		name: "Kenali",
		title: "Toko mengambil data akunmu",
		content: (
			<>
				<p>Bayangkan kamu Budi, dan sudah masuk ke toko. Halaman toko meminta data akunmu ke servernya sendiri.</p>
				<OwnAccount />
				<p>Browser punya aturan: situs lain tidak boleh membaca jawaban itu. CORS adalah cara server memberi pengecualian.</p>
			</>
		),
	},
	{
		id: "attack",
		name: "Serang",
		title: "Sekarang Budi membuka situs lain",
		content: (
			<>
				<p>Toko ini memberi izin ke semua situs. Buka situs hadiah sebagai Budi, lalu lihat apa yang didapat pemiliknya.</p>
				<PrizeVisit version="leaky" submitLabel="Buka situsnya" />
				<details className="rounded-xl border border-line bg-surface p-5 text-base">
					<summary className="cursor-pointer font-semibold">Kenapa bisa begitu?</summary>
					<ul className="mt-3 list-disc space-y-2 pl-5">
						<li>Situs hadiah menyuruh browser Budi meminta data ke toko. Budi tidak melihat apa-apa.</li>
						<li>
							Server toko membalas dengan <code className={code}>Access-Control-Allow-Origin</code> berisi alamat situs hadiah. Artinya “situs ini boleh membaca”.
						</li>
						<li>Browser menurut, lalu memberikan jawabannya.</li>
					</ul>
					<p className="mt-3 text-muted">
						<code className="font-mono">localhost</code> dan <code className="font-mono">127.0.0.1</code> sama-sama laptopmu, tapi tulisannya beda. Bagi browser, itu dua situs yang berbeda.
					</p>
					<p className="mt-3 text-muted">Di latihan ini server selalu menganggap Budi sudah masuk. Di situs sungguhan, itu tergantung juga pada pengaturan cookie-nya.</p>
				</details>
			</>
		),
	},
	{
		id: "defend",
		name: "Tahan",
		title: "Situs yang sama, toko yang tidak memberi izin",
		content: (
			<>
				<p>Situs hadiahnya persis sama. Bedanya, toko ini tidak mengizinkan situs lain.</p>
				<PrizeVisit version="safe" submitLabel="Buka lagi" />
				<p>Yang menahan di sini adalah browser Budi, bukan servernya. Karena itu CORS bukan pengganti login: orang yang meminta langsung tanpa browser tidak terkena aturan ini.</p>
			</>
		),
	},
	{
		id: "fix",
		name: "Perbaiki",
		title: "Cara memperbaikinya di kodemu",
		content: (
			<>
				<p>Aturannya satu: sebutkan situs yang boleh, jangan izinkan siapa pun yang meminta.</p>
				<div className="space-y-4 text-base">
					<figure>
						<figcaption className="font-semibold text-leak">Salah, semua yang meminta diizinkan</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`const origin = request.headers.get("origin")
headers.set("Access-Control-Allow-Origin", origin)`}</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Benar, hanya yang ada di daftar</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`const ALLOWED = ["https://app.tokomu.com"]
if (ALLOWED.includes(origin)) {
  headers.set("Access-Control-Allow-Origin", origin)
}`}</pre>
					</figure>
				</div>
				<p className="text-base">Halaman dan API-mu satu alamat, seperti kebanyakan proyek Next.js? Kamu tidak butuh CORS sama sekali.</p>
				<div className="rounded-xl border border-line bg-surface p-5 text-base">
					<p className="font-semibold">Biar AI yang memeriksa kodemu</p>
					<p className="mt-1 mb-4 text-muted">Salin prompt ini, lalu tempel ke AI yang bisa membaca proyekmu.</p>
					<CopyButton text={PROMPT} label="Salin prompt" />
				</div>
			</>
		),
	},
];

export const CorsLesson = () => <LessonSteps title="CORS" steps={STEPS} />;
