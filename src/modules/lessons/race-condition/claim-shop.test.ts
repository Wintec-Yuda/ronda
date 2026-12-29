import { describe, expect, it } from "vitest";
import { BURST, type ClaimInput, claimInput } from "./claim";
import { createClaimShop } from "./claim-shop";

const visit = "5b0c9b1e-6f0a-4c39-9a57-0d4b8f1f7a11";
type Kind = Pick<ClaimInput, "version" | "action">;
const newShop = () => createClaimShop(() => new Promise((resolve) => setTimeout(resolve, 1)));

async function burst(kind: Kind) {
	const shop = newShop();
	await Promise.all(Array.from({ length: BURST }, (_, index) => shop.claim({ ...kind, visit, number: index + 1 })));
	return shop.read(visit);
}

describe("pelajaran klik bersamaan", () => {
	it.each(["leaky", "safe"] as const)("satu per satu, voucher kedua ditolak di versi %s", async (version) => {
		const shop = newShop();
		await shop.claim({ version, action: "voucher", visit, number: 1 });
		expect(await shop.claim({ version, action: "voucher", visit, number: 1 })).toMatchObject({ accepted: 1, balance: 150000 });
	});
	it("barengan, versi bocor menerima semuanya", async () => {
		expect(await burst({ version: "leaky", action: "voucher" })).toMatchObject({ accepted: BURST, balance: 350000 });
		expect(await burst({ version: "leaky", action: "shoes" })).toMatchObject({ accepted: BURST, balance: -400000 });
	});
	it("versi bocor memeriksa semuanya sebelum mencatat satu pun", async () => {
		const { log } = await burst({ version: "leaky", action: "voucher" });
		expect(log.slice(0, BURST).every(({ event }) => event === "checked")).toBe(true);
	});
	it("barengan, versi aman hanya menerima satu", async () => {
		expect(await burst({ version: "safe", action: "voucher" })).toMatchObject({ accepted: 1, balance: 150000 });
		expect(await burst({ version: "safe", action: "shoes" })).toMatchObject({ accepted: 1, balance: 0 });
	});
	it("nomor kiriman dibatasi", () => expect(claimInput.safeParse({ version: "leaky", action: "voucher", visit, number: BURST + 1 }).success).toBe(false));
});
