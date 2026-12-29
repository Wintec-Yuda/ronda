"use client";

import { LOCK_MINUTES, MAX_WRONG } from "@/modules/lessons/rate-limit/attempt";
import { CopyButton } from "../copy-button";
import { LessonSteps } from "./lesson-steps";
import { PinForm, PinGuesser } from "./login-lab";

const PROMPT = `Periksa rate limit di aplikasi saya.
- Cari alamat yang bisa ditebak atau disalahgunakan berulang kali: masuk, kode OTP, lupa password, daftar, kirim email atau SMS.
- Batasi percobaan masuk yang salah, misalnya ${MAX_WRONG} kali per ${LOCK_MINUTES} menit, lalu balas 429 dengan Retry-After.
- Hitung per akun dan juga per alamat IP. Jangan mengunci akun selamanya, supaya orang iseng tidak bisa mengunci akun orang lain.
- Simpan hitungannya di database atau Redis, bukan di memori server.
- Kalau memakai layanan login seperti Supabase atau Clerk, cek batas bawaannya dulu.
- Tambahkan tes: percobaan setelah batasnya dibalas 429, walau password-nya benar.
Tunjukkan daftar alamat yang kamu batasi.`;

const STEPS = [
	{
		id: "normal",
		name: "Kenali",
		title: "Halaman masuk yang tidak pernah capek",
		content: (
			<>
				<p>Budi masuk ke toko memakai PIN 4 angka. Coba tebak PIN-nya beberapa kali.</p>
				<PinForm />
				<p>Perhatikan, server tidak pernah bilang “cukup”. Dengan tangan memang lama. Bagaimana kalau komputer yang menebak?</p>
			</>
		),
	},
	{
		id: "attack",
		name: "Serang",
		title: "Biarkan komputer yang menebak",
		content: (
			<>
				<p>PIN 4 angka hanya punya 10.000 kemungkinan. Komputer mencobanya satu per satu.</p>
				<PinGuesser version="leaky" submitLabel="Serang" />
				<details className="rounded-xl border border-line bg-surface p-5 text-base">
					<summary className="cursor-pointer font-semibold">Kenapa bisa begitu?</summary>
					<ul className="mt-3 list-disc space-y-2 pl-5">
						<li>Tidak ada kode aneh di sini. Tebakannya permintaan masuk biasa, hanya sangat banyak.</li>
						<li>Server menilai tiap tebakan sendiri-sendiri, dan tidak ingat sudah berapa kali salah.</li>
						<li>Password juga bisa ditebak begini, memakai daftar password yang sering dipakai orang.</li>
					</ul>
				</details>
			</>
		),
	},
	{
		id: "defend",
		name: "Tahan",
		title: "Serangan yang sama, toko yang menghitung",
		content: (
			<>
				<p>
					Toko ini ingat berapa kali tebakannya salah. Batasnya {MAX_WRONG} kali, lalu harus menunggu {LOCK_MINUTES} menit.
				</p>
				<PinGuesser version="safe" submitLabel="Serang lagi" />
				<p>Dengan batas ini, mencoba semua 10.000 PIN butuh sekitar 3 minggu, bukan hitungan menit.</p>
				<p className="text-base text-muted">Di latihan ini, tiap klik dihitung dari nol lagi supaya bisa kamu ulang.</p>
			</>
		),
	},
	{
		id: "fix",
		name: "Perbaiki",
		title: "Cara memperbaikinya di kodemu",
		content: (
			<>
				<p>Aturannya satu: hitung percobaan yang salah, dan berhenti melayani kalau sudah terlalu banyak.</p>
				<div className="space-y-4 text-base">
					<figure>
						<figcaption className="font-semibold text-leak">Salah, langsung dicek tanpa dihitung</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`if (!isCorrect(pin)) return reply(401)`}</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Benar, hitungannya dicek lebih dulu</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`if (await countWrong(userId) >= ${MAX_WRONG}) return reply(429)
if (!isCorrect(pin)) {
  await addWrong(userId)
  return reply(401)
}`}</pre>
					</figure>
				</div>
				<p className="text-base">Simpan hitungannya di database atau Redis. Kalau hanya di memori, hitungannya hilang setiap server menyala ulang.</p>
				<div className="rounded-xl border border-line bg-surface p-5 text-base">
					<p className="font-semibold">Biar AI yang memeriksa kodemu</p>
					<p className="mt-1 mb-4 text-muted">Salin prompt ini, lalu tempel ke AI yang bisa membaca proyekmu.</p>
					<CopyButton text={PROMPT} label="Salin prompt" />
				</div>
			</>
		),
	},
];

export const RateLimitLesson = () => <LessonSteps title="Rate limit" steps={STEPS} />;
