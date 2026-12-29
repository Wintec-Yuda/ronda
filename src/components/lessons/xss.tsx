"use client";

import { useState } from "react";
import { ATTACKS } from "@/modules/lessons/xss/attacks";
import { CopyButton } from "../copy-button";
import { CommentLab, type Outcome } from "./comment-lab";
import type { Verdict } from "./lab";
import { LessonSteps } from "./lesson-steps";

const PROMPT = `Periksa XSS di aplikasi saya.
- Cari semua tempat yang memasang isian pengguna sebagai HTML: innerHTML, dangerouslySetInnerHTML, v-html, atau template tanpa escape.
- Ganti menjadi teks biasa. Kalau memang harus HTML, bersihkan dulu dengan pustaka seperti DOMPurify.
- Tautan dari pengguna hanya boleh diawali http:// atau https://, jangan javascript:.
- Cookie masuk memakai HttpOnly, supaya tidak bisa dibaca skrip.
- Tambahkan tes: komentar <img src=x onerror=alert(1)> tampil sebagai tulisan.
Tunjukkan daftar tempat yang kamu ubah.`;

function explainAttack({ stolen, isChanged }: Outcome): Verdict {
	if (stolen) return { tone: "leak", text: "Bocor! Kode masuk Budi sampai ke penyerang. Budi cuma membuka halaman." };
	if (isChanged) return { tone: "leak", text: "Berhasil dibajak! Komentarmu mengubah judul toko di browser Budi." };
	return { tone: "plain", text: "Belum terjadi apa-apa. Coba isian contohnya." };
}

const code = "font-mono font-bold break-all";

function Attack() {
	const [kind, setKind] = useState<keyof typeof ATTACKS>("takeover");
	return (
		<>
			<p>{kind === "takeover" ? "Kali ini komentarnya berisi kode. Klik Serang, lalu lihat judul toko di halaman Budi." : "Kode ini membaca kode masuk Budi, lalu mengirimnya ke penyerang. Klik Serang."}</p>
			<CommentLab key={kind} version="leaky" start={ATTACKS[kind]} submitLabel="Serang" explain={explainAttack} />
			<details className="rounded-xl border border-line bg-surface p-5 text-base">
				<summary className="cursor-pointer font-semibold">Kenapa bisa begitu?</summary>
				<ul className="mt-3 list-disc space-y-2 pl-5">
					<li>
						<code className={code}>&lt;img src=x</code> memasang gambar yang tidak ada, jadi pasti gagal dimuat.
					</li>
					<li>
						<code className={code}>onerror=</code> artinya “kalau gagal, jalankan ini”.
					</li>
					{kind === "takeover" ? (
						<li>
							<code className={code}>judul.innerText</code> mengganti tulisan judul di halaman.
						</li>
					) : (
						<li>
							<code className={code}>kode.innerText</code> membaca kode masuk Budi, lalu <code className={code}>postMessage</code> mengirimnya keluar. Penyerang sungguhan mengirimnya ke servernya sendiri.
						</li>
					)}
				</ul>
			</details>
			<p className="text-base">
				<button type="button" onClick={() => setKind(kind === "takeover" ? "steal" : "takeover")} className="min-h-11 text-left font-medium text-accent underline underline-offset-4">
					{kind === "takeover" ? "Coba serangan yang lebih parah: curi kode masuk Budi" : "Kembali ke serangan pertama"}
				</button>
			</p>
		</>
	);
}

const STEPS = [
	{
		id: "normal",
		name: "Kenali",
		title: "Kolom komentar yang terlihat biasa",
		content: (
			<>
				<p>Kamu menulis komentar di sebuah toko. Nanti Budi, pengguna lain, membuka halaman itu dan melihat komentarmu.</p>
				<CommentLab version="leaky" start="Kopinya enak!" submitLabel="Kirim" explain={({ stolen, isChanged }) => (stolen || isChanged ? { tone: "leak", text: "Wah, kamu sudah menemukan celahnya. Lanjut untuk memahaminya." } : { tone: "plain", text: "Komentarmu tampil di halaman Budi." })} />
				<p>Ingat ini: tulisanmu dibuka oleh browser milik orang lain.</p>
			</>
		),
	},
	{ id: "attack", name: "Serang", title: "Sekarang tulis kode, bukan komentar", content: <Attack /> },
	{
		id: "defend",
		name: "Tahan",
		title: "Serangan yang sama, toko yang sudah diperbaiki",
		content: (
			<>
				<p>Isiannya persis sama. Bedanya, toko ini mengubah tanda khusus di komentarmu sebelum memasangnya di halaman.</p>
				<CommentLab version="safe" start={ATTACKS.steal} submitLabel="Serang lagi" explain={({ stolen, isChanged }) => (stolen || isChanged ? explainAttack({ stolen, isChanged }) : { tone: "safe", text: "Tertahan. Komentarmu tampil sebagai tulisan dan tidak dijalankan." })} />
				<p>Budi melihat kodenya sebagai tulisan aneh. Tidak ada yang berjalan di browsernya.</p>
			</>
		),
	},
	{
		id: "fix",
		name: "Perbaiki",
		title: "Cara memperbaikinya di kodemu",
		content: (
			<>
				<p>Aturannya satu: tampilkan isian pengguna sebagai teks, jangan dipasang sebagai HTML.</p>
				<div className="space-y-4 text-base">
					<figure>
						<figcaption className="font-semibold text-leak">Salah, dipasang sebagai HTML</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">element.innerHTML = comment</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Benar, ditampilkan sebagai teks</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">element.textContent = comment</pre>
					</figure>
				</div>
				<p className="text-base">
					Pakai React atau Next.js? <code className="font-mono">{"<p>{comment}</p>"}</code> sudah otomatis jadi teks. Yang perlu dicurigai adalah <code className="font-mono break-all">dangerouslySetInnerHTML</code>.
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

export const XssLesson = () => <LessonSteps title="XSS" steps={STEPS} />;
