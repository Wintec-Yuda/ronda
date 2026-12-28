import { describe, expect, it } from "vitest";
import { countVerdicts, runChecks } from "../check/run-checks";
import type { CheckRequest } from "../check/types";
import { createShop, SHOP_ENDPOINTS, SHOP_LOGIN, type ShopVersion } from "./shop";

async function check(version: ShopVersion) {
	const shop = createShop(version);
	const requests: CheckRequest[] = [];
	const results = await runChecks(
		{ endpoints: SHOP_ENDPOINTS, login: SHOP_LOGIN, personas: ["ani", "budi", "guest"] },
		{ send: (request) => (requests.push(request), shop.send(request)) },
	);
	return { results, requests };
}

// Angkanya dari "Hasil yang harus keluar" di docs/api.md.
describe("Toko Contoh", () => {
	it("versi bocor: tepat lima celah, masing-masing di alamatnya", async () => {
		const { results, requests } = await check("leaky");
		expect(countVerdicts(results)).toEqual({ leaky: 5, unclear: 0, safe: 4, not_checked: 0 });
		expect(results.flatMap(({ label, findings }) => findings.map(({ slug }) => [label, slug]))).toEqual([
			["GET /products/1", "error-details"],
			["GET /vouchers", "guest-access"],
			["GET /me", "exposed-fields"],
			["GET /orders/42", "other-users-data"],
			["POST /auth/login", "login-limit"],
		]);
		expect(requests).toHaveLength(37);
	});

	it("versi aman: tidak ada tuduhan sama sekali", async () => {
		const { results, requests } = await check("safe");
		expect(countVerdicts(results)).toEqual({ leaky: 0, unclear: 0, safe: 9, not_checked: 0 });
		expect(requests).toHaveLength(33);
	});

	it("versi aman tetap bersih tanpa bantuan penanda, kecuali yang memang butuh", async () => {
		const shop = createShop("safe");
		const endpoints = SHOP_ENDPOINTS.map((endpoint) => ({ ...endpoint, markers: undefined }));
		const results = await runChecks({ endpoints, personas: ["ani", "budi", "guest"] }, { send: shop.send });
		expect(countVerdicts(results).leaky).toBe(0);
	});

	it("hasil tidak pernah memuat isi data", async () => {
		const text = JSON.stringify((await check("leaky")).results);
		for (const secret of ["contoh-hash", "Jalan Contoh", "KOPI10", "@example.com", "KC-0042"]) expect(text).not.toContain(secret);
	});
});
