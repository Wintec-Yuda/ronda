import { describe, expect, it } from "vitest";
import { buildPrizePage } from "./prize-page";
import { START_BALANCE, STOLEN_AMOUNT, THIEF, transferInput } from "./transfer";
import { createTransferShop } from "./transfer-shop";

const SHOP = "http://127.0.0.1:3600";
const PRIZE = "http://localhost:3600";
const visit = "5b0c9b1e-6f0a-4c39-9a57-0d4b8f1f7a11";
const send = (version: "leaky" | "safe", origin: string | null) => createTransferShop().transfer({ version, visit, to: THIEF, amount: STOLEN_AMOUNT }, origin, SHOP);

describe("pelajaran CSRF", () => {
	it("versi bocor menerima kiriman dari situs lain", () => expect(send("leaky", PRIZE).balance).toBe(START_BALANCE - STOLEN_AMOUNT));
	it.each([PRIZE, "null", null])("versi aman menolak asal %s", (origin) => expect(send("safe", origin)).toMatchObject({ balance: START_BALANCE, last: { isAccepted: false } }));
	it("versi aman tetap menerima dari halamannya sendiri", () => expect(send("safe", SHOP).last?.isAccepted).toBe(true));
	it("saldo tidak bisa minus, dan putaran lain tidak ikut berubah", () => {
		const shop = createTransferShop();
		const input = { version: "leaky", visit, to: THIEF, amount: STOLEN_AMOUNT } as const;
		shop.transfer(input, PRIZE, SHOP);
		expect(shop.transfer(input, PRIZE, SHOP)).toMatchObject({ balance: START_BALANCE - STOLEN_AMOUNT, last: { isAccepted: false } });
		expect(shop.read("0e3a4f52-9a7c-4b0e-8a35-3a3f3f0a9c22")).toEqual({ balance: START_BALANCE, last: null });
	});
	it("formulir situs hadiah hanya menuju toko contoh, dan isinya sah", () => {
		const { html, csp } = buildPrizePage("leaky", visit, SHOP);
		expect(csp).toContain(`form-action ${SHOP};`);
		expect(html.match(/https?:\/\/[^/"]+/g)).toEqual([SHOP]);
		const fields = Object.fromEntries([...html.matchAll(/name="(\w+)" value="([^"]+)"/g)].map(([, name, value]) => [name, value]));
		expect(transferInput.safeParse(fields).success).toBe(true);
	});
	it.each(["0", "-5", "250001", "abc"])("jumlah %s ditolak", (amount) => expect(transferInput.safeParse({ version: "leaky", visit, to: "Ani", amount }).success).toBe(false));
});
