import { mkdtemp, rm } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getRunState } from "../run/run.service";
import { LIMITS } from "../run/http-sender";
import { createShop } from "../sample-shop/shop";
import { addAccount, createTarget, getTarget } from "../target/target.service";
import { type Ask, RETRY, tryModels } from "./ask-gemini";
import { hideSecrets, planAnswer, toDrafts } from "./assistant.schema";
import { aiProvider, approvePlan, closeAssistant, getAssistant, retryAssistant, startPlan } from "./assistant.service";

const endpoint = (input: object) => ({ method: "GET", path: "/orders/{id}", body: "", sampleId: "42", allowed: ["Ani"], markers: [], note: "", ...input });
const DOC = "Dokumentasi: GET /orders/{id}. Token contoh: Bearer abcdefgh12345678";
const TOKEN = { header: "Authorization", value: "" };

let directory: string;
let server: Server;
let baseUrl: string;
let count = 0;
const sent: string[] = [];
let answers: unknown[] = [];

beforeAll(async () => {
	directory = await mkdtemp(path.join(tmpdir(), "ronda-ai-"));
	vi.stubEnv("RONDA_DIR", directory);
	LIMITS.gapMs = 0;
	const shop = createShop("leaky");
	server = createServer(async (request, response) => {
		const persona = /Bearer (ani|budi)-demo/.exec(request.headers.authorization ?? "")?.[1] ?? "guest";
		const { status, body } = await shop.send({ persona, method: "GET", path: (request.url ?? "/").replace(/^\/t\d+/, "") });
		response.writeHead(status).end(body);
	});
	await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
	baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
	aiProvider.isAvailable = () => true;
	aiProvider.ask = (async (schema, system, input) => {
		sent.push(system, input);
		const answer = answers.shift();
		if (answer instanceof Error) throw answer;
		return schema.parse(answer);
	}) as Ask;
});
beforeEach(() => {
	sent.length = 0;
	answers = [];
});
afterAll(async () => {
	server.closeAllConnections();
	server.close();
	await rm(directory, { recursive: true });
});

async function newTarget() {
	const { id } = await createTarget({ name: "Uji", baseUrl: `${baseUrl}/t${++count}` }, null);
	await addAccount(id, { name: "Ani", credential: { ...TOKEN, value: "Bearer ani-demo" } });
	await addAccount(id, { name: "Budi", credential: { ...TOKEN, value: "Bearer budi-demo" } });
	return id;
}
const until = (id: string, stage: string) =>
	vi.waitFor(async () => {
		const state = await getAssistant(id);
		expect(state.stage).toBe(stage);
		return state;
	}, 5000);

