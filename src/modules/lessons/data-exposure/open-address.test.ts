import { describe, expect, it } from "vitest";
import { ADDRESSES, isSecretLine } from "./address";
import { openAddress } from "./open-address";

const open = (version: "leaky" | "safe", address: string) => openAddress({ version, address });
const secrets = (body: string) => body.split("\n").filter(isSecretLine).length;

describe("pelajaran data bocor", () => {
	it("versi bocor mengirim empat data rahasia untuk tiap pembeli", () => expect(secrets(open("leaky", ADDRESSES.reviews).body)).toBe(8));
	it("versi aman hanya mengirim yang tampil di layar", () => {
		for (const review of JSON.parse(open("safe", ADDRESSES.reviews).body)) expect(Object.keys(review)).toEqual(["name", "stars", "text"]);
	});
	it("file .env hanya terbuka di versi bocor", () => {
		expect(secrets(open("leaky", ADDRESSES.env).body)).toBe(2);
		expect(open("safe", ADDRESSES.env).status).toBe(404);
	});
	it("pesan error versi aman tidak menceritakan isi dalam toko", () => {
		expect(secrets(open("leaky", ADDRESSES.error).body)).toBe(2);
		expect(open("safe", ADDRESSES.error)).toMatchObject({ status: 400, body: expect.not.stringMatching(/select|srv/) });
	});
	it.each(Object.values(ADDRESSES))("versi aman tidak punya baris rahasia di %s", (address) => expect(secrets(open("safe", address).body)).toBe(0));
	it.each(["", "/", "/etc/passwd", "/../../.env.local", "https://lain.example/.env", "//lain.example/.env", "file:///.env"])("alamat %j tidak membuka apa pun", (address) => expect(open("leaky", address).status).toBe(404));
	it("produk tanpa ulasan menjawab daftar kosong", () => expect(open("leaky", "/api/ulasan?produk=2").body).toBe("[]"));
});
