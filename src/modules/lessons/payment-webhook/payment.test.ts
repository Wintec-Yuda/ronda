import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { buildBody } from "./notification";
import { pay, receive } from "./payment";

describe("pelajaran notifikasi pembayaran", () => {
	it.each(["leaky", "safe"] as const)("pembayaran sungguhan diterima di versi %s", (version) => expect(receive({ version, ...pay(41) })).toEqual({ result: "paid", order: 41, isSigned: true }));
	it("tanpa tanda tangan: bocor menerima, aman menolak", () => {
		const forged = { body: buildBody(41), signature: null };
		expect(receive({ version: "leaky", ...forged }).result).toBe("paid");
		expect(receive({ version: "safe", ...forged }).result).toBe("bad_signature");
	});
	it("tanda tangan pesanan lain tidak berlaku", () => {
		const altered = { body: buildBody(41), signature: pay(40).signature };
		expect(receive({ version: "leaky", ...altered }).result).toBe("paid");
		expect(receive({ version: "safe", ...altered }).result).toBe("bad_signature");
	});
	it("mengubah satu spasi saja sudah membatalkan tanda tangannya", () => {
		const { body, signature } = pay(41);
		expect(receive({ version: "safe", body: `${body} `, signature }).result).toBe("bad_signature");
	});
	it("nominal yang kurang ditolak walaupun tanda tangannya sah", () => {
		const body = '{ "order": 41, "status": "paid", "amount": 1000 }';
		const signature = createHmac("sha256", "contoh-kunci-notifikasi").update(body).digest("hex");
		expect(receive({ version: "safe", body, signature }).result).toBe("wrong_amount");
	});
	it.each(['{ "order": 99, "status": "paid" }', "bukan json"])("pesanan yang tidak ada tidak menjadi lunas: %s", (body) => expect(receive({ version: "leaky", body, signature: null }).result).toBe("no_order"));
	it("status selain paid tidak dianggap lunas", () => expect(receive({ version: "leaky", body: '{ "order": 41, "status": "pending" }', signature: null }).result).toBe("not_paid"));
});
