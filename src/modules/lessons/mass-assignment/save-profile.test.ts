import { describe, expect, it } from "vitest";
import { readBody } from "../flat-body";
import { ATTACKS, PROFILE } from "./profile";
import { saveProfile } from "./save-profile";

const save = (version: "leaky" | "safe", text: string) => saveProfile({ version, body: readBody(text)! });

describe("pelajaran mass assignment", () => {
	it.each(["leaky", "safe"] as const)("ubah alamat biasa jalan di versi %s", (version) => expect(save(version, '{ "address": "Jalan Baru 5" }').profile).toEqual({ ...PROFILE, address: "Jalan Baru 5" }));
	it("versi bocor ikut menyimpan peran dan saldo", () => {
		expect(save("leaky", ATTACKS.role).profile.role).toBe("admin");
		expect(save("leaky", ATTACKS.balance).profile.balance).toBe(9000000);
	});
	it.each(Object.values(ATTACKS))("versi aman hanya menyimpan alamatnya: %s", (text) => {
		const { profile, saved, ignored } = save("safe", text);
		expect(profile).toEqual({ ...PROFILE, address: "Jalan Baru 5" });
		expect(saved).toEqual(["address"]);
		expect(ignored).toHaveLength(1);
	});
	it("versi aman menolak alamat yang bukan tulisan", () => expect(() => save("safe", '{ "address": 5 }')).toThrow());
	it.each(["", "role: admin", "[1]", '"admin"', '{ "a": { "b": 1 } }'])("isian %j bukan kiriman yang sah", (text) => expect(readBody(text)).toBeNull());
});
