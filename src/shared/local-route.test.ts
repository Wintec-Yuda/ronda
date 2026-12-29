import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { localRoute } from "./local-route";

const send = (route: ReturnType<typeof localRoute<Record<string, never>>>, host: string, origin: string) => route(new Request(`http://${host}/`, { method: "POST", headers: { host, origin } }), { params: Promise.resolve({}) }).then(({ status }) => status);

describe("penjaga route laptop", () => {
	beforeEach(() => void vi.stubEnv("RONDA_LOCAL", "1").stubEnv("VERCEL", ""));
	afterEach(() => void vi.unstubAllEnvs());
	const guarded = localRoute(async () => "ok");
	const practice = localRoute(async () => "ok", 200, { acceptsOtherSites: true });

	it("menerima halaman sendiri dan menolak situs lain", async () => {
		expect(await send(guarded, "127.0.0.1:3600", "http://127.0.0.1:3600")).toBe(200);
		expect(await send(guarded, "127.0.0.1:3600", "http://localhost:3600")).toBe(403);
	});
	it("route latihan CSRF menerima situs lain, tapi host asing dan mode mati tetap ditolak", async () => {
		expect(await send(practice, "127.0.0.1:3600", "http://localhost:3600")).toBe(200);
		expect(await send(practice, "evil.test", "http://evil.test")).toBe(404);
		vi.stubEnv("RONDA_LOCAL", "");
		expect(await send(practice, "127.0.0.1:3600", "http://localhost:3600")).toBe(404);
	});
	it("hanya satu route yang memakai pengecualian itu", () => {
		const root = join(process.cwd(), "src/app/api");
		const users = readdirSync(root, { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith("route.ts") && readFileSync(join(root, file), "utf8").includes("acceptsOtherSites"));
		expect(users).toEqual(["local/lessons/csrf/transfer/route.ts"]);
	});
});
