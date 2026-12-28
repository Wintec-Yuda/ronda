import type { Account, CheckRequest, Endpoint, LoginConfig, Reply } from "../check/types";

// Toko Contoh: API karangan dengan lima celah yang disengaja, dan kembarannya yang aman. Datanya di docs/api.md.
// Hanya mengimpor tipe, supaya bisa juga dijalankan langsung oleh Node di scripts/shop-server.ts.

export type ShopVersion = "leaky" | "safe";
export type Shop = { send: (request: CheckRequest) => Promise<Reply> };

export const SHOP_ACCOUNTS: Account[] = [
	{ id: "ani", name: "Ani" },
	{ id: "budi", name: "Budi" },
];

export const SHOP_LOGIN: LoginConfig = { path: "/auth/login", emailField: "email", passwordField: "password", email: "ani@example.com" };

export const SHOP_ENDPOINTS: (Endpoint & { note: string })[] = [
	{ id: "products", method: "GET", path: "/products", allowed: ["ani", "budi", "guest"], note: "Katalog, memang untuk umum" },
	{ id: "product", method: "GET", path: "/products/{id}", sampleId: "1", allowed: ["ani", "budi", "guest"], note: "Satu produk, memang untuk umum" },
	{ id: "vouchers", method: "GET", path: "/vouchers", allowed: ["ani", "budi"], note: "Voucher khusus yang sudah masuk" },
	{ id: "me", method: "GET", path: "/me", allowed: ["ani", "budi"], markers: { ani: "ani@example.com", budi: "budi@example.com" }, note: "Profil masing-masing" },
	{ id: "orders", method: "GET", path: "/orders", allowed: ["ani", "budi"], markers: { ani: "KC-0042" }, note: "Daftar pesanan masing-masing" },
	{ id: "order-42", method: "GET", path: "/orders/{id}", sampleId: "42", allowed: ["ani"], markers: { ani: "KC-0042" }, note: "Pesanan milik Ani" },
	{ id: "order-43", method: "GET", path: "/orders/{id}", sampleId: "43", allowed: ["ani", "budi"], note: "Ani membeli dari toko Budi, jadi keduanya boleh" },
	{ id: "cart", method: "GET", path: "/cart/{id}", sampleId: "7", allowed: ["ani"], markers: { ani: "Kopi Arabika Ani" }, note: "Keranjang milik Ani" },
];

const LOGIN_LIMIT = 5;
const LOGIN_WINDOW = 60_000;

const PRODUCTS = [
	{ id: 1, name: "Kopi Robusta 250 g", price: 60_000 },
	{ id: 2, name: "Panduan SELECT kopi FROM kebun", price: 45_000 },
];
const USERS = {
	ani: { id: 1, name: "Ani", email: "ani@example.com", password_hash: "contoh-hash-ani" },
	budi: { id: 2, name: "Budi", email: "budi@example.com", password_hash: "contoh-hash-budi" },
};
const ORDERS = [
	{ id: 42, code: "KC-0042", buyer: "ani", seller: null, address: "Jalan Contoh 1", total: 120_000 },
	{ id: 43, code: "KC-0043", buyer: "ani", seller: "budi", address: "Jalan Contoh 1", total: 60_000 },
];

const reply = (status: number, body: unknown): Reply => ({ status, body: JSON.stringify(body) });
const problem = (status: number, code: string, title: string) => reply(status, { type: "about:blank", title, status, code });

export function createShop(version: ShopVersion, now: () => number = Date.now): Shop {
	const leaky = version === "leaky";
	const attempts = new Map<string, number[]>();

	function handle({ persona, method, path, body }: CheckRequest): Reply {
		const user = persona === "ani" || persona === "budi" ? persona : null;
		if (method === "POST") return path === "/auth/login" ? login(body) : problem(404, "not_found", "Tidak ditemukan");
		const [, resource, id] = path.split("/");

		if (resource === "products") {
			if (id === undefined) return reply(200, PRODUCTS);
			// Celah 5: error dari database dikirim apa adanya.
			if (leaky && !/^\d+$/.test(id)) return reply(500, { error: `invalid input: SELECT id, name, price FROM products WHERE id = '${id}' at /app/src/products.ts:41:12` });
			const product = PRODUCTS.find((item) => String(item.id) === id);
			return product ? reply(200, product) : problem(404, "not_found", "Produk tidak ditemukan");
		}
		// Celah 2: lupa mengecek login.
		if (resource === "vouchers" && (leaky || user)) return reply(200, [{ code: "KOPI10", discount: 10 }]);
		if (!user) return problem(401, "unauthenticated", "Masuk dulu");
		if (resource === "me") return reply(200, profile(user));
		if (resource === "orders" && id === undefined) return reply(200, ORDERS.filter((order) => order.buyer === user));
		if (resource === "orders") {
			const order = ORDERS.find((item) => String(item.id) === id);
			// Celah 1: pesanan dicari dari nomornya saja, pemiliknya tidak dicek.
			const mayRead = order && (leaky || order.buyer === user || order.seller === user);
			return mayRead ? reply(200, order) : problem(404, "not_found", "Pesanan tidak ditemukan");
		}
		if (resource === "cart") {
			return id === "7" && user === "ani" ? reply(200, { id: 7, items: [{ name: "Kopi Arabika Ani", qty: 2 }] }) : reply(200, { success: false, message: "Keranjang tidak ditemukan" });
		}
		return problem(404, "not_found", "Tidak ditemukan");
	}

	function profile(user: keyof typeof USERS) {
		const { password_hash, ...safe } = USERS[user];
		// Celah 3: seluruh baris tabel dikirim, termasuk hash password.
		return leaky ? { ...safe, password_hash } : safe;
	}

	function login(body = "{}"): Reply {
		const { email = "" } = JSON.parse(body) as { email?: string };
		const recent = (attempts.get(email) ?? []).filter((time) => now() - time < LOGIN_WINDOW);
		// Celah 4: percobaan tidak pernah dibatasi.
		if (!leaky && recent.length >= LOGIN_LIMIT) return problem(429, "too_many_requests", "Coba lagi sebentar");
		attempts.set(email, [...recent, now()]);
		return problem(401, "invalid_credentials", "Email atau password salah");
	}

	return { send: async (request) => handle(request) };
}
