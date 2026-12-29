import { type AddressInput, ADDRESSES, type Review, type Version } from "./address";

/** Semua isinya karangan. Alamat yang diketik hanya dicocokkan dengan daftar di sini, tidak pernah dibaca dari disk. */
const REVIEWS = [
	{ name: "Ani", stars: 5, text: "Kopinya wangi, kirimnya cepat.", email: "ani@example.com", phone: "0800-0000-0001", address: "Jalan Contoh 7", passwordHash: "contoh-password-teracak-1" },
	{ name: "Dodi", stars: 4, text: "Enak, tapi bungkusnya penyok.", email: "dodi@example.com", phone: "0800-0000-0002", address: "Jalan Contoh 21", passwordHash: "contoh-password-teracak-2" },
];
const ENV = "DATABASE_PASSWORD=contoh-password-database\nPAYMENT_KEY=contoh-kunci-pembayaran\n";

export type Answer = { status: number; type: "application/json" | "text/plain"; body: string };
const json = (status: number, data: unknown): Answer => ({ status, type: "application/json", body: JSON.stringify(data, null, 2) });

function openReviews(version: Version, product: string): Answer {
	if (!/^\d+$/.test(product)) {
		if (version === "safe") return json(400, { error: "Nomor produk harus angka" });
		return json(500, { error: "invalid input syntax for type integer", query: `select * from reviews where product_id = '${product}'`, file: "/srv/toko/api/ulasan.js:12" });
	}
	if (product !== "1") return json(200, []);
	const visible: Review[] = REVIEWS.map(({ name, stars, text }) => ({ name, stars, text }));
	// Versi bocor memang sengaja salah: seluruh isi baris dikirim, termasuk yang tidak tampil. Jangan ditiru.
	return json(200, version === "leaky" ? REVIEWS : visible);
}

export function openAddress({ version, address }: AddressInput): Answer {
	const site = "https://toko.example";
	const url = URL.canParse(address.trim(), site) ? new URL(address.trim(), site) : null;
	if (url?.origin === site && url.pathname === ADDRESSES.reviews) return openReviews(version, url.searchParams.get("produk") ?? "1");
	if (url?.origin === site && url.pathname === ADDRESSES.env && version === "leaky") return { status: 200, type: "text/plain", body: ENV };
	return { status: 404, type: "text/plain", body: "Tidak ada halaman di alamat ini." };
}
