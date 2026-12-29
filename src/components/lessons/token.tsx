"use client";

import { CopyButton } from "../copy-button";
import { LessonSteps } from "./lesson-steps";
import { TokenLab } from "./token-lab";
import { TwoAttacks } from "./two-attacks";

const PROMPT = `Periksa token login di aplikasi saya.
- Cari semua tempat yang membaca token atau sesi. Pastikan tanda tangannya diperiksa, bukan hanya dibaca (decode).
- Tentukan jenis algoritmanya di kode. Jangan percaya kolom alg dari token, dan tolak "none".
- Token kedaluwarsa ditolak. Masa berlakunya pendek, dan ada cara memperbaruinya.
- Kunci rahasia panjang dan acak, ada di environment variable, dan tidak masuk git atau kode browser.
- Password dan data rahasia tidak disimpan di dalam token, karena isinya bisa dibaca siapa saja.
- Kalau memakai Supabase, di server pakai getUser(), jangan percaya data dari getSession().
- Tambahkan tes: token yang namanya diganti, token kedaluwarsa, dan permintaan tanpa token dibalas 401.
Tunjukkan daftar tempat yang kamu ubah.`;

const STEPS = [
	{
		id: "normal",
		name: "Kenali",
		title: "Token itu seperti kartu tanda masuk",
		content: (
			<>
				<p>Setelah password-nya benar, server memberi token. Halaman berikutnya cukup menunjukkan token itu, jadi Budi tidak perlu mengetik password lagi.</p>
				<TokenLab version="leaky" kind="original" submitLabel="Masuk" />
				<p>Tanda tangannya dibuat server memakai kunci rahasia. Gunanya membuktikan bahwa isinya belum diubah orang.</p>
			</>
		),
	},
	{
		id: "attack",
		name: "Serang",
		title: "Ganti nama di kartunya",
		content: (
			<>
				<TwoAttacks
					first={{ intro: "Kamu punya token Budi. Ganti namanya menjadi Ani, lalu kirim ke toko.", lab: <TokenLab version="leaky" kind="forged" submitLabel="Serang" /> }}
					second={{ intro: "Token ini asli, tapi masa berlakunya sudah habis. Seharusnya tidak bisa dipakai lagi.", lab: <TokenLab version="leaky" kind="expired" submitLabel="Pakai token lama" /> }}
					more="Coba serangan lain: pakai token yang sudah habis"
				/>
				<details className="rounded-xl border border-line bg-surface p-5 text-base">
					<summary className="cursor-pointer font-semibold">Kenapa bisa begitu?</summary>
					<ul className="mt-3 list-disc space-y-2 pl-5">
						<li>Isi token bukan rahasia. Siapa pun bisa membukanya, mengubahnya, lalu menyusunnya lagi.</li>
						<li>Server ini hanya membaca nama di token, dan langsung percaya.</li>
						<li>Tanda tangan dan tanggalnya ada, tapi tidak pernah diperiksa. Seperti satpam yang hanya melihat nama di kartu.</li>
					</ul>
				</details>
			</>
		),
	},
	{
		id: "defend",
		name: "Tahan",
		title: "Token yang sama, toko yang memeriksa",
		content: (
			<TwoAttacks
				first={{ intro: "Kirim lagi token yang namanya diganti. Bedanya, toko ini memeriksa tanda tangan dan masa berlakunya. Coba juga isi Budi: isinya tidak berubah, jadi tetap diterima.", lab: <TokenLab version="safe" kind="forged" submitLabel="Serang lagi" /> }}
				second={{ intro: "Sekarang token lama Budi. Tanda tangannya asli, jadi yang diperiksa adalah tanggalnya.", lab: <TokenLab version="safe" kind="expired" submitLabel="Pakai token lama" /> }}
				more="Coba juga token yang sudah habis"
			/>
		),
	},
	{
		id: "fix",
		name: "Perbaiki",
		title: "Cara memperbaikinya di kodemu",
		content: (
			<>
				<p>Aturannya satu: periksa tokennya dulu, baru percaya isinya.</p>
				<div className="space-y-4 text-base">
					<figure>
						<figcaption className="font-semibold text-leak">Salah, hanya dibaca</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">const user = jwt.decode(token)</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Benar, tanda tangan dan masa berlakunya diperiksa</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`const user = jwt.verify(token, process.env.JWT_SECRET, {
  algorithms: ["HS256"],
})`}</pre>
					</figure>
				</div>
				<p className="text-base">
					Pakai Supabase? Di server, pakai <code className="font-mono">getUser()</code>. Jangan percaya data pengguna dari <code className="font-mono">getSession()</code>, karena itu belum diperiksa.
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

export const TokenLesson = () => <LessonSteps title="Login dan token" steps={STEPS} />;
