import { describe, expect, it } from "vitest";
import { containsMarker, readReply } from "./read-reply";
import { findErrorDetails, findSecretFields } from "./scan-reply";
import type { Reply } from "./types";

const at = (status: number, body = "", extra: Partial<Reply> = {}): Reply => ({ status, body, ...extra });

describe("readReply", () => {
	it.each([
		[at(200, '{"id":1}'), "open"],
		[at(200, "<html>halo</html>"), "open"],
		[at(200, "0"), "open"],
		[at(200, '{"error":null,"id":1}'), "open"],
		[at(204), "empty"],
		[at(200, "[]"), "empty"],
		[at(200, "null"), "empty"],
		[at(200, '{"data":[],"total":0}'), "empty"],
		[at(200, '{"total":0}'), "open"],
		[at(200, '{"ok":false}'), "denied"],
		[at(200, '{"error":"dilarang"}'), "denied"],
		[at(400), "denied"],
		[at(401), "denied"],
		[at(404), "denied"],
		[at(307, "", { location: "/masuk" }), "denied"],
		[at(302, "", { location: "http://localhost:3000/auth/sign-in?next=%2F" }), "denied"],
		[at(301, "", { location: "/orders/" }), "unclear"],
		[at(302, "", { location: "/blogging" }), "unclear"],
		[at(429), "unclear"],
		[at(500), "unclear"],
		[at(200, "x", { problem: "too_large" }), "unclear"],
	] as [Reply, string][])("%j -> %s", (reply, want) => expect(readReply(reply)).toBe(want));
});

describe("containsMarker", () => {
	it("mengenali huruf yang ditulis sebagai kode", () => expect(containsMarker(at(200, '{"name":"Caf\\u00e9 Ani"}'), "Café Ani")).toBe(true));
});

describe("findSecretFields", () => {
	it("menemukan kolom bersarang dan hanya menyebut namanya", () => {
		expect(findSecretFields(at(200, '{"data":[{"user":{"passwordHash":"abc","token":"t"}}]}'))).toEqual({ secret: ["passwordHash"], doubtful: ["token"] });
	});
	it("mengabaikan kolom kosong, tersamar, dan penanda ya/tidak", () => {
		expect(findSecretFields(at(200, '{"password":"","otp":null,"secret":"****","salt":true,"password_set":true}'))).toEqual({ secret: [], doubtful: [] });
	});
	it("mengabaikan pesan validasi di balasan error", () => expect(findSecretFields(at(422, '{"password":"wajib diisi"}')).secret).toEqual([]));
});

describe("findErrorDetails", () => {
	it.each([
		["Error: x\\n at run (/app/src/a.ts:1:2)", ["jejak kode", "path file server"]],
		['syntax error: SELECT * FROM "orders" WHERE', ["perintah SQL"]],
		["connect ECONNREFUSED 10.0.3.12:5432", ["alamat IP internal"]],
		["Traceback (most recent call last)", ["jejak kode"]],
		["Pilih (select) tanggal dari kalender", []],
		["Please update your profile and set a name", []],
		["Buka /users/me untuk melihat profil", []],
		["Versi 10.0.3 sudah usang", []],
		["Rapat at 10:30:15", []],
	] as [string, string[]][])("%s", (body, want) => expect(findErrorDetails(at(500, body))).toEqual(want));
	it("tidak memeriksa balasan yang berhasil", () => expect(findErrorDetails(at(200, "SELECT a FROM b"))).toEqual([]));
});
