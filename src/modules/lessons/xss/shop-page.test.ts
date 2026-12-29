import { describe, expect, it } from "vitest";
import { ATTACKS } from "./attacks";
import { buildShopPage, renderComment } from "./shop-page";

describe("pelajaran XSS", () => {
	it.each(Object.values(ATTACKS))("versi bocor memasang %s sebagai kode", (attack) => expect(buildShopPage("leaky", attack)).toContain(attack));
	it.each([...Object.values(ATTACKS), "<script>x()</script>"])("versi aman mengubah %s jadi tulisan", (attack) => {
		expect(renderComment("safe", attack)).not.toMatch(/[<>"']/);
		expect(buildShopPage("safe", attack)).not.toContain(attack);
	});
	it("komentar biasa sama di kedua versi", () => expect(renderComment("safe", "Kopinya enak!")).toBe(renderComment("leaky", "Kopinya enak!")));
	it("tanda & tidak diubah dua kali", () => expect(renderComment("safe", "&lt;")).toBe("&amp;lt;"));
	it("halamannya tidak boleh menghubungi internet", () => expect(buildShopPage("leaky", "")).toContain("default-src 'none'"));
});
