import { describe, expect, it } from "vitest";
import { GUESS, KNOWN_CODES, resetInput } from "./reset";
import { checkTicket, resetPassword } from "./reset-password";

describe("pelajaran lupa password", () => {
	it.each(["leaky", "safe"] as const)("Budi bisa memakai linknya sendiri di versi %s", (version) => expect(resetPassword({ version, code: KNOWN_CODES[version].own })).toMatchObject({ result: "changed", ticket: { owner: "Budi" } }));
	it("kode berurutan milik Sari bisa ditebak di versi bocor", () => expect(resetPassword({ version: "leaky", code: GUESS })).toMatchObject({ result: "changed", ticket: { owner: "Sari" } }));
	it("tebakan yang sama tidak dikenal di versi aman", () => expect(resetPassword({ version: "safe", code: GUESS })).toEqual({ result: "unknown", ticket: null }));
	it("link lama: bocor menerima, aman menolak", () => {
		expect(resetPassword({ version: "leaky", code: KNOWN_CODES.leaky.old }).result).toBe("changed");
		expect(resetPassword({ version: "safe", code: KNOWN_CODES.safe.old }).result).toBe("used");
	});
	it.each([[15, "changed"], [16, "expired"]])("link berumur %i menit: %s", (ageMinutes, result) => expect(checkTicket({ owner: "Sari", ageMinutes, isUsed: false })).toBe(result));
	it("spasi di ujung kode dibuang, dan kode kosong ditolak", () => {
		expect(resetInput.parse({ version: "safe", code: " 1042 " }).code).toBe("1042");
		expect(resetInput.safeParse({ version: "safe", code: " " }).success).toBe(false);
	});
});
