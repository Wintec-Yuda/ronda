import { describe, expect, it } from "vitest";
import nextConfig from "../../../../next.config";
import { buildPrizePage, buildShopPage, HEADERS, shopHeaders, shopPath } from "./pages";

const SHOP = "http://127.0.0.1:3600";

describe("pelajaran header keamanan", () => {
	it("versi bocor tanpa header, versi aman memasang semua yang dijelaskan", () => {
		expect(shopHeaders("leaky", "abc")).toEqual({});
		expect(Object.keys(shopHeaders("safe", "abc"))).toEqual(HEADERS.map(({ name }) => name));
	});
	it("versi aman hanya mengizinkan skrip bertanda, dan menolak ditampilkan situs lain", () => {
		const csp = shopHeaders("safe", "abc")["Content-Security-Policy"];
		expect(csp).toContain("script-src 'nonce-abc';");
		expect(csp).toContain("frame-ancestors 'self'");
	});
	it("skrip penyerang tidak punya tandanya, skrip toko punya", () => expect(buildShopPage("comments", "abc", SHOP).match(/<script[^>]*>/g)).toEqual(["<script>", '<script nonce="abc">']));
	it("situs hadiah hanya bisa menampilkan toko contoh", () => {
		const { csp, html } = buildPrizePage("leaky", SHOP);
		expect(csp).toContain(`frame-src ${SHOP};`);
		expect(html.match(/https?:\/\/[^/"]+/g)?.every((origin) => origin === SHOP)).toBe(true);
	});
	it("hanya toko contoh ini yang tidak kebagian header bawaan Ronda", async () => {
		const [{ source }] = await nextConfig.headers!();
		const isCovered = (path: string) => new RegExp(`^${source}$`).test(path);
		expect(isCovered(shopPath("leaky", "account").split("?")[0])).toBe(false);
		for (const path of ["/", "/access", "/lessons/security-headers", "/api/local/targets", "/api/local/lessons/security-headers/prize", "/api/local/lessons/security-headers/shop/lain"]) expect(isCovered(path)).toBe(true);
	});
});
