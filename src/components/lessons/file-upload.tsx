"use client";

import { CopyButton } from "../copy-button";
import { LessonSteps } from "./lesson-steps";
import { TwoAttacks } from "./two-attacks";
import { UploadLab } from "./upload-lab";

const PROMPT = `Periksa fitur unggah file di aplikasi saya.
- Cari semua tempat yang menerima file dari pengguna.
- Jenis file ditentukan dari isinya, bukan dari nama atau content-type yang dikirim browser.
- Pakai daftar jenis yang boleh, misalnya png, jpg, dan webp. Jangan izinkan svg dan html, karena bisa berisi skrip.
- Nama file dibuat oleh server. Nama dari pengguna tidak dipakai untuk menyimpan.
- Batasi ukuran file di server, dan batasi berapa kali seseorang boleh mengunggah.
- Simpan di penyimpanan terpisah seperti bucket, bukan di folder kode aplikasi.
- Saat file dikirim balik, pakai content-type yang benar dan header X-Content-Type-Options: nosniff.
- Pengguna hanya boleh mengganti atau menghapus file miliknya sendiri.
- Tambahkan tes: file html yang dinamai foto.png ditolak, dan nama ../index.html tidak menimpa apa pun.
Tunjukkan daftar tempat yang kamu ubah.`;

const STEPS = [
	{
		id: "normal",
		name: "Kenali",
		title: "Budi mengganti foto profil",
		content: (
			<>
				<p>Budi mengunggah foto kucing. Toko menyimpannya, lalu siapa pun bisa membuka alamat fotonya.</p>
				<UploadLab version="leaky" samples={["photo"]} submitLabel="Unggah" />
				<p>Lihat baris “Disimpan”. Nama filenya persis seperti yang dikirim Budi. Tapi apakah server memeriksa isinya?</p>
			</>
		),
	},
	{
		id: "attack",
		name: "Serang",
		title: "Unggah sesuatu yang bukan foto",
		content: (
			<>
				<TwoAttacks
					first={{ intro: "Kali ini yang diunggah adalah halaman web berisi skrip. Unggah, lalu lihat apa yang tampil di alamat toko.", lab: <UploadLab version="leaky" samples={["page"]} submitLabel="Unggah" /> }}
					second={{ intro: "Tanda ../ di nama file artinya “naik satu folder”. Filenya keluar dari folder unggahan, lalu menimpa halaman depan toko.", lab: <UploadLab version="leaky" samples={["replace"]} submitLabel="Unggah" /> }}
					more="Coba serangan yang lebih parah: timpa halaman depan"
				/>
				<details className="rounded-xl border border-line bg-surface p-5 text-base">
					<summary className="cursor-pointer font-semibold">Kenapa bisa begitu?</summary>
					<ul className="mt-3 list-disc space-y-2 pl-5">
						<li>Pilihan “hanya gambar” di formulir cuma membantu pengguna. Kirimannya tetap bisa diganti.</li>
						<li>Nama file ditulis oleh pengirim, jadi isinya bisa apa saja, termasuk ../</li>
						<li>File itu dibuka dari alamat toko. Bagi browser, skripnya milik toko, sama seperti di pelajaran XSS.</li>
					</ul>
				</details>
			</>
		),
	},
	{
		id: "defend",
		name: "Tahan",
		title: "File yang sama, server yang melihat isinya",
		content: (
			<>
				<p>Toko ini memeriksa isi file dan membuat nama sendiri. Coba satu per satu, termasuk foto yang asli.</p>
				<UploadLab version="safe" samples={["page", "replace", "disguised", "photo"]} submitLabel="Unggah lagi" />
			</>
		),
	},
	{
		id: "fix",
		name: "Perbaiki",
		title: "Cara memperbaikinya di kodemu",
		content: (
			<>
				<p>Aturannya satu: jangan percaya nama file, periksa isinya dan buat nama sendiri.</p>
				<div className="space-y-4 text-base">
					<figure>
						<figcaption className="font-semibold text-leak">Salah, nama dari pengirim langsung dipakai</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{"await save(`uploads/${file.name}`, file)"}</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Benar, isinya dicek dan namanya dibuat server</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`if (file.size > 2_000_000) return reply(400)
const bytes = new Uint8Array(await file.arrayBuffer())
const type = await fileTypeFromBuffer(bytes)
if (!type || !["png", "jpg", "webp"].includes(type.ext)) {
  return reply(400)
}
await save(\`uploads/\${crypto.randomUUID()}.\${type.ext}\`, bytes)`}</pre>
					</figure>
				</div>
				<p className="text-base">
					<code className="font-mono">fileTypeFromBuffer</code> berasal dari paket <code className="font-mono">file-type</code>. Ia membaca awal isi file, bukan namanya.
				</p>
				<p className="text-base">Pakai Supabase Storage? Atur jenis file dan ukuran maksimal di bucket-nya. Itu pagar pertama, isinya tetap perlu dicek di server.</p>
				<div className="rounded-xl border border-line bg-surface p-5 text-base">
					<p className="font-semibold">Biar AI yang memeriksa kodemu</p>
					<p className="mt-1 mb-4 text-muted">Salin prompt ini, lalu tempel ke AI yang bisa membaca proyekmu.</p>
					<CopyButton text={PROMPT} label="Salin prompt" />
				</div>
			</>
		),
	},
];

export const FileUploadLesson = () => <LessonSteps title="Unggah file" steps={STEPS} />;
