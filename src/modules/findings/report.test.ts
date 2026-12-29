import { describe, expect, it } from "vitest";
import { cellState } from "../check/cell-state";
import { compareRuns, listLeaks } from "../check/compare-runs";
import { runChecks } from "../check/run-checks";
import type { CheckResult } from "../check/types";
import { createShop, SHOP_ACCOUNTS, SHOP_ENDPOINTS, SHOP_LOGIN, type ShopVersion } from "../sample-shop/shop";
import { buildCurl } from "./build-curl";
import { buildHtmlReport } from "./build-html-report";

const check = (version: ShopVersion) => runChecks({ endpoints: SHOP_ENDPOINTS, login: SHOP_LOGIN, accounts: SHOP_ACCOUNTS }, { send: createShop(version).send });
const headers = { accounts: { ani: "Authorization", budi: "Cookie" } };
const safe = (input: Partial<CheckResult> = {}): CheckResult => ({ endpointId: "1", label: "GET /a", allowed: ["ani"], access: { ani: "open", budi: "denied" }, verdict: "safe", findings: [], ...input });
const previous = { finishedAt: "2026-01-01T00:00:00Z", leaks: [{ label: "GET /a", slug: "other-users-data" as const, detail: "x", persona: "budi" }] };

describe("bukti", () => {
	it("menunjuk permintaan yang memperlihatkan masalahnya", async () => {
		const proofs = (await check("leaky")).flatMap(({ findings }) => findings.map(({ slug, proof }) => [slug, proof?.persona, proof?.path, proof?.status]));
		expect(proofs).toContainEqual(["other-users-data", "budi", "/orders/42", 200]);
		expect(proofs).toContainEqual(["guest-access", "guest", "/vouchers", 200]);
		expect(proofs).toContainEqual(["exposed-fields", "ani", "/me", 200]);
		expect(proofs).toContainEqual(["error-details", "ani", "/products/bukan-angka", 500]);
	});
	it("perintahnya memakai nama header yang benar dan aman untuk shell", () => {
		const { command, variables } = buildCurl({ persona: "budi", method: "POST", path: "/cari?q=it's", body: `{"a":"'; rm -rf"}`, status: 200 }, "http://localhost:1", { shared: "apikey", ...headers });
		expect(command).toContain(`'http://localhost:1/cari?q=it'\\''s'`);
		expect(command).toContain(`-H "Cookie: $TOKEN_BUDI"`);
		expect(command).toContain(`-d '{"a":"'\\''; rm -rf"}'`);
		expect(variables).toEqual(["HEADER_BERSAMA", "TOKEN_BUDI"]);
	});
	it("tamu tidak membawa token", () => expect(buildCurl({ persona: "guest", method: "GET", path: "/a", status: 200 }, "http://localhost:1", headers).command).toBe("curl -i 'http://localhost:1/a'"));
});

describe("perbandingan", () => {
	it("yang sekarang aman dihitung beres, dan yang belum ada dihitung baru", async () => {
		const leaky = await check("leaky");
		const before = { finishedAt: "", leaks: listLeaks(leaky) };
		expect(compareRuns(before, await check("safe")).fixed).toHaveLength(5);
		expect(compareRuns(before, leaky)).toEqual({ fixed: [], fresh: new Set() });
		expect(compareRuns({ finishedAt: "", leaks: [] }, leaky).fresh.size).toBe(5);
	});
	it.each([
		["alamatnya dihapus", []],
		["hasilnya belum jelas", [safe({ verdict: "unclear" })]],
		["alamat kembarnya masih bocor", [safe(), safe({ endpointId: "2", verdict: "leaky" })]],
		["aturannya dilonggarkan", [safe({ allowed: ["ani", "budi"], access: { ani: "open", budi: "open" } })]],
		["akunnya dihapus", [safe({ access: { ani: "open" } })]],
	])("tidak dihitung beres kalau %s", (_name, results) => expect(compareRuns(previous, results).fixed).toEqual([]));
	it("beres kalau akun yang sama sekarang ditolak", () => expect(compareRuns(previous, [safe()]).fixed).toHaveLength(1));
});

describe("warna kotak", () => {
	it("mengikuti aturan, bukan bisa atau ditolak", () => {
		expect(cellState(safe(), "ani")).toBe("ok");
		expect(cellState(safe(), "budi")).toBe("ok");
		expect(cellState(safe({ verdict: "unclear", access: { ani: "denied", budi: "denied" } }), "ani")).toBe("doubt");
		expect(cellState(safe({ verdict: "leaky", access: { budi: "open" }, findings: [{ slug: "other-users-data", persona: "budi", detail: "x" }] }), "budi")).toBe("leak");
	});
});

describe("laporan", () => {
	it("memuat temuan dan perintahnya, dan nama dari pemakai tidak menjadi HTML", async () => {
		const html = buildHtmlReport({ target: "<script>x</script>", results: await check("leaky"), accounts: SHOP_ACCOUNTS, baseUrl: "http://localhost:1", headers, previous });
		expect(html).not.toContain("<script>");
		expect(html).toContain("5 bocor");
		expect(html).toContain("$TOKEN_BUDI");
		for (const hidden of ["ani-demo", "budi-demo", "Kopi Arabika Ani"]) expect(html).not.toContain(hidden);
	});
});
