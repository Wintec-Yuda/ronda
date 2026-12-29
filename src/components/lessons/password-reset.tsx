"use client";

import { CopyButton } from "../copy-button";
import { LessonSteps } from "./lesson-steps";
import { ResetLab } from "./reset-lab";
import { TwoAttacks } from "./two-attacks";

const PROMPT = `Periksa fitur lupa password di aplikasi saya.
- Kalau memakai layanan login seperti Supabase Auth, pakai fitur reset bawaannya. Jangan membuat sendiri.
- Kode reset dibuat dengan pembuat acak yang aman, misalnya randomBytes(32). Bukan nomor urut, waktu, Math.random, atau hasil olahan email.
- Yang disimpan di database adalah hash kodenya, bukan kode aslinya.
- Kode hanya berlaku sebentar, misalnya 15 menit, dan hanya sekali pakai. Memeriksa dan menandai terpakai dilakukan dalam satu perintah.
- Meminta kode baru membatalkan kode lama.
- Akun yang diganti ditentukan dari kodenya, bukan dari email atau id yang dikirim browser.
- Jawaban halaman lupa password sama persis, baik emailnya terdaftar maupun tidak.
- Batasi jumlah permintaan reset dan percobaan kode, per akun dan per alamat IP.
- Alamat di link diambil dari pengaturan server, bukan dari header Host.
- Setelah password diganti, keluarkan semua sesi lama dan kirim email pemberitahuan.
- Tambahkan tes: kode salah, kode yang sudah dipakai, dan kode kedaluwarsa ditolak.
Tunjukkan daftar tempat yang kamu ubah.`;

const STEPS = [
	{
		id: "normal",
		name: "Kenali",
		title: "Budi lupa password",
		content: (
			<>
				<p>Budi meminta link untuk membuat password baru. Toko mengirimnya lewat email, dan Budi membukanya.</p>
				<ResetLab version="leaky" mode="own" submitLabel="Buka link" />
				<p>Toko tidak menanyakan password lama. Siapa pun yang memegang kode di link itu boleh mengganti passwordnya.</p>
			</>
		),
	},
	{
		id: "attack",
		name: "Serang",
		title: "Ganti password orang lain",
		content: (
			<>
				<TwoAttacks
					first={{ intro: "Budi meminta reset untuk akunnya, lalu langsung meminta reset juga untuk akun Sari. Email Sari tidak bisa ia baca. Tapi kodenya sendiri 1041, jadi kode Sari kira-kira berapa?", lab: <ResetLab version="leaky" mode="guess" submitLabel="Buka link" /> }}
					second={{ intro: "Kali ini tidak perlu menebak. Sari pernah memakai link reset di komputer bersama, dan linknya masih ada di riwayat browser.", lab: <ResetLab version="leaky" mode="old" submitLabel="Buka link" /> }}
					more="Coba cara lain: pakai link lama"
				/>
				<details className="rounded-xl border border-line bg-surface p-5 text-base">
					<summary className="cursor-pointer font-semibold">Kenapa bisa begitu?</summary>
					<ul className="mt-3 list-disc space-y-2 pl-5">
						<li>Kodenya nomor urut. Melihat satu kode berarti tahu kode berikutnya.</li>
						<li>Toko tidak mencatat bahwa link sudah dipakai, dan tidak memberi batas waktu.</li>
						<li>Password Sari yang panjang dan rumit tidak menolong, karena tidak pernah ditanyakan.</li>
					</ul>
				</details>
			</>
		),
	},
	{
		id: "defend",
		name: "Tahan",
		title: "Kode acak, sebentar, dan sekali pakai",
		content: (
			<TwoAttacks
				first={{ intro: "Sekarang kodenya acak dan panjang. Kode di email Budi tidak memberi petunjuk apa pun tentang kode Sari. Coba juga salin kode Budi dan ganti satu hurufnya.", lab: <ResetLab version="safe" mode="guess" submitLabel="Buka link lagi" /> }}
				second={{ intro: "Kode Sari yang lama ini benar dan lengkap. Tapi toko mencatat bahwa kodenya sudah dipakai.", lab: <ResetLab version="safe" mode="old" submitLabel="Buka link lagi" /> }}
				more="Coba juga link lama"
			/>
		),
	},
	{
		id: "fix",
		name: "Perbaiki",
		title: "Cara memperbaikinya di kodemu",
		content: (
			<>
				<p>Aturannya satu: perlakukan link reset seperti kunci sementara. Tidak bisa ditebak, cepat mati, dan sekali pakai.</p>
				<div className="space-y-4 text-base">
					<figure>
						<figcaption className="font-semibold text-leak">Salah, kodenya bisa ditebak dan berlaku selamanya</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`const code = lastCode + 1
await saveReset({ userId, code })`}</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Benar, saat membuat link</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`const code = randomBytes(32).toString("base64url")
await saveReset({
  userId,
  codeHash: sha256(code),
  expiresAt: inMinutes(15),
})`}</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Benar, saat link dipakai</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`update resets set used_at = now()
where code_hash = $1
  and used_at is null
  and expires_at > now()
returning user_id`}</pre>
					</figure>
				</div>
				<p className="text-base">Yang disimpan hanya hash kodenya. Kalau isi database bocor, link yang masih berlaku tetap tidak bisa dipakai orang.</p>
				<p className="text-base">Pakai Supabase? Fitur reset password sudah ada di Supabase Auth. Pakai itu, jangan membuat sendiri.</p>
				<div className="rounded-xl border border-line bg-surface p-5 text-base">
					<p className="font-semibold">Biar AI yang memeriksa kodemu</p>
					<p className="mt-1 mb-4 text-muted">Salin prompt ini, lalu tempel ke AI yang bisa membaca proyekmu.</p>
					<CopyButton text={PROMPT} label="Salin prompt" />
				</div>
			</>
		),
	},
];

export const PasswordResetLesson = () => <LessonSteps title="Lupa password" steps={STEPS} />;
