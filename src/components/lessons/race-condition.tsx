"use client";

import { CopyButton } from "../copy-button";
import { ClaimLab } from "./claim-lab";
import { LessonSteps } from "./lesson-steps";
import { TwoAttacks } from "./two-attacks";

const PROMPT = `Periksa race condition di aplikasi saya, yaitu beberapa permintaan yang datang bersamaan.
- Cari semua kode yang membaca data dulu, memeriksanya, lalu menulis di langkah terpisah. Utamakan saldo, stok, voucher, kuota, dan status bayar.
- Gabungkan pemeriksaan dan penulisan dalam satu perintah update bersyarat, atau pakai transaksi dengan penguncian baris.
- Semua perubahan yang saling terkait ada di satu transaksi: kalau satu gagal, semuanya batal.
- Tambahkan pagar di database: unique untuk pemakaian voucher per orang, dan check supaya saldo dan stok tidak minus.
- Untuk pembayaran dan pembuatan pesanan, pakai kunci idempotensi supaya kiriman yang sama tidak diproses dua kali.
- Kalau memakai Supabase, pindahkan ke fungsi di database, bukan select lalu update dari kode.
- Mematikan tombol setelah diklik tetap berguna, tapi jangan dijadikan satu-satunya pagar.
- Tambahkan tes: lima permintaan bersamaan dengan voucher yang sama hanya diterima satu. Jalankan di database lokal.
Tunjukkan daftar tempat yang kamu ubah.`;

const STEPS = [
	{
		id: "normal",
		name: "Kenali",
		title: "Voucher sekali pakai",
		content: (
			<>
				<p>Budi punya voucher yang hanya bisa dipakai sekali. Tekan tombolnya dua kali, bergantian.</p>
				<ClaimLab version="leaky" action="voucher" submitLabel="Pakai voucher" />
				<p>Klik kedua ditolak, jadi pemeriksaannya memang ada. Lalu bagaimana kalau kliknya tidak bergantian?</p>
			</>
		),
	},
	{
		id: "attack",
		name: "Serang",
		title: "Kirim lima sekaligus",
		content: (
			<>
				<TwoAttacks
					first={{ intro: "Voucher yang sama dikirim lima kali di saat yang sama. Lihat urutan kejadian di servernya.", lab: <ClaimLab version="leaky" action="voucher" isBurst submitLabel="Kirim 5 sekaligus" /> }}
					second={{ intro: "Sekarang belanja. Saldo Budi hanya cukup untuk satu sepatu, tapi pesanannya dikirim lima kali barengan.", lab: <ClaimLab version="leaky" action="shoes" isBurst submitLabel="Beli 5 sekaligus" /> }}
					more="Coba serangan yang lebih parah: belanja melebihi saldo"
				/>
				<details className="rounded-xl border border-line bg-surface p-5 text-base">
					<summary className="cursor-pointer font-semibold">Kenapa bisa begitu?</summary>
					<ul className="mt-3 list-disc space-y-2 pl-5">
						<li>Server memeriksa dulu, baru mencatat. Di antaranya ada jeda, walaupun sangat singkat.</li>
						<li>Kelima kiriman memeriksa sebelum ada yang mencatat. Jadi semuanya melihat “belum dipakai”.</li>
						<li>Tidak harus penyerang. Klik dua kali saat internet lambat juga bisa memicunya.</li>
					</ul>
					<p className="mt-3 text-muted">Jeda di toko contoh dibuat agak lama supaya selalu terlihat. Di aplikasi sungguhan jedanya lebih singkat, jadi hasilnya kadang berhasil, kadang tidak.</p>
				</details>
			</>
		),
	},
	{
		id: "defend",
		name: "Tahan",
		title: "Lima kiriman yang sama, satu langkah",
		content: (
			<TwoAttacks
				first={{ intro: "Toko ini memeriksa dan mencatat dalam satu langkah. Yang pertama sampai diterima, sisanya ditolak.", lab: <ClaimLab version="safe" action="voucher" isBurst submitLabel="Kirim 5 lagi" /> }}
				second={{ intro: "Belanjanya juga begitu. Saldo hanya dipotong kalau saat itu memang masih cukup.", lab: <ClaimLab version="safe" action="shoes" isBurst submitLabel="Beli 5 lagi" /> }}
				more="Coba juga belanja melebihi saldo"
			/>
		),
	},
	{
		id: "fix",
		name: "Perbaiki",
		title: "Cara memperbaikinya di kodemu",
		content: (
			<>
				<p>Aturannya satu: memeriksa dan mencatat harus jadi satu perintah di database.</p>
				<div className="space-y-4 text-base">
					<figure>
						<figcaption className="font-semibold text-leak">Salah, ada jeda di antaranya</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`const voucher = await getVoucher(code)
if (voucher.isUsed) return reply(400)
await markAsUsed(code)`}</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Benar, syaratnya ikut di perintah update</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`update vouchers set is_used = true
where code = $1 and is_used = false
returning amount`}</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Sama untuk saldo</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`update users set balance = balance - $1
where id = $2 and balance >= $1
returning balance`}</pre>
					</figure>
				</div>
				<p className="text-base">Kalau tidak ada baris yang kembali, artinya ditolak. Menandai voucher dan menambah saldo juga harus dalam satu transaksi, supaya tidak ada yang tercatat setengah.</p>
				<p className="text-base">Pakai Supabase? Taruh keduanya di satu fungsi database, lalu panggil fungsinya. Mematikan tombol setelah diklik hanya mencegah klik ganda yang tidak sengaja.</p>
				<div className="rounded-xl border border-line bg-surface p-5 text-base">
					<p className="font-semibold">Biar AI yang memeriksa kodemu</p>
					<p className="mt-1 mb-4 text-muted">Salin prompt ini, lalu tempel ke AI yang bisa membaca proyekmu.</p>
					<CopyButton text={PROMPT} label="Salin prompt" />
				</div>
			</>
		),
	},
];

export const RaceConditionLesson = () => <LessonSteps title="Klik bersamaan" steps={STEPS} />;
