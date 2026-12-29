import { describe, expect, it } from "vitest";
import { ATTACKS } from "./attacks";
import type { SearchInput } from "./query";
import { searchProducts } from "./search";

const leaks = (version: SearchInput["version"], text: string) => searchProducts({ version, text }).rows.flatMap(({ leak }) => leak ?? []);

describe("pelajaran SQL injection", () => {
	it.each(["leaky", "safe"] as const)("pencarian biasa di versi %s hanya menampilkan produk umum", (version) => {
		expect(searchProducts({ version, text: "kopi" }).rows.map(({ name }) => name)).toEqual(["Kopi Susu", "Kopi Hitam"]);
	});
	it("serangan di versi bocor membuka yang rahasia", () => {
		expect(leaks("leaky", ATTACKS.everything)).toEqual(["secret", "secret"]);
		expect(leaks("leaky", ATTACKS.users)).toEqual(["user", "user"]);
	});
	it.each(Object.values(ATTACKS))("versi aman menahan %s", (text) => expect(searchProducts({ version: "safe", text })).toEqual({ rows: [], error: null }));
	it("satu tanda kutip merusak perintah versi bocor saja", () => {
		expect(searchProducts({ version: "leaky", text: "'" }).error).toBeTruthy();
		expect(searchProducts({ version: "safe", text: "'" }).error).toBeNull();
	});
	it("tidak bisa mengubah data", () => {
		searchProducts({ version: "leaky", text: "'; DROP TABLE products; --" });
		expect(searchProducts({ version: "leaky", text: "kopi" }).rows).toHaveLength(2);
	});
});
