import { describe, expect, it } from "vitest";
import { readBody } from "../flat-body";
import { ATTACKS, BALANCE, normalOrder } from "./order";
import { placeOrder } from "./place-order";

const place = (version: "leaky" | "safe", text: string) => placeOrder({ version, body: readBody(text)! });

describe("pelajaran akal-akalan harga", () => {
	it.each(["leaky", "safe"] as const)("belanja biasa dihitung benar di versi %s", (version) => expect(place(version, normalOrder(2))).toMatchObject({ result: "accepted", total: 90000, balance: 160000 }));
	it("versi bocor percaya harga dari pengirim", () => expect(place("leaky", ATTACKS.price)).toMatchObject({ result: "accepted", total: 2 }));
	it("versi bocor menambah saldo kalau jumlahnya minus", () => expect(place("leaky", ATTACKS.quantity)).toMatchObject({ result: "accepted", balance: BALANCE + 90000 }));
	it("versi aman memakai harga toko sendiri", () => expect(place("safe", ATTACKS.price)).toMatchObject({ result: "accepted", unitPrice: 45000, sentPrice: 1, total: 90000 }));
	it.each([-2, 0, 0.01, 21])("versi aman menolak jumlah %s, dan saldonya tetap", (quantity) => expect(place("safe", normalOrder(quantity))).toMatchObject({ result: "bad_quantity", balance: BALANCE }));
	it.each(["leaky", "safe"] as const)("saldo yang kurang ditolak di versi %s", (version) => expect(place(version, normalOrder(6))).toMatchObject({ result: "low_balance", balance: BALANCE }));
	it("jumlah yang bukan angka ditolak", () => expect(() => place("leaky", '{ "product": "kopi", "quantity": "2" }')).toThrow());
	it("produk lain tidak ada", () => expect(place("safe", '{ "product": "teh", "quantity": 1 }').result).toBe("no_product"));
});
