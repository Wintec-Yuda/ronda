import { describe, expect, it } from "vitest";
import { buildPrizePage } from "./prize-page";
import { otherHost } from "../two-sites";
import { corsHeaders } from "./sites";

const PRIZE = "http://localhost:3600";
const SHOP = "http://127.0.0.1:3600";

describe("pelajaran CORS", () => {
	it("versi bocor mengizinkan situs mana pun", () => expect(corsHeaders("leaky", PRIZE)["Access-Control-Allow-Origin"]).toBe(PRIZE));
	it("versi aman tidak mengizinkan situs lain", () => expect(corsHeaders("safe", PRIZE)).toEqual({}));
	it("permintaan dari halaman toko sendiri tidak butuh izin", () => expect(corsHeaders("leaky", null)).toEqual({}));
	it("dua situsnya selalu berbeda, dan bolak-balik", () => {
		expect(otherHost("127.0.0.1:3600")).toBe("localhost:3600");
		expect(otherHost("localhost:3600")).toBe("127.0.0.1:3600");
	});
	it("situs hadiah hanya bisa menghubungi toko contoh", () => {
		const { csp, html } = buildPrizePage("leaky", SHOP);
		expect(csp).toContain(`default-src 'none'`);
		expect(csp).toContain(`connect-src ${SHOP};`);
		expect(html.match(/https?:\/\/[^/"]+/g)?.every((origin) => origin === SHOP)).toBe(true);
	});
});
