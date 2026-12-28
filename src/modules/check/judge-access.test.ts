import { describe, expect, it } from "vitest";
import { judgeAccess } from "./judge-access";
import type { Account, Endpoint, Persona, Reply } from "./types";

const ACCOUNTS: Account[] = [{ id: "ani", name: "Ani" }, { id: "budi", name: "Budi" }, { id: "admin", name: "Admin", seesAll: true }];

const ok = (value: unknown): Reply => ({ status: 200, body: JSON.stringify(value) });
const status = (code: number, body = "", location?: string): Reply => ({ status: code, body, location });
const DENIED = status(404, '{"code":"not_found"}');
const ORDER = ok({ code: "KC-0042", total: 1 });

type Case = { name: string; allowed: Persona[]; markers?: Endpoint["markers"]; replies: Record<Persona, Reply>; want: "safe" | "unclear" | string[]; reason?: string };

// Nomor mengikuti "Hasil per alamat" di docs/rules.md.
const CASES: Case[] = [
	{ name: "1 penanda Ani muncul di balasan Budi", allowed: ["ani", "budi"], markers: { ani: "KC-0042" }, replies: { ani: ok([{ code: "KC-0042" }]), budi: ok([{ code: "KC-0042" }, { code: "B" }]), guest: DENIED }, want: ["budi"] },
	{ name: "1 penanda di balasan error tetap bocor", allowed: ["ani"], markers: { ani: "KC-0042" }, replies: { ani: ORDER, budi: status(403, "Pesanan KC-0042 bukan milikmu"), guest: DENIED }, want: ["budi"] },
	{ name: "1 admin yang boleh dikecualikan", allowed: ["ani", "admin"], markers: { ani: "KC-0042" }, replies: { ani: ORDER, budi: DENIED, admin: ORDER, guest: DENIED }, want: "safe" },
	{ name: "1 admin yang tidak boleh tetap dilaporkan", allowed: ["ani"], markers: { ani: "KC-0042" }, replies: { ani: ORDER, budi: DENIED, admin: ORDER, guest: DENIED }, want: ["admin"] },
	{ name: "2 token Ani mati", allowed: ["ani"], replies: { ani: status(401), budi: status(401), guest: status(401) }, want: "unclear", reason: "Ani seharusnya boleh" },
	{ name: "2 yang boleh semuanya kosong", allowed: ["ani", "budi"], replies: { ani: ok([]), budi: ok([]), guest: DENIED }, want: "unclear", reason: "kosong" },
	{ name: "2 satu kosong tidak apa-apa", allowed: ["ani", "budi"], replies: { ani: ORDER, budi: ok([]), guest: DENIED }, want: "safe" },
	{ name: "2 hanya admin yang boleh, kosong, dan yang lain ditolak", allowed: ["admin"], replies: { ani: DENIED, budi: DENIED, admin: ok([]), guest: DENIED }, want: "safe" },
	{ name: "2 hanya admin yang boleh, tapi Ani juga mendapat kosong", allowed: ["admin"], replies: { ani: ok([]), budi: DENIED, admin: ok([]), guest: DENIED }, want: "unclear", reason: "kosong" },
	{ name: "3 penanda salah ketik", allowed: ["ani"], markers: { ani: "KC-9999" }, replies: { ani: ORDER, budi: DENIED, guest: DENIED }, want: "unclear", reason: "Penanda Ani" },
	{ name: "4 isi sama persis", allowed: ["ani"], replies: { ani: ORDER, budi: ORDER, guest: DENIED }, want: ["budi"] },
	{ name: "4 isi sama walau urutan kolom berbeda", allowed: ["ani"], replies: { ani: ok({ a: 1, b: 2 }), budi: ok({ b: 2, a: 1 }), guest: DENIED }, want: ["budi"] },
	{ name: "4 Budi dan tamu dilaporkan masing-masing", allowed: ["ani"], replies: { ani: ORDER, budi: ORDER, guest: ORDER }, want: ["budi", "guest"] },
	{ name: "5 isi berbeda tanpa penanda", allowed: ["ani"], replies: { ani: ORDER, budi: ok({ code: "B" }), guest: DENIED }, want: "unclear", reason: "Tambahkan penanda" },
	{ name: "5 isi berbeda dengan penanda", allowed: ["ani"], markers: { ani: "KC-0042" }, replies: { ani: ORDER, budi: ok({ code: "B" }), guest: DENIED }, want: "safe" },
	{ name: "6 server error", allowed: ["ani"], replies: { ani: ORDER, budi: status(500), guest: DENIED }, want: "unclear", reason: "Budi" },
	{ name: "6 semua error tidak disebut kosong", allowed: ["ani"], replies: { ani: status(500), budi: status(500), guest: status(500) }, want: "unclear", reason: "tidak bisa dinilai" },
	{ name: "7 publik", allowed: ["ani", "budi", "guest"], replies: { ani: ok([1]), budi: ok([1]), guest: ok([1]) }, want: "safe" },
	{ name: "7 penolakan dengan status 200", allowed: ["ani"], replies: { ani: ORDER, budi: ok({ success: false, message: "tidak ada" }), guest: status(302, "", "/login?next=/orders") }, want: "safe" },
];

describe("judgeAccess", () => {
	it.each(CASES)("$name", ({ allowed, markers, replies, want, reason }) => {
		const result = judgeAccess({ allowed, markers }, replies, ACCOUNTS);
		expect(result.findings.map(({ persona }) => persona)).toEqual(Array.isArray(want) ? want : []);
		if (want === "safe") expect(result.reason).toBeUndefined();
		if (want === "unclear") expect(result.reason).toContain(reason);
	});
});
