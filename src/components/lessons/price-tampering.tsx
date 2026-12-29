"use client";

import { ATTACKS } from "@/modules/lessons/price-tampering/order";
import { CopyButton } from "../copy-button";
import { CartLab } from "./cart-lab";
import { LessonSteps } from "./lesson-steps";
import { TwoAttacks } from "./two-attacks";

const PROMPT = `Periksa alur belanja dan pembayaran di aplikasi saya dari akal-akalan harga.
- Harga, diskon, ongkir, dan total selalu dihitung server dari database. Angka uang dari browser tidak dipakai.
- Browser cukup mengirim id produk, jumlah, dan kode voucher.
- Jumlah harus angka bulat, minimal 1, dan punya batas atas. Cek juga stoknya.
- Voucher diperiksa di server: masih berlaku, milik siapa, dan sudah dipakai berapa kali.
- Total tidak boleh minus setelah diskon.
- Nominal yang dikirim ke layanan pembayaran dihitung server, dan dicocokkan lagi saat notifikasi lunas datang.
- Kalau memakai Supabase, browser tidak boleh menulis kolom harga, total, atau status bayar secara langsung. Pakai fungsi di database atau di server.
- Simpan uang sebagai angka bulat, bukan pecahan.
- Tambahkan tes: price: 1 tidak mengubah total, dan quantity -1, 0, serta 0.5 ditolak.
Tunjukkan daftar tempat yang kamu ubah.`;

const STEPS = [
	{
		id: "normal",
		name: "Kenali",
		title: "Budi membeli kopi",
		content: (
			<>
				<p>Budi mengisi jumlah, lalu menekan Beli. Halaman menghitung harganya dan mengirim pesanan ke server.</p>
				<CartLab version="leaky" start="2" submitLabel="Beli" />
				<p>
					Lihat baris “Diterima”. Harganya ikut dikirim dari browser, padahal toko sudah tahu harganya sendiri.
				</p>
			</>
		),
	},
	{
		id: "attack",
		name: "Serang",
		title: "Tentukan harganya sendiri",
		content: (
			<>
				<TwoAttacks
					first={{ intro: "Kirimannya sama, tapi price diganti menjadi 1. Klik Kirim, lalu lihat berapa yang dibayar Budi.", lab: <CartLab version="leaky" isRaw start={ATTACKS.price} submitLabel="Kirim" /> }}
					second={{ intro: "Kali ini harganya tidak disentuh. Yang diganti jumlahnya, menjadi minus dua.", lab: <CartLab version="leaky" isRaw start={ATTACKS.quantity} submitLabel="Kirim" /> }}
					more="Coba serangan yang lebih parah: beli minus dua"
				/>
				<details className="rounded-xl border border-line bg-surface p-5 text-base">
					<summary className="cursor-pointer font-semibold">Kenapa bisa begitu?</summary>
					<ul className="mt-3 list-disc space-y-2 pl-5">
						<li>Semua yang datang dari browser bisa ditulis ulang, termasuk harga.</li>
						<li>Harga dikali minus dua hasilnya minus. Saldo dikurangi angka minus artinya bertambah.</li>
						<li>Tidak ada error dan tidak ada yang terlihat rusak. Server hanya menghitung dengan patuh.</li>
						<li>
							Coba juga jumlah <code className="font-mono">0.01</code>. Angkanya tidak minus, tapi tetap tidak masuk akal.
						</li>
					</ul>
				</details>
			</>
		),
	},
	{
		id: "defend",
		name: "Tahan",
		title: "Kiriman yang sama, server yang menghitung",
		content: (
			<TwoAttacks
				first={{ intro: "Toko ini mengambil harga dari databasenya sendiri. Harga dari Budi tidak dipakai.", lab: <CartLab version="safe" isRaw start={ATTACKS.price} submitLabel="Kirim lagi" /> }}
				second={{ intro: "Jumlahnya juga diperiksa: harus angka bulat, dan masuk akal.", lab: <CartLab version="safe" isRaw start={ATTACKS.quantity} submitLabel="Kirim lagi" /> }}
				more="Coba juga beli minus dua"
			/>
		),
	},
	{
		id: "fix",
		name: "Perbaiki",
		title: "Cara memperbaikinya di kodemu",
		content: (
			<>
				<p>Aturannya satu: browser hanya bilang mau beli apa dan berapa. Urusan uang dihitung server.</p>
				<div className="space-y-4 text-base">
					<figure>
						<figcaption className="font-semibold text-leak">Salah, percaya angka dari browser</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">const total = body.price * body.quantity</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Benar, harga dari database dan jumlahnya diperiksa</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`const { productId, quantity } = body
if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
  return reply(400)
}
const product = await getProduct(productId)
const total = product.price * quantity`}</pre>
					</figure>
				</div>
				<p className="text-base">Berlaku juga untuk diskon, ongkir, dan nominal yang dikirim ke layanan pembayaran. Semuanya angka uang, jadi semuanya dihitung server.</p>
				<p className="text-base">Pakai Supabase? Jangan biarkan browser menulis total atau status bayar langsung ke tabel. Pakai fungsi di database atau di server.</p>
				<div className="rounded-xl border border-line bg-surface p-5 text-base">
					<p className="font-semibold">Biar AI yang memeriksa kodemu</p>
					<p className="mt-1 mb-4 text-muted">Salin prompt ini, lalu tempel ke AI yang bisa membaca proyekmu.</p>
					<CopyButton text={PROMPT} label="Salin prompt" />
				</div>
			</>
		),
	},
];

export const PriceTamperingLesson = () => <LessonSteps title="Akal-akalan harga" steps={STEPS} />;
