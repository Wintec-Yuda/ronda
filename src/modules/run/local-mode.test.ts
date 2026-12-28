import { mkdtemp, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as accountRoute from "@/app/api/local/targets/[id]/accounts/[accountId]/route";
import * as accountsRoute from "@/app/api/local/targets/[id]/accounts/route";
import * as endpointRoute from "@/app/api/local/targets/[id]/endpoints/[endpointId]/route";
import * as importRoute from "@/app/api/local/targets/[id]/endpoints/import/route";
import * as endpointsRoute from "@/app/api/local/targets/[id]/endpoints/route";
import * as proofRoute from "@/app/api/local/targets/[id]/proof/route";
import * as targetRoute from "@/app/api/local/targets/[id]/route";
import * as runsRoute from "@/app/api/local/targets/[id]/runs/route";
import * as stopRoute from "@/app/api/local/targets/[id]/runs/stop/route";
import * as targetsRoute from "@/app/api/local/targets/route";
import { countVerdicts } from "../check/run-checks";
import { createShop, SHOP_ENDPOINTS, SHOP_LOGIN, type ShopVersion } from "../sample-shop/shop";
import { createHttpSender, LIMITS } from "./http-sender";

const dns = vi.hoisted(() => ({ addresses: [] as string[] }));
vi.mock("node:dns/promises", () => ({ lookup: async () => dns.addresses.map((address) => ({ address })) }));

const HOST = "127.0.0.1:3600";
const TOKENS = { ani: { header: "Authorization", value: "Bearer ani-demo" }, budi: { header: "Authorization", value: "Bearer budi-demo" } };
type Route = (request: Request, context: { params: Promise<never> }) => Promise<Response>;

async function call(route: unknown, method: string, params: object = {}, body?: unknown, headers: Record<string, string> = {}) {
	const request = new Request(`http://${HOST}/api/local/targets`, { method, headers: { host: HOST, origin: `http://${HOST}`, ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
	const response = await (route as Route)(request, { params: Promise.resolve(params as never) });
	const text = await response.text();
	return { status: response.status, text, data: text ? JSON.parse(text) : null };
}

let directory: string;
const servers: Server[] = [];
async function listen(listener: RequestListener): Promise<string> {
	const server = createServer(listener);
	servers.push(server);
	await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
	return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}
function serveShop(version: ShopVersion) {
	const shop = createShop(version);
	return listen(async (request, response) => {
		const token = request.headers.authorization;
		const persona = token === "Bearer ani-demo" ? "ani" : token === "Bearer budi-demo" ? "budi" : "guest";
		let body = "";
		for await (const chunk of request) body += chunk;
		const reply = await shop.send({ persona, method: request.method as "GET", path: request.url ?? "/", body });
		response.writeHead(reply.status).end(reply.body);
	});
}
async function createTarget(baseUrl: string, names = ["Ani", "Budi"]) {
	const id = (await call(targetsRoute.POST, "POST", {}, { name: "Uji", baseUrl })).data.id as string;
	for (const name of names) expect((await call(accountsRoute.POST, "POST", { id }, { name, credential: { header: "Authorization", value: `Bearer ${name.toLowerCase()}-demo` } })).status).toBe(201);
	return id;
}
async function waitForRun(id: string) {
	return vi.waitFor(async () => {
		const { data } = await call(runsRoute.GET, "GET", { id });
		expect(data.active).toBeNull();
		return data;
	}, { timeout: 15_000, interval: 50 });
}

beforeAll(async () => {
	directory = await mkdtemp(path.join(tmpdir(), "ronda-test-"));
	vi.stubEnv("RONDA_DIR", directory);
	vi.stubEnv("RONDA_LOCAL", "1");
	LIMITS.gapMs = 0;
	LIMITS.onlineGapMs = 0;
});
afterEach(() => {
	vi.stubEnv("RONDA_LOCAL", "1");
	vi.stubEnv("VERCEL", undefined);
});
afterAll(async () => {
	for (const server of servers) {
		server.closeAllConnections();
		server.close();
	}
	await rm(directory, { recursive: true });
});

describe("penjaga mode laptop", () => {
	it("404 di versi online", async () => {
		vi.stubEnv("RONDA_LOCAL", undefined);
		expect((await call(targetsRoute.GET, "GET")).status).toBe(404);
	});
	it("404 di Vercel walau env terisi", async () => {
		vi.stubEnv("VERCEL", "1");
		expect((await call(targetsRoute.GET, "GET")).status).toBe(404);
	});
	it("404 kalau dibuka lewat nama host lain", async () => {
		for (const host of ["jahat.example", "192.168.1.5:3600", "localhost.jahat.example"]) expect((await call(targetsRoute.GET, "GET", {}, undefined, { host })).status).toBe(404);
	});
	it("403 kalau asalnya situs lain atau tidak disebut", async () => {
		for (const origin of ["https://jahat.example", "null", "http://localhost:9999", ""]) expect((await call(targetsRoute.POST, "POST", {}, { name: "x", baseUrl: "http://localhost:1" }, { origin })).data.code).toBe("wrong_origin");
	});
});

describe("target", () => {
	it.each(["http://example.com", "https://192.168.1.1", "https://10.0.0.1", "https://[fd00::1]", "https://router.local", "https://intranet", "http://192.168.1.1", "http://localhost.example.com", "http://127.0.0.1@example.com", "file:///etc/passwd", "http://0.0.0.0:80", "http://2130706434"])("menolak %s", async (baseUrl) => {
		expect((await call(targetsRoute.POST, "POST", {}, { name: "x", baseUrl })).status).toBe(422);
	});
	it("menolak alamat Ronda sendiri dan alamat ganda", async () => {
		expect((await call(targetsRoute.POST, "POST", {}, { name: "x", baseUrl: "http://localhost:3600" })).data.errors.baseUrl).toContain("Ronda sendiri");
		await createTarget("http://localhost:4100");
		expect((await call(targetsRoute.POST, "POST", {}, { name: "x", baseUrl: "http://localhost:4100/" })).data.code).toBe("duplicate_target");
	});
	it("menolak alamat yang mengubah data sebelum dipastikan", async () => {
		const id = await createTarget("http://localhost:4101");
		const add = (input: object) => call(endpointsRoute.POST, "POST", { id }, { method: "GET", allowed: ["ani"], ...input });
		expect((await add({ path: "/api/cron/reset" })).data.code).toBe("confirm_safe_needed");
		expect((await add({ path: "/rpc/orders", method: "POST" })).data.code).toBe("confirm_safe_needed");
		expect((await add({ path: "/rpc/orders", method: "POST", body: "{}", confirmedSafe: true })).status).toBe(201);
		expect((await add({ path: "/rpc/orders", method: "POST", body: "{}", confirmedSafe: true })).data.code).toBe("duplicate_endpoint");
	});
	it("menolak isian alamat yang salah", async () => {
		const id = await createTarget("http://localhost:4102");
		const errors = async (input: object) => Object.keys((await call(endpointsRoute.POST, "POST", { id }, { method: "GET", path: "/orders", allowed: ["ani"], ...input })).data.errors ?? {});
		expect(await errors({ path: "orders" })).toEqual(["path"]);
		expect(await errors({ path: "//example.com" })).toEqual(["path"]);
		expect(await errors({ path: "/orders/{id}" })).toEqual(["sampleId"]);
		expect(await errors({ allowed: [] })).toEqual(["allowed"]);
		expect(await errors({ path: "/orders/{id}", sampleId: "KC-0042", markers: { ani: "KC-0042" } })).toEqual(["markers.ani"]);
		expect(await errors({ method: "POST", body: "{id}", confirmedSafe: true, sampleId: "1" })).toEqual(["body"]);
	});
});

describe("akun", () => {
	it("nama bebas, dan akun yang hilang ikut dicabut dari alamat", async () => {
		const id = await createTarget("http://localhost:4110", ["Kasir Pagi", "Pelanggan"]);
		const { accounts } = (await call(targetRoute.GET, "GET", { id })).data;
		expect(accounts.map(({ id: accountId }: { id: string }) => accountId)).toEqual(["kasir-pagi", "pelanggan"]);
		await call(endpointsRoute.POST, "POST", { id }, { method: "GET", path: "/stock", allowed: ["kasir-pagi", "pelanggan"], markers: { pelanggan: "Mawar" } });
		await call(endpointsRoute.POST, "POST", { id }, { method: "GET", path: "/cash", allowed: ["kasir-pagi"] });
		expect((await call(accountRoute.DELETE, "DELETE", { id, accountId: "kasir-pagi" })).data.code).toBe("account_in_use");
		expect((await call(accountRoute.DELETE, "DELETE", { id, accountId: "pelanggan" })).status).toBe(204);
		const after = (await call(targetRoute.GET, "GET", { id })).data;
		expect(after.endpoints[0]).toMatchObject({ allowed: ["kasir-pagi"], markers: {} });
		expect(after.secrets.accounts).toEqual({ "kasir-pagi": true });
	});
	it("menolak nama ganda, nama tamu, dan akun yang tidak ada", async () => {
		const id = await createTarget("http://localhost:4111", ["Kasir"]);
		const add = (name: string) => call(accountsRoute.POST, "POST", { id }, { name, credential: TOKENS.ani });
		expect((await add("kasir")).status).toBe(422);
		expect((await add("Tamu")).status).toBe(422);
		expect((await call(endpointsRoute.POST, "POST", { id }, { method: "GET", path: "/x", allowed: ["hantu"] })).data.errors.allowed).toContain("hantu");
	});
	it("mengganti nama tidak mengubah id atau tokennya", async () => {
		const id = await createTarget("http://localhost:4112", ["Kasir"]);
		expect((await call(accountRoute.PATCH, "PATCH", { id, accountId: "kasir" }, { name: "Kasir Malam", seesAll: true })).data).toEqual({ id: "kasir", name: "Kasir Malam", seesAll: true });
		expect((await call(targetRoute.GET, "GET", { id })).data.secrets.accounts).toEqual({ kasir: true });
	});
	it("impor menerima nama akun, bukan hanya id", async () => {
		const id = await createTarget("http://localhost:4113", ["Kasir Pagi"]);
		expect((await call(importRoute.POST, "POST", { id }, { endpoints: [{ method: "GET", path: "/x", allowed: ["Kasir Pagi", "tamu"], markers: { "kasir pagi": "Laci 1" } }] })).data.added).toBe(1);
		expect((await call(targetRoute.GET, "GET", { id })).data.endpoints[0]).toMatchObject({ allowed: ["kasir-pagi", "guest"], markers: { "kasir-pagi": "Laci 1" } });
	});
	it("data versi pertama tetap terbaca", async () => {
		const old = await mkdtemp(path.join(tmpdir(), "ronda-old-"));
		await writeFile(path.join(old, "targets.json"), JSON.stringify([{ id: "t", name: "Lama", baseUrl: "http://localhost:1", login: null, createdAt: "", endpoints: [{ id: "e", method: "GET", path: "/x", allowed: ["admin"], confirmedSafe: false }] }]));
		await writeFile(path.join(old, "secrets.json"), JSON.stringify({ t: { ...TOKENS, admin: TOKENS.ani, shared: { header: "apikey", value: "x" } } }));
		await writeFile(path.join(old, "runs.json"), JSON.stringify({ t: { id: "r", startedAt: "", finishedAt: "", personas: ["ani", "budi", "admin", "guest"], results: [] } }));
		vi.stubEnv("RONDA_DIR", old);
		try {
			const { data } = await call(targetRoute.GET, "GET", { id: "t" });
			expect(data.accounts).toEqual([{ id: "ani", name: "Ani" }, { id: "budi", name: "Budi" }, { id: "admin", name: "Admin", seesAll: true }]);
			expect(data.secrets).toEqual({ shared: true, accounts: { ani: true, budi: true, admin: true } });
			expect((await call(runsRoute.GET, "GET", { id: "t" })).data.last.accounts.map(({ name }: { name: string }) => name)).toEqual(["Ani", "Budi", "Admin"]);
		} finally {
			vi.stubEnv("RONDA_DIR", directory);
			await rm(old, { recursive: true });
		}
	});
});

describe("API online", () => {
	const answer = vi.fn<typeof fetch>();
	beforeEach(() => {
		dns.addresses = ["93.184.215.14"];
		answer.mockReset();
		vi.stubGlobal("fetch", answer);
	});
	afterEach(() => void vi.unstubAllGlobals());
	async function online(baseUrl: string) {
		const id = await createTarget(baseUrl);
		await call(endpointsRoute.POST, "POST", { id }, { method: "GET", path: "/orders", allowed: ["ani"] });
		return id;
	}

	it("tidak ada token yang dikirim sebelum kepemilikannya terbukti", async () => {
		const id = await online("https://toko.example.com/v1");
		answer.mockImplementation(async () => new Response("bukan kodenya"));
		expect((await call(runsRoute.POST, "POST", { id })).data.code).toBe("not_proven");
		expect(answer.mock.calls.map(([url]) => String(url))).toEqual(["https://toko.example.com/.well-known/ronda.txt"]);
		expect(new Headers(answer.mock.calls[0][1]?.headers).get("authorization")).toBeNull();
	});
	it("berjalan setelah terbukti, hanya GET, dan bukti dicek ulang tiap kali", async () => {
		const id = await online("https://toko2.example.com");
		const { code } = (await call(targetRoute.GET, "GET", { id })).data.proof;
		answer.mockImplementation(async (url, init) => (String(url).endsWith("ronda.txt") ? new Response(`${code}\n`) : new Headers(init?.headers).get("authorization") === "Bearer ani-demo" ? Response.json({ id: 1 }) : new Response(null, { status: 401 })));
		expect((await call(proofRoute.POST, "POST", { id })).data.proof.verifiedAt).not.toBeNull();
		expect((await call(runsRoute.POST, "POST", { id })).status).toBe(202);
		expect(countVerdicts((await waitForRun(id)).last.results)).toMatchObject({ leaky: 0, safe: 2 });
		expect(answer.mock.calls.every(([, init]) => init?.method === "GET" && init.redirect === "manual")).toBe(true);
		answer.mockImplementation(async () => new Response(null, { status: 404 }));
		expect((await call(runsRoute.POST, "POST", { id })).data.code).toBe("not_proven");
		expect((await call(targetRoute.GET, "GET", { id })).data.proof.verifiedAt).toBeNull();
	});
	it("pindah server membatalkan bukti", async () => {
		const id = await online("https://toko3.example.com");
		const before = (await call(targetRoute.GET, "GET", { id })).data.proof.code;
		expect((await call(targetRoute.PATCH, "PATCH", { id }, { baseUrl: "https://lain.example.com" })).data.proof).toMatchObject({ verifiedAt: null });
		expect((await call(targetRoute.GET, "GET", { id })).data.proof.code).not.toBe(before);
	});
	it("POST dan percobaan login ditolak", async () => {
		const id = await online("https://toko4.example.com");
		expect((await call(endpointsRoute.POST, "POST", { id }, { method: "POST", path: "/rpc/x", allowed: ["ani"], confirmedSafe: true })).data.code).toBe("online_read_only");
		expect((await call(targetRoute.PATCH, "PATCH", { id }, { login: SHOP_LOGIN })).data.code).toBe("online_read_only");
		const local = await createTarget("http://localhost:4120");
		await call(endpointsRoute.POST, "POST", { id: local }, { method: "POST", path: "/rpc/x", allowed: ["ani"], confirmedSafe: true });
		expect((await call(targetRoute.PATCH, "PATCH", { id: local }, { baseUrl: "https://toko5.example.com" })).data.code).toBe("online_read_only");
	});
	it.each([["127.0.0.1"], ["192.168.1.9"], ["169.254.169.254"], ["::1"], ["fd00::1"], ["::ffff:10.0.0.1"], ["93.184.215.14", "10.0.0.1"]])("domain yang mengarah ke %s tidak dihubungi", async (...addresses) => {
		dns.addresses = addresses;
		const send = createHttpSender({ baseUrl: "https://toko.example.com", secrets: { accounts: {} }, signal: new AbortController().signal });
		await expect(send({ persona: "guest", method: "GET", path: "/" })).rejects.toThrow();
		expect(answer).not.toHaveBeenCalled();
	});
});

describe("impor daftar", () => {
	const good = { method: "GET", path: "/orders", allowed: ["ani"] };
	const post = { method: "POST", path: "/rpc/get_orders", body: "{}", allowed: ["ani"], confirmedSafe: true };
	it("satu baris salah berarti tidak ada yang masuk", async () => {
		const id = await createTarget("http://localhost:4103");
		const { data } = await call(importRoute.POST, "POST", { id }, { endpoints: [good, { ...good, path: "x", allowed: [] }, "ngawur"] });
		expect(Object.keys(data.errors)).toEqual(["row-2", "row-3"]);
		expect((await call(targetRoute.GET, "GET", { id })).data.endpoints).toEqual([]);
	});
	it("tanda aman dari daftarnya sendiri tidak dipercaya", async () => {
		const id = await createTarget("http://localhost:4104");
		expect((await call(importRoute.POST, "POST", { id }, { endpoints: [good, post] })).data.code).toBe("confirm_safe_needed");
		expect((await call(importRoute.POST, "POST", { id }, { endpoints: [good, post, good], confirmedSafe: true })).data).toEqual({ added: 2, skipped: 1 });
	});
});

describe("pemeriksaan", () => {
	it.each([
		["leaky", { leaky: 5, unclear: 0, safe: 5, not_checked: 0 }],
		["safe", { leaky: 0, unclear: 0, safe: 10, not_checked: 0 }],
	] as const)("Toko Contoh versi %s lewat jaringan sama dengan demo, ditambah cek CORS", async (version, want) => {
		const id = await createTarget(await serveShop(version));
		await call(targetRoute.PATCH, "PATCH", { id }, { login: SHOP_LOGIN });
		for (const endpoint of SHOP_ENDPOINTS) expect((await call(endpointsRoute.POST, "POST", { id }, endpoint)).status).toBe(201);
		expect((await call(runsRoute.POST, "POST", { id })).status).toBe(202);
		const { last } = await waitForRun(id);
		expect(countVerdicts(last.results)).toEqual(want);
	}, 20_000);

	it("token hanya ada di secrets.json, dan tidak pernah dikirim balik", async () => {
		const [{ id }] = (await call(targetsRoute.GET, "GET")).data.filter((item: { last: unknown }) => item.last);
		const detail = await call(targetRoute.GET, "GET", { id });
		expect(detail.data.secrets).toEqual({ shared: false, accounts: { ani: true, budi: true } });
		const answers = [detail.text, (await call(targetsRoute.GET, "GET")).text, (await call(runsRoute.GET, "GET", { id })).text];
		for (const name of await readdir(directory)) {
			expect((await stat(path.join(directory, name))).mode & 0o077).toBe(0);
			if (name !== "secrets.json") answers.push(await readFile(path.join(directory, name), "utf8"));
		}
		for (const answer of answers) expect(answer).not.toContain("-demo");
	});

	it("menghapus target ikut menghapus token dan hasilnya", async () => {
		const [{ id }] = (await call(targetsRoute.GET, "GET")).data.filter((item: { last: unknown }) => item.last);
		expect((await call(targetRoute.DELETE, "DELETE", { id })).status).toBe(204);
		for (const name of await readdir(directory)) expect(await readFile(path.join(directory, name), "utf8")).not.toContain(id);
		expect((await call(targetRoute.GET, "GET", { id })).status).toBe(404);
	});

	it("klik ganda, ubah, dan hapus saat berjalan ditolak, lalu bisa dihentikan", async () => {
		const id = await createTarget(await listen(() => undefined));
		const endpoint = (await call(endpointsRoute.POST, "POST", { id }, { method: "GET", path: "/orders", allowed: ["ani"] })).data;
		const starts = await Promise.all([1, 2, 3].map(() => call(runsRoute.POST, "POST", { id })));
		expect(starts.map(({ status }) => status).sort()).toEqual([202, 409, 409]);
		expect((await call(targetRoute.DELETE, "DELETE", { id })).data.code).toBe("run_in_progress");
		expect((await call(endpointRoute.DELETE, "DELETE", { id, endpointId: endpoint.id })).data.code).toBe("run_in_progress");
		expect((await call(stopRoute.POST, "POST", { id })).status).toBe(204);
		expect((await call(runsRoute.GET, "GET", { id })).data).toMatchObject({ active: null, attempt: { status: "stopped" }, last: null });
		expect((await call(stopRoute.POST, "POST", { id })).data.code).toBe("no_run");
	});

	it("server mati dilaporkan gagal, bukan aman", async () => {
		const id = await createTarget("http://127.0.0.1:9", []);
		await call(accountsRoute.POST, "POST", { id }, { name: "Ani", credential: TOKENS.ani });
		expect((await call(runsRoute.POST, "POST", { id })).data.code).toBe("not_ready");
		await call(endpointsRoute.POST, "POST", { id }, { method: "GET", path: "/orders", allowed: ["ani"] });
		await call(runsRoute.POST, "POST", { id });
		expect(await waitForRun(id)).toMatchObject({ attempt: { status: "failed" }, last: null });
	});
});

describe("pemanggil jaringan", () => {
	const send = (baseUrl: string, limits = {}) => createHttpSender({ baseUrl, secrets: { accounts: TOKENS, shared: { header: "apikey", value: "umum" } }, signal: new AbortController().signal, limits: { gapMs: 0, onlineGapMs: 0, timeoutMs: 200, maxBytes: 100, ...limits } });
	it("tidak mengikuti pengalihan, dan token tidak ikut ke tujuan lain", async () => {
		let visits = 0;
		const other = await listen((_request, response) => void (visits++, response.end("x")));
		const base = await listen((_request, response) => void response.writeHead(302, { location: `${other}/curi` }).end());
		expect(await send(base)({ persona: "ani", method: "GET", path: "/" })).toMatchObject({ status: 302, location: `${other}/curi` });
		expect(visits).toBe(0);
	});
	it("tamu tidak membawa token, tapi membawa header bersama", async () => {
		const base = await listen((request, response) => void response.end(JSON.stringify([request.headers.authorization ?? null, request.headers.apikey])));
		expect((await send(base)({ persona: "guest", method: "GET", path: "/" })).body).toBe('[null,"umum"]');
		expect((await send(base)({ persona: "budi", method: "GET", path: "/" })).body).toBe('["Bearer budi-demo","umum"]');
	});
	it("membatasi ukuran, waktu, dan jeda", async () => {
		const big = await listen((_request, response) => void response.end("x".repeat(500)));
		expect((await send(big)({ persona: "ani", method: "GET", path: "/" })).problem).toBe("too_large");
		const slow = await listen(() => undefined);
		expect((await send(slow)({ persona: "ani", method: "GET", path: "/" })).problem).toBe("timeout");
		const paced = send(big, { gapMs: 60 });
		const start = Date.now();
		for (let index = 0; index < 4; index++) await paced({ persona: "ani", method: "GET", path: "/" });
		expect(Date.now() - start).toBeGreaterThanOrEqual(175);
	});
});