describe("alur AI", () => {
	it("menunggu persetujuan, memeriksa, menjelaskan, lalu menawarkan tes lanjutan satu kali", async () => {
		const id = await newTarget();
		answers = [
			{ endpoints: [endpoint({}), endpoint({ path: "/hantu", allowed: ["Orang Lain"] })] },
			{ summary: "Satu bocor.", items: [{ label: "GET /orders/42", cause: "a", fix: "b" }, { label: "GET /karangan", cause: "a", fix: "b" }], followUps: [endpoint({}), endpoint({ path: "/vouchers", sampleId: "", allowed: ["Ani", "Budi"] })] },
			{ summary: "Dua bocor.", items: [], followUps: [endpoint({ path: "/me", sampleId: "" })] },
		];
		await startPlan(id, DOC);
		const plan = await until(id, "review");
		expect(plan.rows.map(({ allowed }) => allowed)).toEqual([["ani"], []]);
		// Sebelum disetujui, belum ada yang disimpan atau diperiksa.
		expect((await getTarget(id)).endpoints).toEqual([]);

		await approvePlan(id, plan.rows.slice(0, 1), false);
		const first = await until(id, "review");
		expect(first).toMatchObject({ isFollowUp: true, explanation: { summary: "Satu bocor." } });
		expect(first.explanation?.items.map(({ label }) => label)).toEqual(["GET /orders/42"]);

		await approvePlan(id, first.rows, false);
		expect(await until(id, "done")).toMatchObject({ rows: [], explanation: { summary: "Dua bocor." } });
		expect((await getTarget(id)).endpoints).toHaveLength(2);
	});

	it("tidak mengirim token, isi data, atau rahasia yang ikut tertempel", async () => {
		const id = await newTarget();
		answers = [{ endpoints: [endpoint({})] }, { summary: "x", items: [], followUps: [] }];
		await startPlan(id, DOC);
		await approvePlan(id, (await until(id, "review")).rows, false);
		await until(id, "done");
		expect(sent).toHaveLength(4);
		for (const secret of ["ani-demo", "budi-demo", "Jalan Contoh", "KC-0042", "abcdefgh12345678"]) expect(sent.join("\n")).not.toContain(secret);
	});

	it("rencana yang salah ditolak tanpa membuang rencananya", async () => {
		const id = await newTarget();
		answers = [{ endpoints: [endpoint({})] }];
		await startPlan(id, DOC);
		await until(id, "review");
		await expect(approvePlan(id, [{ method: "GET", path: "salah", allowed: ["ani"] }], false)).rejects.toMatchObject({ code: "validation_failed" });
		expect((await getAssistant(id)).stage).toBe("review");
		answers = [{ endpoints: [endpoint({}), endpoint({ path: "/me", sampleId: "" })] }];
		await startPlan(id, DOC);
		expect((await until(id, "review")).rows).toHaveLength(2);
	});

	it("kegagalan AI dijelaskan, dan bisa ditutup", async () => {
		const id = await newTarget();
		answers = [Object.assign(new Error("x"), { status: 429 })];
		await startPlan(id, DOC);
		expect((await until(id, "failed")).message).toContain("Kuota");
		expect((await closeAssistant(id)).stage).toBe("idle");
		await expect(approvePlan(id, [], false)).rejects.toMatchObject({ code: "ai_no_plan" });
	});

	it("coba lagi melanjutkan dari penjelasan, tanpa memeriksa ulang", async () => {
		const id = await newTarget();
		answers = [{ endpoints: [endpoint({})] }, Object.assign(new Error("x"), { status: 503 }), { summary: "Jadi.", items: [], followUps: [] }];
		await startPlan(id, DOC);
		await approvePlan(id, (await until(id, "review")).rows, false);
		expect(await until(id, "failed")).toMatchObject({ canRetry: true });
		const before = getRunState(id);
		await retryAssistant(id);
		expect((await until(id, "done")).explanation?.summary).toBe("Jadi.");
		expect((await getRunState(id)).last).toEqual((await before).last);
		expect(sent).toHaveLength(6);
	});

	it("tanpa key atau tanpa akun ditolak dengan alasan", async () => {
		const { id } = await createTarget({ name: "Kosong", baseUrl: `${baseUrl}/t${++count}` }, null);
		await expect(startPlan(id, DOC)).rejects.toMatchObject({ code: "not_ready" });
		aiProvider.isAvailable = () => false;
		await expect(startPlan(id, DOC)).rejects.toMatchObject({ code: "ai_not_ready" });
		aiProvider.isAvailable = () => true;
	});
});

describe("saringan jawaban AI", () => {
	it("membuang POST untuk server online dan alamat ke situs lain", () => {
		const { endpoints } = planAnswer.parse({ endpoints: [endpoint({ method: "POST" }), endpoint({ path: "//jahat.example" }), endpoint({ path: "https://jahat.example" }), endpoint({ path: "/ok" })] });
		expect(toDrafts(endpoints, [], true).map(({ path: item }) => item)).toEqual(["/ok"]);
	});
	it("menyembunyikan rahasia tanpa merusak dokumentasi biasa", () => {
		expect(hideSecrets('api_key="abc12345678" password: string, token: string')).toBe('api_key="[disembunyikan]" password: string, token: string');
		expect(hideSecrets("eyJhbGciOiJI.eyJzdWIiOiIx.abc")).toBe("[disembunyikan]");
	});
});

describe("model cadangan", () => {
	beforeAll(() => void (RETRY.pauseMs = 0));
	const failing = (status: number) => vi.fn(async (model: string) => (model === "b" ? "ok" : Promise.reject(Object.assign(new Error("x"), { status }))));
	it("pindah kalau yang pertama sibuk", async () => expect(await tryModels(["a", "b"], failing(503))).toBe("ok"));
	it("tidak pindah kalau key-nya ditolak", async () => {
		const attempt = failing(403);
		await expect(tryModels(["a", "b"], attempt)).rejects.toMatchObject({ status: 403 });
		expect(attempt).toHaveBeenCalledTimes(1);
	});
});
