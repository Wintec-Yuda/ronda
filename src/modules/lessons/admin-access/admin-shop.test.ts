import { describe, expect, it } from "vitest";
import { adminInput } from "./admin";
import { runAdmin } from "./admin-shop";

const users = { action: "users" } as const;
const price = { action: "price", price: 100 } as const;

describe("pelajaran hak admin", () => {
	it("versi bocor membolehkan pembeli memakai fitur admin", () => {
		expect(runAdmin({ version: "leaky", person: "Budi", ...users }).users).toHaveLength(4);
		expect(runAdmin({ version: "leaky", person: "Budi", ...price }).price).toBe(100);
	});
	it.each([users, price])("versi aman menolak pembeli tanpa mengirim apa pun: $action", (action) =>
		expect(runAdmin({ version: "safe", person: "Budi", ...action })).toMatchObject({ isAllowed: false, users: [], price: null }),
	);
	it.each([users, price])("versi aman tetap melayani admin: $action", (action) => expect(runAdmin({ version: "safe", person: "Sari", ...action }).isAllowed).toBe(true));
	it("versi bocor tidak pernah menanyakan perannya", () => expect(runAdmin({ version: "leaky", person: "Budi", ...users }).checks).toHaveLength(1));
	it.each([-1, 1.5, 2_000_000])("harga %d ditolak", (value) => expect(adminInput.safeParse({ version: "leaky", person: "Budi", action: "price", price: value }).success).toBe(false));
});
