"use client";

import { ATTACKS } from "@/modules/lessons/mass-assignment/profile";
import { CopyButton } from "../copy-button";
import { LessonSteps } from "./lesson-steps";
import { ProfileLab } from "./profile-lab";
import { TwoAttacks } from "./two-attacks";

const PROMPT = `Periksa mass assignment di aplikasi saya, yaitu pengguna menyelipkan kolom yang tidak boleh ia ubah.
- Cari semua tempat yang menyimpan isi permintaan langsung ke database: spread (...body), Object.assign, atau update(body).
- Ganti dengan daftar kolom yang boleh, misalnya lewat skema zod atau dengan menyebut kolomnya satu per satu.
- Peran, saldo, harga, status bayar, dan id pemilik hanya diisi oleh server.
- Berlaku untuk membuat data baru juga, bukan hanya mengubah.
- Kalau memakai Supabase, ingat bahwa RLS membatasi baris, bukan kolom. Pindahkan peran dan saldo ke tabel yang tidak bisa diubah pengguna, atau batasi izin kolomnya.
- Tambahkan tes: kiriman berisi role: "admin" tidak mengubah peran.
Tunjukkan daftar tempat yang kamu ubah.`;

const STEPS = [
	{
		id: "normal",
		name: "Kenali",
		title: "Formulir ubah alamat",
		content: (
			<>
				<p>Budi pindah rumah, lalu mengganti alamatnya. Formulirnya cuma punya satu kolom.</p>
				<ProfileLab version="leaky" start="Jalan Baru 5" submitLabel="Simpan" />
				<p>Lihat baris “Diterima”. Browser mengirim nama kolom dan isinya. Kiriman itu bisa ditulis sendiri, tanpa lewat formulir.</p>
			</>
		),
	},
	{
		id: "attack",
		name: "Serang",
		title: "Selipkan kolom yang tidak ada di formulir",
		content: (
			<>
				<TwoAttacks
					first={{ intro: "Kirimannya masih mengubah alamat, tapi ada tambahan role. Klik Kirim, lalu lihat peran Budi.", lab: <ProfileLab version="leaky" isRaw start={ATTACKS.role} submitLabel="Kirim" /> }}
					second={{ intro: "Caranya sama, tapi kali ini yang diselipkan adalah saldo.", lab: <ProfileLab version="leaky" isRaw start={ATTACKS.balance} submitLabel="Kirim" /> }}
					more="Coba serangan lain: menambah saldo sendiri"
				/>
				<details className="rounded-xl border border-line bg-surface p-5 text-base">
					<summary className="cursor-pointer font-semibold">Kenapa bisa begitu?</summary>
					<ul className="mt-3 list-disc space-y-2 pl-5">
						<li>Formulir hanya membatasi tampilan. Isi kiriman tetap bisa diubah.</li>
						<li>Server menyimpan semua kolom yang datang, karena kodenya jadi lebih pendek.</li>
						<li>Nama kolom seperti role mudah ditebak, dan sering terlihat di jawaban API.</li>
					</ul>
				</details>
			</>
		),
	},
	{
		id: "defend",
		name: "Tahan",
		title: "Kiriman yang sama, server yang memilih",
		content: (
			<TwoAttacks
				first={{ intro: "Bedanya, toko ini hanya mengambil kolom yang memang boleh diubah.", lab: <ProfileLab version="safe" isRaw start={ATTACKS.role} submitLabel="Kirim lagi" /> }}
				second={{ intro: "Sekarang saldonya. Perhatikan, alamatnya tetap berubah.", lab: <ProfileLab version="safe" isRaw start={ATTACKS.balance} submitLabel="Kirim lagi" /> }}
				more="Coba juga menyelipkan saldo"
			/>
		),
	},
	{
		id: "fix",
		name: "Perbaiki",
		title: "Cara memperbaikinya di kodemu",
		content: (
			<>
				<p>Aturannya satu: sebutkan kolom yang boleh diubah, jangan simpan semua yang datang.</p>
				<div className="space-y-4 text-base">
					<figure>
						<figcaption className="font-semibold text-leak">Salah, semuanya disimpan</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">await updateUser(userId, body)</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Benar, kolomnya dipilih dulu</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`const { name, address } = body
await updateUser(userId, { name, address })`}</pre>
					</figure>
				</div>
				<p className="text-base">
					Pakai Supabase? RLS membatasi baris, bukan kolom. Kalau Budi boleh mengubah barisnya sendiri dan <code className="font-mono">role</code> ada di baris itu, ia bisa mengubahnya juga. Pindahkan peran dan saldo ke tabel terpisah.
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

export const MassAssignmentLesson = () => <LessonSteps title="Mass assignment" steps={STEPS} />;
