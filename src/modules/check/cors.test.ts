import { describe, expect, it } from "vitest";
import { FOREIGN_ORIGIN, runChecks } from "./run-checks";
import type { CheckRequest, Reply } from "./types";

const endpoints = [
	{ id: "a", method: "GET" as const, path: "/public", allowed: ["kasir", "guest"] },
	{ id: "b", method: "GET" as const, path: "/me", allowed: ["kasir"] },
];

async function check(cors: Reply["cors"]) {
	const requests: CheckRequest[] = [];
	const results = await runChecks({ endpoints, accounts: [{ id: "kasir", name: "Kasir" }], cors: true }, { send: async (request) => (requests.push(request), { status: request.persona === "guest" ? 401 : 200, body: "[1]", cors: request.origin ? cors : undefined }) });
	return { result: results[results.length - 1], asked: requests.filter(({ origin }) => origin) };
}

describe("izin situs lain", () => {
	it("bocor kalau situs karangan diizinkan bersama sesi", async () => {
		const { result, asked } = await check({ origin: FOREIGN_ORIGIN, credentials: true });
		expect(result.findings.map(({ slug }) => slug)).toEqual(["open-cors"]);
		expect(asked).toMatchObject([{ persona: "kasir", path: "/me" }]);
	});
	it.each([undefined, { origin: "*", credentials: false }, { origin: "*", credentials: true }, { origin: FOREIGN_ORIGIN, credentials: false }, { origin: "https://app.example.com", credentials: true }])("aman untuk %j", async (cors) => expect((await check(cors)).result.verdict).toBe("safe"));
});

describe("alamat publik", () => {
	it("kalau tamu boleh, akun yang membukanya tidak dituduh", async () => {
		const send = async () => ({ status: 200, body: '[{"name":"Kopi"}]' });
		const [result] = await runChecks({ endpoints: [{ id: "1", method: "GET", path: "/products", allowed: ["guest"] }], accounts: [{ id: "a", name: "A" }] }, { send });
		expect(result).toMatchObject({ verdict: "safe", allowed: ["a", "guest"] });
	});
});
