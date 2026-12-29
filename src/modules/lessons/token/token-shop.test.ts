import { describe, expect, it } from "vitest";
import { changeName, encodePart, readPayload } from "./token";
import { createTokenShop } from "./token-shop";

const shop = createTokenShop(() => 1_800_000_000_000);
const open = (version: "leaky" | "safe", token: string) => {
	const { account, reason } = shop.open({ version, token });
	return account?.name ?? reason;
};

describe("pelajaran token", () => {
	it.each(["leaky", "safe"] as const)("token asli diterima di versi %s", (version) => expect(open(version, shop.issue(false))).toBe("Budi"));
	it("versi bocor percaya nama yang diganti dan token yang habis", () => {
		expect(open("leaky", changeName(shop.issue(false), "Ani"))).toBe("Ani");
		expect(open("leaky", shop.issue(true))).toBe("Budi");
	});
	it("versi aman menolak keduanya", () => {
		expect(open("safe", changeName(shop.issue(false), "Ani"))).toBe("signature");
		expect(open("safe", shop.issue(true))).toBe("expired");
	});
	it("versi aman menolak token tanpa tanda tangan, dari kunci lain, dan yang rusak", () => {
		const [header, payload] = shop.issue(false).split(".");
		const none = `${encodePart({ alg: "none" })}.${payload}.`;
		for (const token of [none, `${header}.${payload}`, createTokenShop(() => 1_800_000_000_000).issue(false), "", "a.b.c"]) expect(open("safe", token)).toBe("signature");
	});
	it("token rusak tidak membuat versi bocor berhenti", () => expect(open("leaky", "a.b.c")).toBe("unknown"));
	it("nama dengan huruf khusus tetap terbaca", () => expect(readPayload(changeName(shop.issue(false), "Añi 🙂"))?.name).toBe("Añi 🙂"));
});
