import { describe, expect, it } from "vitest";
import { LOGGED_IN, orderInput, readOrderId } from "./order";
import { findOrder } from "./orders";

const owners = (version: "leaky" | "safe") => [40, 41, 42, 43, 44, 45].map((id) => findOrder({ version, id })?.owner ?? null);

describe("pelajaran IDOR", () => {
	it("versi bocor membuka pesanan siapa saja", () => expect(owners("leaky")).toEqual([null, "Ani", "Budi", "Citra", "Dewi", null]));
	it("versi aman hanya membuka milik yang sedang masuk", () => expect(owners("safe")).toEqual([null, null, LOGGED_IN, null, null, null]));
	it("pesanan milik orang lain dan yang tidak ada dijawab sama", () => expect(findOrder({ version: "safe", id: 41 })).toEqual(findOrder({ version: "safe", id: 9999 })));
	it("alamat yang diketik dibaca nomornya", () => {
		expect(readOrderId(" /orders/41 ")).toBe(41);
		for (const address of ["/orders/", "/orders/abc", "/orders/41/x", "/users/41", "41"]) expect(readOrderId(address)).toBeNull();
	});
	it.each(["abc", "-1", "12345", "1 OR 1=1"])("nomor %j ditolak server", (id) => expect(orderInput.safeParse({ version: "leaky", id }).success).toBe(false));
});
